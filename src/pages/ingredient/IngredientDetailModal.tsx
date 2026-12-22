// 식재료 상세 모달 (기존 ingredientDetail.js) - 수정 버튼은 등록/수정 단계에서 추가
import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import api from "../../utils/api";
import { formatDateTime, formatNumber } from "../../utils/format";
import type { IngredientDetail } from "./ingredientTypes";
import "./ingredient.css";

interface Props {
    ingredientId: number;
    onClose: () => void;
    onEdit: (detail: IngredientDetail) => void; // 수정 버튼: 불러온 상세를 넘겨준다
}

// "Y" → 사용, "N" → 미사용
const usableText = (flag: string) => (flag === "Y" ? "사용" : flag === "N" ? "미사용" : "—");

// 항목 이름 + 값
function Item({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div>
            <dt>{label}</dt>
            <dd>{children ?? "—"}</dd>
        </div>
    );
}

export default function IngredientDetailModal({ ingredientId, onClose, onEdit }: Props) {
    const [detail, setDetail] = useState<IngredientDetail | null>(null);

    // 상세 조회
    useEffect(() => {
        api.get("/api/ingredient/detail", { params: { ingredientId } })
            .then(response => setDetail(response.data))
            .catch(error => {
                console.error("식재료 상세 처리 오류:", error);
                alert("식재료 상세 정보를 조회하지 못했습니다.");
                onClose();
            });
    }, [ingredientId]);

    // ESC로 닫기
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });

    // 배경을 누르면 닫기
    const closeOnBackdrop = (e: MouseEvent) => {
        if (e.target === e.currentTarget) onClose();
    };

    if (!detail) return null;

    const method = detail.managementMethod ?? "관리"; // 관리방식이 없으면 '관리 후 + N일'

    return (
        <div className="ingredient-modal" onClick={closeOnBackdrop}>
            <div className="dialog">

                <header>
                    <h3>식재료 상세 정보</h3>
                    <button className="close" onClick={onClose}>×</button>
                </header>

                <div className="body">

                    <section>
                        <h4>기본 식재료 정보</h4>
                        <dl>
                            <Item label="식재료명">{detail.ingredientName}</Item>
                            <Item label="대분류">{detail.majorCategoryName}</Item>
                            <Item label="소분류">{detail.subCategoryName}</Item>
                            <Item label="입고 단위">{detail.orderUnit}</Item>
                            <Item label="용량 단위">{formatNumber(detail.capacity)} {detail.capacityUnit}</Item>
                            <Item label="보관유형">{detail.storageType}</Item>
                        </dl>
                    </section>

                    <section>
                        <h4>공급 정보</h4>
                        <dl>
                            <Item label="공급 단가">{formatNumber(detail.supplyPrice)}원</Item>
                            <Item label="공급 수량">{formatNumber(detail.supplyQuantity)}</Item>
                        </dl>
                    </section>

                    <section>
                        <h4>보관 및 소비기한 정보</h4>
                        <dl>
                            <Item label="관리방식">{detail.managementMethod}</Item>
                            <Item label="유통기한">제조일자 후 + {detail.expirationPeriod}일</Item>
                            <Item label="소비기한">{method} 후 + {detail.consumptionPeriod}일</Item>
                            <Item label="여름 소비기한">
                                {detail.summerConsumptionPeriod == null ? null : `${method} 후 + ${detail.summerConsumptionPeriod}일`}
                            </Item>
                        </dl>
                    </section>

                    <section>
                        <dl>
                            <Item label="사용가능여부">{usableText(detail.usableFlag)}</Item>
                            <Item label="등록/수정 일시">{formatDateTime(detail.registAt)}</Item>
                        </dl>
                    </section>
                </div>

                <footer className="modal-actions">
                    <button className="primary" onClick={() => onEdit(detail)}>수정</button>
                    <button onClick={onClose}>닫기</button>
                </footer>
            </div>
        </div>
    );
}