// 판매 상세 모달 (기존 판매 상세 모달 시안)
//   mode: 본사면 /api/v1/hq/sales/{id}, 직영점이면 /api/v1/store/sales/{id}
import { useEffect, useState, type MouseEvent } from "react";
import api from "../../utils/api";
import { formatDateTime, formatNumber } from "../../utils/format";
import type { SaleDetail } from "./saleTypes";
import "./sale.css";

interface Props {
    saleId: number;
    mode: "hq" | "store";
    onClose: () => void;
}

export default function SaleDetailModal({ saleId, mode, onClose }: Props) {
    const [detail, setDetail] = useState<SaleDetail | null>(null);

    // 상세 조회
    useEffect(() => {
        api.get(`/api/v1/${mode}/sales/${saleId}`)
            .then(response => setDetail(response.data))
            .catch(error => {
                console.error("판매 상세 처리 오류:", error);
                alert("판매 상세 정보를 조회하지 못했습니다.");
                onClose();
            });
    }, [saleId, mode]);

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

    return (
        <div className="sale-modal" onClick={closeOnBackdrop}>
            <div className="dialog">

                <header>
                    <h3>판매 상세</h3>
                    <button className="close" onClick={onClose}>×</button>
                </header>

                <div className="body">

                    <section>
                        <h4>판매 정보</h4>
                        <dl>
                            <div>
                                <dt>판매일시</dt>
                                <dd>{formatDateTime(detail.saleAt)}</dd>
                            </div>
                            <div>
                                <dt>직영점</dt>
                                <dd>{detail.storeName}</dd>
                            </div>
                        </dl>
                    </section>

                    <section>
                        <h4>판매 메뉴</h4>
                        <table>
                            <thead>
                                <tr>
                                    <th>판매 메뉴</th>
                                    <th className="num">수량</th>
                                    <th className="num">단가</th>
                                    <th className="num">금액</th>
                                </tr>
                            </thead>

                            <tbody>
                                {detail.items.map((item, index) => (
                                    <tr key={index}>
                                        <td>{item.menuName}</td>
                                        <td className="num">{formatNumber(item.saleQuantity)}</td>
                                        <td className="num">{formatNumber(item.salePrice)}원</td>
                                        <td className="num">{formatNumber(item.amount)}원</td>
                                    </tr>
                                ))}
                            </tbody>

                            <tfoot>
                                <tr>
                                    <td colSpan={3} className="num">총 판매금액 ({formatNumber(detail.totalQuantity)} 개)</td>
                                    <td className="num total">{formatNumber(detail.totalPrice)}원</td>
                                </tr>
                            </tfoot>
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