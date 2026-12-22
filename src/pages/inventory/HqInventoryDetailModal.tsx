// 본사 재고 상세 모달 (기존 hqInventoryDetail.js)
import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import api from "../../utils/api";
import { formatDateTime, formatNumber } from "../../utils/format";
import type { HqInventoryDetail } from "./inventoryTypes";
import { quantityText } from "./inventoryUtils";
import "./inventory.css";

interface Props {
    storeId: number;
    ingredientId: number;
    orderDetailId: number;
    onClose: () => void;
}

// 2026-11-11, 값이 없으면 '—'
const formatDay = (value?: string | null) => (value ? value.substring(0, 10) : "—");

// 항목 이름 + 값
function Item({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div>
            <dt>{label}</dt>
            <dd>{children ?? "—"}</dd>
        </div>
    );
}

export default function HqInventoryDetailModal({ storeId, ingredientId, orderDetailId, onClose }: Props) {
    const [detail, setDetail] = useState<HqInventoryDetail | null>(null);

    // 상세 조회
    useEffect(() => {
        api.get("/api/inventory/detail", { params: { storeId, ingredientId, orderDetailId } })
            .then(response => setDetail(response.data))
            .catch(error => {
                console.error("재고 상세 처리 오류:", error);
                alert("재고 상세 정보를 조회하지 못했습니다.");
                onClose();
            });
    }, [storeId, ingredientId, orderDetailId]);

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

    const method = detail.managementMethod ?? "관리";

    return (
        <div className="inventory-modal" onClick={closeOnBackdrop}>
            <div className="dialog">

                {/* ===== 헤더 ===== */}
                <header>
                    <h3>{detail.storeName} 재고 상세조회</h3>
                    <button className="close" onClick={onClose}>×</button>
                </header>

                <div className="body">

                    {/* ===== 기본 정보 ===== */}
                    <section>
                        <div className="title-row">
                            <h4>{detail.ingredientName}</h4>
                            <div className="quantity">
                                잔여수량 <strong>{quantityText(detail)}</strong>
                            </div>
                        </div>
                        <dl>
                            <Item label="입고단위">{detail.orderUnit}</Item>
                            <Item label="용량단위">{detail.capacity} {detail.capacityUnit}</Item>
                            <Item label="보관유형">{detail.storageType}</Item>
                            <Item label="관리방식">{detail.managementMethod}</Item>
                            <Item label="유통기한">제조일자 후 + {detail.expirationPeriod}일</Item>
                            <Item label="소비기한">{method} 후 + {detail.consumptionPeriod}일</Item>
                            <Item label="소비기한 (여름)">{method} 후 + {detail.summerConsumptionPeriod}일</Item>
                            <Item label="담당자">{detail.userName}</Item>
                        </dl>
                    </section>

                    {/* ===== 입고 정보 ===== */}
                    <section>
                        <h4>입고 정보</h4>
                        <dl>
                            <Item label="제조일자">{formatDay(detail.manufactureAt)}</Item>
                            <Item label="유통기한">{formatDay(detail.expirationDate)}</Item>
                            <Item label="입고일자">{formatDateTime(detail.storeAt)}</Item>
                            <Item label="입고수량">{formatNumber(detail.orderQuantity)} {detail.orderUnit}</Item>
                        </dl>
                    </section>

                    {/* ===== 사용 이력 ===== */}
                    <section>
                        <h4>사용 이력</h4>
                        <table>
                            <thead>
                                <tr>
                                    <th>번호</th>
                                    <th>소비기한</th>
                                    <th>관리시작일시</th>
                                    <th>사용개수</th>
                                </tr>
                            </thead>
                            <tbody>
                                {detail.usageList.length === 0 && (
                                    <tr className="message"><td colSpan={4}>사용 이력이 없습니다.</td></tr>
                                )}

                                {detail.usageList.map((usage, index) => (
                                    <tr key={index}>
                                        <td>{index + 1}</td>
                                        <td>{formatDay(usage.consumptionAt)}</td>
                                        <td>{formatDateTime(usage.managementStartAt)}</td>
                                        <td>{formatNumber(usage.usageQuantity)} {usage.orderUnit}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </section>
                </div>

                <footer>
                    <button onClick={onClose}>닫기</button>
                </footer>
            </div>
        </div>
    );
}