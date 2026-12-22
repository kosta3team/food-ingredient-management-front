// 본사 판매 목록 (기존 hqSaleList.html)
import { useEffect, useState, type ChangeEvent } from "react";
import api from "../../utils/api";
import { formatDateTime, formatNumber } from "../../utils/format";
import type { PageResult } from "../../types/common";
import Pagination from "../../components/Pagination";
import type { Sale, SaleSummary } from "./saleTypes";
import SaleDetailModal from "./SaleDetailModal";
import "../disposal/Disposal.css"; // 목록 화면 공통 모양을 임시로 빌려 씀

// 검색 조건 기본값 (name 속성과 서버 파라미터 이름이 같다)
const INITIAL_FILTER = {
    storeName: "",
    startDate: "",
    endDate: "",
};

type Filter = typeof INITIAL_FILTER;
type InputEvent = ChangeEvent<HTMLInputElement>;

// 값이 있는 검색 조건만 서버로 보낸다
const toParams = (filter: Filter) => {
    const params: Record<string, string> = {};

    if (filter.storeName.trim()) params.storeName = filter.storeName.trim();
    if (filter.startDate) params.startDate = filter.startDate;
    if (filter.endDate) params.endDate = filter.endDate;
    return params;
};

// "불갈비버거 외 1건" 형태의 메뉴 표시
const menuText = (sale: Sale) =>
    sale.otherMenuCount > 0 ? `${sale.menuName} 외 ${sale.otherMenuCount}건` : sale.menuName;

export default function HqSaleList() {
    const [filter, setFilter] = useState(INITIAL_FILTER);
    const [result, setResult] = useState<PageResult<Sale> | null>(null);
    const [summary, setSummary] = useState<SaleSummary | null>(null);
    const [error, setError] = useState(false);
    const [detailId, setDetailId] = useState<number | null>(null); // 상세 모달로 보고 있는 판매

    // 목록 조회
    const search = (page: number, searchFilter = filter) => {
        api.get("/api/v1/hq/sales", { params: { ...toParams(searchFilter), page } })
            .then(response => {
                setResult(response.data);
                setError(false);
            })
            .catch(() => setError(true));
    };

    // 요약 조회 (오늘 / 이번달, 전체 직영점)
    const loadSummary = () => {
        api.get("/api/v1/hq/sales/summary")
            .then(response => setSummary(response.data))
            .catch(() => setSummary(null));
    };

    // 처음 들어왔을 때 1페이지와 요약 조회
    useEffect(() => {
        search(1);
        loadSummary();
    }, []);

    // 검색 버튼: 기간을 잘못 입력했으면 알리고 조회하지 않음
    const searchFirstPage = () => {
        if (filter.startDate && filter.endDate && filter.startDate > filter.endDate) {
            alert("시작일이 종료일보다 늦을 수 없습니다.");
            return;
        }
        search(1);
    };

    // 입력값 변경
    const change = (e: InputEvent) => {
        setFilter({ ...filter, [e.target.name]: e.target.value });
    };

    const list = result?.list ?? [];
    const message = error ? "판매 목록을 불러오지 못했습니다."
        : result && list.length === 0 ? "조회된 판매가 없습니다."
        : null;

    return (
        <div className="disposal-page">

            {/* 판매 요약 */}
            <section className="summary">
                <div>오늘 판매 금액 <strong>{formatNumber(summary?.todayPrice)}원</strong></div>
                <div>이번달 판매 금액 <strong>{formatNumber(summary?.monthPrice)}원</strong></div>
                <div>오늘 판매 건수 <strong>{formatNumber(summary?.todayCount)}건</strong></div>
                <div>이번달 판매 건수 <strong>{formatNumber(summary?.monthCount)}건</strong></div>
            </section>

            {/* 검색 조건 */}
            <section className="box">
                <div className="filters">
                    <label>
                        직영점
                        <input name="storeName" value={filter.storeName} onChange={change} placeholder="직영점명을 입력하세요" />
                    </label>

                    <label className="period">
                        판매일
                        <div>
                            <input type="date" name="startDate" value={filter.startDate} onChange={change} />
                            ~
                            <input type="date" name="endDate" value={filter.endDate} onChange={change} />
                        </div>
                    </label>

                    <div className="actions">
                        <button onClick={() => setFilter(INITIAL_FILTER)}>초기화</button>
                        <button className="primary" onClick={searchFirstPage}>검색</button>
                    </div>
                </div>
            </section>

            {/* 목록 */}
            <section className="box list">
                <div className="list-header">
                    <div>
                        <h2>판매 목록</h2>
                        <span>총 <strong>{formatNumber(result?.total)}</strong>건</span>
                    </div>
                </div>

                <div className="list-table">
                    <table>
                        <thead>
                            <tr>
                                <th>판매일시</th>
                                <th>직영점</th>
                                <th>판매 메뉴</th>
                                <th>총 수량</th>
                                <th>총 판매금액</th>
                                <th>상세</th>
                            </tr>
                        </thead>

                        <tbody>
                            {message && (
                                <tr className="message"><td colSpan={6}>{message}</td></tr>
                            )}

                            {!error && list.map(item => (
                                <tr key={item.saleId}>
                                    <td>{formatDateTime(item.saleAt)}</td>
                                    <td>{item.storeName}</td>
                                    <td>{menuText(item)}</td>
                                    <td>{formatNumber(item.totalQuantity)} 개</td>
                                    <td className="price">{formatNumber(item.totalPrice)}원</td>
                                    <td><button onClick={() => setDetailId(item.saleId)}>상세</button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <Pagination result={result} onChange={page => search(page)} />
            </section>

            {detailId && <SaleDetailModal saleId={detailId} mode="hq" onClose={() => setDetailId(null)} />}
        </div>
    );
}