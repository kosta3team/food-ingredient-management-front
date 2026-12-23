// 본사 판매 목록 (기존 hqSaleList.html)
import { useEffect, useState } from "react";
import api from "../../utils/api";
import { formatDateTime, formatNumber } from "../../utils/format";
import type { PageResult } from "../../types/common";
import Pagination from "../../components/Pagination";
import SummaryCard from "../../components/SummaryCard";
import SearchFilter from "../../components/SearchFilter";
import TextFilter from "../../components/TextFilter";
import Table from "../../components/Table";
import PeriodFilter from "./components/PeriodFilter";
import SaleListHeader from "./components/SaleListHeader";
import SaleDetailModal from "./SaleDetailModal";
import type { Sale, SaleSummary } from "./saleTypes";
import { isWrongPeriod, menuText, toParams } from "./saleUtils";
import "../disposal/Disposal.css"; // 목록 화면 공통 모양을 임시로 빌려 씀

// 검색 조건 기본값 (name 속성과 서버 파라미터 이름이 같다)
const INITIAL_FILTER = {
    storeName: "",
    startDate: "",
    endDate: "",
    sortType: "desc",
    size: "10",
};

const HQ_COLUMNS = ["판매일시", "직영점", "판매 메뉴", "총 수량", "총 판매금액", "상세"];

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
        if (isWrongPeriod(filter.startDate, filter.endDate)) {
            alert("시작일이 종료일보다 늦을 수 없습니다.");
            return;
        }
        search(1);
    };

    // 입력값 변경
    const change = (name: string, value: string) => {
        setFilter({ ...filter, [name]: value });
    };

    // 정렬, 표시 개수는 바꾸자마자 다시 조회
    const changeAndSearch = (name: string, value: string) => {
        const next = { ...filter, [name]: value }; // 바뀐 값이 반영된 새 검색 조건
        setFilter(next);
        search(1, next); // setFilter는 바로 반영되지 않아서 next로 조회
    };

    const list = result?.list ?? [];
    const message = error ? "판매 목록을 불러오지 못했습니다."
        : result && list.length === 0 ? "조회된 판매가 없습니다."
        : undefined;

    function renderRow(item: Sale) {
        return (
            <tr key={item.saleId}>
                <td>{formatDateTime(item.saleAt)}</td>
                <td>{item.storeName}</td>
                <td>{menuText(item)}</td>
                <td>{formatNumber(item.totalQuantity)} 개</td>
                <td className="price">{formatNumber(item.totalPrice)}원</td>
                <td><button onClick={() => setDetailId(item.saleId)}>상세</button></td>
            </tr>
        );
    }

    return (
        <div className="disposal-page">

            {/* 판매 요약 */}
            <section className="summary">
                <SummaryCard title="오늘 판매 금액" value={summary?.todayPrice} unit="원" />
                <SummaryCard title="이번달 판매 금액" value={summary?.monthPrice} unit="원" />
                <SummaryCard title="오늘 판매 건수" value={summary?.todayCount} unit="건" />
                <SummaryCard title="이번달 판매 건수" value={summary?.monthCount} unit="건" />
            </section>

            {/* 검색 조건 */}
            <section className="box">
                <SearchFilter onReset={() => setFilter(INITIAL_FILTER)} onSearch={searchFirstPage}>
                    <TextFilter label="직영점" name="storeName" value={filter.storeName}
                        placeholder="직영점명을 입력하세요" onChange={change} />

                    <PeriodFilter label="판매일" startDate={filter.startDate} endDate={filter.endDate} onChange={change} />
                </SearchFilter>
            </section>

            {/* 목록 */}
            <section className="box list">
                <SaleListHeader title="전체 판매 목록" total={result?.total} sortType={filter.sortType} size={filter.size} onChange={changeAndSearch} />

                <Table columns={HQ_COLUMNS} list={error ? [] : list} message={message} renderRow={renderRow} />
                <Pagination result={result} onChange={page => search(page)} />
            </section>

            {detailId && <SaleDetailModal saleId={detailId} mode="hq" onClose={() => setDetailId(null)} />}
        </div>
    );
}