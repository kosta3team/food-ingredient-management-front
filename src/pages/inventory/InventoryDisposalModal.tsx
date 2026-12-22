// 재고 폐기 요청 모달 (기존 inventoryDisposal.js) - 직영점: 통폐기/부분폐기, 본사: 통폐기만
import { useEffect, useState, type ChangeEvent, type FormEvent, type MouseEvent, type ReactNode } from "react";
import api from "../../utils/api";
import { getClaims } from "../../utils/auth";
import { formatDateTime, formatNumber } from "../../utils/format";
import type { InventoryBatch } from "./inventoryTypes";
import "./inventory.css";


interface Props {
    storeId: number;
    ingredientId: number;
    ingredientName: string;
    mode?: "store" | "hq"; // 직영점 폐기 요청(기본) / 본사 폐기 등록
    onClose: (changed: boolean) => void; // changed: 폐기 요청을 등록했는지
}

const DIRECT = "직접 입력"; // 사유에서 직접 입력을 고르면 상세 사유 칸이 나온다

const WHOLE = "통폐기";
const PARTIAL = "부분폐기";

const INITIAL_FORM = {
    disposalUnit: WHOLE,
    partialQuantity: "",
    processingMethod: "",
    disposalType: "",
    disposalReason: "",
    detailReason: "",
};

type FieldEvent = ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>;

const formatDay = (value?: string | null) => (value ? value.substring(0, 10) : "—");

// 입고일련번호: 입고일(yyyyMMdd) + 입고 건 번호 4자리 → 202611060001
const serial = (batch: InventoryBatch) =>
    (batch.storeAt ? batch.storeAt.substring(0, 10).replace(/-/g, "") : "")
    + String(batch.orderDetailId).padStart(4, "0");

// 항목 이름 + 값
function Item({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div>
            <dt>{label}</dt>
            <dd>{children ?? "—"}</dd>
        </div>
    );
}

export default function InventoryDisposalModal({ storeId, ingredientId, ingredientName, mode = "store", onClose }: Props) {
    const isHq = mode === "hq";
    const [batches, setBatches] = useState<InventoryBatch[]>([]);
    const [batchId, setBatchId] = useState("");          // 선택한 입고 건
    const [types, setTypes] = useState<string[]>([]);    // 폐기 유형 목록
    const [reasons, setReasons] = useState<string[]>([]); // 선택한 유형의 사유 목록
    const [form, setForm] = useState(INITIAL_FORM);
    const [loaded, setLoaded] = useState(false);

    // 처음 열 때: 입고 건 목록, 폐기 유형 목록
    useEffect(() => {
        Promise.all([
            api.get("/api/inventory/batches", { params: { storeId, ingredientId } }),
            api.get("/api/inventory/disposal-types"),
        ])
            .then(([batchResponse, typeResponse]) => {
                if (batchResponse.data.length === 0) {
                    alert("폐기할 수 있는 입고 건이 없습니다.");
                    onClose(false);
                    return;
                }
                setBatches(batchResponse.data);
                setBatchId(String(batchResponse.data[0].orderDetailId));
                setTypes(typeResponse.data);
                setLoaded(true);
            })
            .catch(error => {
                console.error("폐기 요청 정보 조회 오류:", error);
                alert("폐기 요청 정보를 조회하지 못했습니다.");
                onClose(false);
            });
    }, [storeId, ingredientId]);

    // ESC로 닫기
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose(false);
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });

    // 배경을 누르면 닫기
    const closeOnBackdrop = (e: MouseEvent) => {
        if (e.target === e.currentTarget) onClose(false);
    };

    // 입력값 변경
    const change = (e: FieldEvent) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    // 폐기 유형을 바꾸면 사유 목록을 다시 조회
    const changeType = (e: FieldEvent) => {
        const disposalType = e.target.value;
        setForm({ ...form, disposalType, disposalReason: "", detailReason: "" });
        setReasons([]);

        if (!disposalType) return;

        api.get("/api/inventory/disposal-reasons", { params: { disposalType } })
            .then(response => setReasons(response.data))
            .catch(() => alert("폐기 사유를 조회하지 못했습니다."));
    };

    const isDirect = form.disposalReason === DIRECT;
    const selected = batches.find(item => String(item.orderDetailId) === batchId);
    const canPartial = !isHq && !!selected && selected.capacity - selected.partialDisposedQuantity - 1 >= 1; // 부분폐기는 직영점만, 더 폐기할 낱개가 있을 때만
    const isPartial = canPartial && form.disposalUnit === PARTIAL;

    // 등록
    const submit = (e: FormEvent) => {
        e.preventDefault();
        const current = selected;
        const max = current ? current.capacity - current.partialDisposedQuantity - 1 : 0; // 남은 낱개가 1개는 있어야 한다
        const quantity = Number(form.partialQuantity);

        if (isPartial && (!Number.isInteger(quantity) || quantity < 1 || quantity > max)) {
            alert(`폐기수량은 1 ~ ${max} 사이의 정수로 입력하세요.`);
            return;
        }

        const message = isPartial
            ? `선택한 입고 건에서 ${quantity} ${current?.capacityUnit ?? "개"}를 부분 폐기 요청하시겠습니까?`
            : "선택한 입고 건의 남은 수량 전체를 폐기 요청하시겠습니까?";
        if (!confirm(message)) return;

            api.post(isHq ? "/api/inventory/disposal" : "/api/store/inventory/disposal", {
            storeId: isHq ? storeId : undefined, // 본사는 어느 직영점인지 알려야 한다
            ingredientId,
            orderDetailId: Number(batchId),
            disposalUnit: isPartial ? PARTIAL : WHOLE,
            disposalQuantity: isPartial ? quantity : null,
            processingMethod: form.processingMethod,
            disposalType: form.disposalType,
            disposalReason: form.disposalReason,
            disposalDetailReason: isDirect ? form.detailReason.trim() : null,
        })
            .then(() => {
                alert("폐기가 등록되었습니다.");
                onClose(true);
            })
            .catch(() => alert("폐기 등록에 실패했습니다."));
    };

    if (!loaded) return null;

    const batch = batches.find(item => String(item.orderDetailId) === batchId);
    const partialMax = batch ? batch.capacity - batch.partialDisposedQuantity - 1 : 0; // 부분폐기로 폐기할 수 있는 최대 낱개 수

    return (
        <div className="inventory-modal" onClick={closeOnBackdrop}>
            <div className="dialog">

                <header>
                    <h3>{isHq ? "폐기 등록" : "폐기 요청"}</h3>
                    <button className="close" onClick={() => onClose(false)}>×</button>
                </header>

                <form onSubmit={submit}>
                    <div className="body">

                        {/* ===== 입고 건 선택 ===== */}
                        <section>
                            <h4>입고 건 선택</h4>
                            <select value={batchId} onChange={e => setBatchId(e.target.value)} required>
                                {batches.map(item => (
                                    <option key={item.orderDetailId} value={item.orderDetailId}>
                                        {formatDateTime(item.storeAt)} 입고 · 남은 {formatNumber(item.currentQuantity)} {item.orderUnit}
                                    </option>
                                ))}
                            </select>

                            {batch && (
                                <dl className="batch-info">
                                    <Item label="입고일련번호">{serial(batch)}</Item>
                                    <Item label="식재료">{ingredientName}</Item>
                                    <Item label="입고일시">{formatDateTime(batch.storeAt)}</Item>
                                    <Item label="유통기한">{formatDay(batch.expirationDate)}</Item>
                                    <Item label="현재 재고">{formatNumber(batch.currentQuantity)} {batch.orderUnit}</Item>
                                    <Item label="소비기한">{formatDay(batch.consumptionAt)}</Item>
                                </dl>
                            )}
                        </section>

                        {/* ===== 폐기 요청 ===== */}
                        <section>
                            <h4>폐기 요청</h4>
                            <div className="form-grid">
                                <label>
                                    폐기요청일시
                                    <input type="text" value={formatDateTime(new Date().toISOString())} readOnly />
                                </label>

                                <label>
                                    폐기수량
                                    {isPartial ? (
                                        <input type="number" name="partialQuantity" value={form.partialQuantity} onChange={change}
                                               min={1} max={partialMax} step={1} required
                                               placeholder={`1 ~ ${partialMax} ${batch?.capacityUnit ?? "개"}`} />
                                    ) : (
                                        <input type="text" value={batch ? `${formatNumber(batch.currentQuantity)} ${batch.orderUnit}` : ""} readOnly />
                                    )}
                                </label>

                                <label>
                                    폐기단위
                                    {isHq ? (
                                        <input type="text" value={WHOLE} readOnly />
                                    ) : (
                                        <select name="disposalUnit" value={isPartial ? PARTIAL : WHOLE}
                                                onChange={change} disabled={!canPartial}>
                                            <option>{WHOLE}</option>
                                            <option>{PARTIAL}</option>
                                        </select>
                                    )}
                                </label>

                                <label>
                                    처리방식
                                    <select name="processingMethod" value={form.processingMethod} onChange={change} required>
                                        <option value="">선택</option>
                                        <option>정기폐기</option>
                                        <option>수시폐기</option>
                                    </select>
                                </label>

                                <label>
                                    폐기유형
                                    <select name="disposalType" value={form.disposalType} onChange={changeType} required>
                                        <option value="">선택</option>
                                        {types.map(type => <option key={type}>{type}</option>)}
                                    </select>
                                </label>

                                <label>
                                    폐기사유
                                    <select name="disposalReason" value={form.disposalReason} onChange={change}
                                            required disabled={!form.disposalType}>
                                        <option value="">{form.disposalType ? "선택" : "폐기유형을 먼저 선택하세요"}</option>
                                        {reasons.map(reason => <option key={reason}>{reason}</option>)}
                                        {form.disposalType && <option>{DIRECT}</option>}
                                    </select>
                                </label>

                                <label>
                                    요청자
                                    <input type="text" value={getClaims()?.userName ?? "—"} readOnly />
                                </label>

                                {isDirect && (
                                    <label className="full">
                                        상세 사유 (직접 입력)
                                        <textarea name="detailReason" value={form.detailReason} onChange={change}
                                                  rows={3} maxLength={255} required
                                                  placeholder="예: 포장이 찢어져 폐기를 요청합니다." />
                                    </label>
                                )}
                            </div>
                        </section>
                    </div>

                    <footer>
                        <button type="submit" className="primary">등록</button>
                        <button type="button" onClick={() => onClose(false)}>목록</button>
                    </footer>
                </form>
            </div>
        </div>
    );
}