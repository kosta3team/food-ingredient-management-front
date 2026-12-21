// 폐기 상세 모달 (기존 disposal-modal.html + disposalModal.js)
// 본사, 직영점 폐기 목록에서 공용으로 사용한다.
//
// 상태와 권한(서버가 보내준 role)에 따라 할 수 있는 일이 다르다.
//   요청 + 본사(HQ, HQ_ADMIN) : 승인, 거절(거절 사유 입력)
//   요청 + 직영점(STORE)      : 삭제
//   승인 + 직영점, 확인 전    : 폐기 확인 정보(증빙 이미지) 등록
//   그 외                     : 조회만
import { useEffect, useRef, useState, type ChangeEvent, type MouseEvent, type ReactNode } from "react";
import api from "../../utils/api";
import { formatDateTime, formatNumber, statusClass } from "../../utils/format";
import type { DisposalDetail } from "../../utils/types";
import "./DisposalModal.css";

interface Props {
    disposalId: number;
    onClose: (changed: boolean) => void; // changed: 승인, 거절, 삭제, 확인 등록 중 하나라도 했는지
}

const ROLE_NAME: Record<string, string> = {
    HQ_ADMIN: "본사 관리자",
    HQ: "본사 직원",
    STORE: "직영점 직원",
};

// [본사 직원] 홍길동
const formatUser = (role: string | null, name: string | null) => {
    if (!name) return "—";
    const roleName = ROLE_NAME[role ?? ""] ?? role;
    return roleName ? `[${roleName}] ${name}` : name;
};

const formatPrice = (value: number | null) => (value == null ? "—" : formatNumber(value));

// 이미지 파일 검증: 문제가 있으면 오류 메시지, 없으면 null
const validateImage = (file?: File) => {
    if (!file) return "폐기 증빙 이미지를 선택해주세요.";
    if (file.type !== "image/jpeg" && file.type !== "image/png") return "JPG 또는 PNG 이미지만 등록할 수 있습니다.";
    if (file.size === 0) return "비어 있는 파일은 등록할 수 없습니다.";
    return null;
};

// 항목 이름 + 값
function Item({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div>
            <dt>{label}</dt>
            <dd>{children ?? "—"}</dd>
        </div>
    );
}

export default function DisposalModal({ disposalId, onClose }: Props) {
    const [detail, setDetail] = useState<DisposalDetail | null>(null);
    const [changed, setChanged] = useState(false);

    const [rejectReason, setRejectReason] = useState("");
    const [confirmOpen, setConfirmOpen] = useState(false);   // 폐기 확인 정보 펼침
    const [imageFailed, setImageFailed] = useState(false);    // 등록된 이미지 로딩 실패

    const [inputMode, setInputMode] = useState(false);        // 폐기 확인 정보 입력 중
    const [image, setImage] = useState<{ file: File; url: string } | null>(null);
    const [imageError, setImageError] = useState("");
    const fileInput = useRef<HTMLInputElement>(null);

    // 상세 조회 (처음 열 때, 승인·거절·확인 등록 후)
    const load = () => {
        return api.get(`/api/v1/disposal/${disposalId}`).then(response => {
            setDetail(response.data);
            setRejectReason("");
            setInputMode(false);
            setImageFailed(false);
            clearImage();
        });
    };

    useEffect(() => {
        load().catch(error => {
            console.error("폐기 상세 처리 오류:", error);
            alert("폐기 상세 정보를 조회하지 못했습니다.");
            onClose(false);
        });
    }, [disposalId]);

    // ===== 닫기 =====
    const close = (didChange = changed) => {
        clearImage();
        onClose(didChange);
    };

    const closeOnBackdrop = (e: MouseEvent) => {
        if (e.target === e.currentTarget) close();
    };

    // ESC로 닫기
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });

    if (!detail) return null;

    // ===== 상태와 권한 =====
    const status = detail.disposalStatus;
    const role = detail.role;
    const isHq = role === "HQ" || role === "HQ_ADMIN";

    const canApprove = status === "요청" && isHq;
    const canDelete = status === "요청" && role === "STORE";
    const canConfirm = status === "승인" && role === "STORE" && detail.checkAt == null;

    // ===== 승인 / 거절 (본사) =====
    const approve = () => {
        if (!confirm("해당 폐기 요청을 승인하시겠습니까?")) return;

        api.patch(`/api/v1/hq/approve/${disposalId}`, { disposalStatus: "승인", rejectReason: null })
            .then(() => {
                setChanged(true);
                return load();
            })
            .catch(() => alert("승인 처리에 실패했습니다."));
    };

    const reject = () => {
        const reason = rejectReason.trim();
        if (!reason) return alert("거절 사유를 입력해주세요.");
        if (reason.length > 100) return alert("거절 사유는 100자 이하로 입력해주세요.");
        if (!confirm("해당 폐기 요청을 거절하시겠습니까?")) return;

        api.patch(`/api/v1/hq/approve/${disposalId}`, { disposalStatus: "거절", rejectReason: reason })
            .then(() => {
                setChanged(true);
                return load();
            })
            .catch(() => alert("거절 처리에 실패했습니다."));
    };

    // ===== 삭제 (직영점) =====
    const remove = () => {
        if (!confirm("해당 폐기 요청을 삭제하시겠습니까?")) return;

        api.delete(`/api/v1/store/disposal/${disposalId}`)
            .then(() => close(true))
            .catch(() => alert("삭제에 실패했습니다."));
    };

    // ===== 폐기 확인 정보 등록 (직영점) =====
    function clearImage() {
        if (image) URL.revokeObjectURL(image.url);
        if (fileInput.current) fileInput.current.value = "";
        setImage(null);
        setImageError("");
    }

    const startInput = () => {
        setInputMode(true);
        setConfirmOpen(true);
    };

    const cancelInput = () => {
        clearImage();
        setInputMode(false);
    };

    const selectImage = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];

        // 이전 미리보기만 정리 (방금 고른 파일은 input에 남겨둔다)
        if (image) URL.revokeObjectURL(image.url);
        setImage(null);
        setImageError("");
        if (!file) return; // 선택 취소

        const error = validateImage(file);
        if (error) {
            e.target.value = ""; // 잘못된 파일은 input에서 제거
            return setImageError(error);
        }

        setImage({ file, url: URL.createObjectURL(file) });
    };

    const registerConfirmation = () => {
        const error = validateImage(image?.file);
        if (error) return setImageError(error);
        if (!confirm("폐기 확인 정보를 등록하시겠습니까?")) return;

        const formData = new FormData();
        formData.append("disposalImg", image!.file); // 서버 MultipartFile 파라미터명

        api.patch(`/api/v1/store/disposalApproveInfo/${disposalId}`, formData)
            .then(() => {
                setChanged(true);
                return load();
            })
            .catch(error => {
                console.error("폐기 확인 등록 또는 상세 갱신 오류:", error);
                alert("폐기 확인 등록 또는 상세 정보 갱신에 실패했습니다.");
            });
    };

    const hasButtons = canApprove || canDelete || canConfirm;
    const confirmed = status === "승인" || status === "완료";

    return (
        <div className="disposal-modal" onClick={closeOnBackdrop}>
            <div className="dialog">

                {/* ===== 헤더 ===== */}
                <header>
                    <div>
                        <h3>
                            폐기 상세 정보
                            <small>폐기 재고일련번호 <b>{detail.orderDetailId ?? "—"}</b></small>
                        </h3>
                        <span className="unit">{detail.disposalUnit ?? "—"}</span>
                        <span className={statusClass(status)}>{status ?? "—"}</span>
                    </div>
                    <button className="close" onClick={() => close()}>×</button>
                </header>

                <div className="body">

                    {/* ===== 폐기 정보 ===== */}
                    <section>
                        <h4>폐기 정보</h4>
                        <dl>
                            <Item label="직영점 이름">{detail.storeName}</Item>
                            <Item label="식재료명">{detail.ingredientName}</Item>
                        </dl>
                        <dl className="pills">
                            <Item label="처리 단위">{detail.disposalUnit}</Item>
                            <Item label="처리 방법">{detail.processingMethod}</Item>
                            <Item label="폐기 수량">{detail.disposalQuantity == null ? null : detail.disposalQuantity + (detail.orderUnit ?? "")}</Item>
                        </dl>
                        <dl>
                            <Item label="폐기 요청일시">{formatDateTime(detail.disposalReqAt)}</Item>
                            <Item label="요청 직원">{formatUser(detail.reqUserRole, detail.reqUserName)}</Item>
                            <Item label="폐기 승인/거절 일시">{formatDateTime(detail.disposalAppAt)}</Item>
                            <Item label="승인/거절 직원">{formatUser(detail.appUserRole, detail.appUserName)}</Item>
                        </dl>
                    </section>

                    {/* ===== 폐기 유형 및 사유 ===== */}
                    <section>
                        <h4>폐기 유형 및 사유</h4>
                        <dl>
                            <Item label="폐기 유형">{detail.disposalType}</Item>
                            <Item label="폐기 사유">{detail.disposalReason}</Item>
                        </dl>
                        <dl className="full">
                            <Item label="폐기 상세 사유"><p className="text-box">{detail.disposalDetailReason ?? "—"}</p></Item>
                        </dl>

                        {status === "거절" && (
                            <div className="reject">
                                <strong>거절 사유</strong>
                                <p className="text-box">{detail.rejectReason ?? "—"}</p>
                            </div>
                        )}

                        {canApprove && (
                            <label className="reject">
                                <strong>거절 사유</strong>
                                <textarea rows={3} maxLength={100} value={rejectReason}
                                          onChange={e => setRejectReason(e.target.value)}
                                          placeholder="거절 처리 시 사유를 입력하세요." />
                                <small>거절 처리 시에만 필수 입력입니다. (100자 이하)</small>
                            </label>
                        )}
                    </section>

                    {/* ===== 금액 ===== */}
                    <section>
                        <h4>금액</h4>
                        <p className="price">
                            단가 <b>{formatPrice(detail.supplyPrice)}</b>원 × 수량 <b>{detail.disposalQuantity ?? "—"}</b>
                            {" = "}폐기 비용 <strong>{detail.disposalPrice == null ? "—" : formatPrice(detail.disposalPrice) + "원"}</strong>
                        </p>
                    </section>

                    {/* ===== 폐기 확인 정보 (조회) ===== */}
                    <details open={confirmOpen} onToggle={e => setConfirmOpen(e.currentTarget.open)}>
                        <summary>폐기 확인 정보 <small>접기 / 펼치기</small></summary>

                        {!confirmed && (
                            <p className="muted">
                                {status === "거절" ? "거절된 폐기 요청입니다." : "폐기 승인 후 확인 정보를 볼 수 있습니다."}
                            </p>
                        )}

                        {confirmed && (
                            <>
                                <dl>
                                    <Item label="폐기 처리 일시">{formatDateTime(detail.checkAt)}</Item>
                                    <Item label="폐기 처리 직원">{formatUser(detail.checkUserRole, detail.checkUserName)}</Item>
                                </dl>
                                <dl className="full">
                                    <Item label="폐기 증빙 이미지">
                                        {detail.disposalImg && !imageFailed
                                            ? <img src={detail.disposalImg} alt="폐기 처리 증빙 이미지" onError={() => setImageFailed(true)} />
                                            : <span className="muted">{imageFailed ? "폐기 이미지를 불러오지 못했습니다." : "등록된 폐기 이미지가 없습니다."}</span>}
                                    </Item>
                                </dl>
                            </>
                        )}
                    </details>

                    {/* ===== 폐기 확인 정보 입력 (직영점) ===== */}
                    {inputMode && (
                        <section>
                            <h4>폐기 확인 정보 입력</h4>
                            <label className="file">
                                <span>폐기 증빙 이미지 <em>*</em></span>
                                <input ref={fileInput} type="file" accept="image/jpeg,image/png" onChange={selectImage} />
                                <small>폐기 처리 후 증빙 이미지를 등록해주세요. (JPG, PNG)</small>
                            </label>

                            {imageError && <p className="error">{imageError}</p>}

                            {image && (
                                <div className="preview">
                                    <div>
                                        <span>{image.file.name}</span>
                                        <button className="danger" onClick={clearImage}>이미지 제거</button>
                                    </div>
                                    <img src={image.url} alt="첨부한 폐기 증빙 이미지 미리보기"
                                         onError={() => { clearImage(); setImageError("정상적인 이미지 파일을 선택해주세요."); }} />
                                </div>
                            )}
                        </section>
                    )}
                </div>

                {/* ===== 하단 버튼: 상태와 권한에 맞는 것만 ===== */}
                {hasButtons && (
                    <footer>
                        {canDelete && <button className="danger" onClick={remove}>삭제</button>}

                        {canApprove && <button className="primary" onClick={approve}>승인</button>}
                        {canApprove && <button className="danger" onClick={reject}>거절</button>}

                        {canConfirm && !inputMode && <button className="primary" onClick={startInput}>폐기 확인 정보 입력</button>}
                        {canConfirm && inputMode && <button className="primary" onClick={registerConfirmation}>폐기 확인 등록</button>}
                        {canConfirm && inputMode && <button onClick={cancelInput}>입력 취소</button>}
                    </footer>
                )}
            </div>
        </div>
    );
}
