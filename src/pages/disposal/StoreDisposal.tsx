// 직영점 폐기 목록 (기존 storeDisposalList.html + storeDisposal.js)
import { useEffect, useState } from "react";
import api from "../../utils/api";
import { formatDateTime, formatNumber, statusClass } from "../../utils/format";
import type { PageResult } from "../../types/common";
import type { Disposal } from "./types";
import Pagination from "../../components/Pagination";
import DisposalModal from "./DisposalModal";
import "./Disposal.css";
import SummaryCard from "../../components/SummaryCard";
import ListHeader from "../../components/ListHeader";
import SearchFilter from "../../components/SearchFilter";
import TableHead from "./components/TableHead";
import TableBody from "./components/TableBody";

// 검색 조건 기본값 (name 속성과 서버 파라미터 이름이 같다)
const INITIAL_FILTER = {
    ingredientName: "",
    disposalStatus: "",
    processingMethod: "",
    startDate: "",
    endDate: "",
    sortType: "desc",
    size: "5",
};

const STORE_COLUMNS = ["요청일시", "식재료명", "폐기수량", "폐기비용", "폐기 유형", "처리 방식", "처리상태", "처리일시", "상세"];


export default function StoreDisposal() {
    const [filter, setFilter] = useState(INITIAL_FILTER);
    const [result, setResult] = useState<PageResult<Disposal> | null>(null);
    const [error, setError] = useState(false);
    const [needToUpdateCount, setNeedToUpdateCount] = useState(0);
    const [detailId, setDetailId] = useState<number | null>(null); // 상세 모달로 보고 있는 폐기

    // 목록 조회
    const search = (page: number, searchFilter = filter) => {
        api.get("/api/v1/store/disposalList", { params: { ...searchFilter, page } })
            .then(response => {
                setResult(response.data);
                setError(false);
            })
            .catch(() => setError(true));
    };

    // 확인 필요한 폐기 건수 조회
    const loadSummary = () => {
        api.get("/api/v1/store/needToUpdateAppInfoCount")
            .then(response => setNeedToUpdateCount(response.data))
            .catch(error => console.error("폐기 카드 갱신 실패:", error));
    };

    // 처음 들어왔을 때: 목록, 확인 필요한 폐기 건수
    useEffect(() => {
        search(1);
        loadSummary();
    }, []);

    // 상세 모달 닫기: 삭제·확인 등록했으면 목록과 건수 다시 조회
    const closeDetail = (changed: boolean) => {
        setDetailId(null);
        if (changed) {
            search(1);
            loadSummary();
        }
    };

    // 입력값 변경
    const change = (name:string, value:string) => {
        setFilter({ ...filter, [name]: value });
    };

    // 정렬, 표시 개수는 바꾸자마자 다시 조회
    const changeAndSearch = (name: string, value: string) => {
        const next = { ...filter, [name]: value }; // 바뀐 값이 반영된 새 검색 조건
        setFilter(next);
        search(1, next); // setFilter는 바로 반영되지 않아서 next로 조회
    };

    const list = result?.list ?? [];
    const message = error ? "목록을 불러오는 중 오류가 발생했습니다."
        : result && list.length === 0 ? "조회된 폐기 내역이 없습니다."
        : undefined;

    function renderRow(item: Disposal) {
        return (
            <tr key={item.disposalId}>
                <td>{formatDateTime(item.disposalReqAt)}</td>
                <td>{item.ingredientName ?? "—"}</td>
                <td>{formatNumber(item.disposalQuantity)}</td>
                <td className="price">{formatNumber(item.disposalPrice)}원</td>
                <td>{item.disposalType ?? "—"}</td>
                <td>{item.processingMethod ?? "—"}</td>
                <td><span className={statusClass(item.disposalStatus)}>{item.disposalStatus ?? "—"}</span></td>
                <td>{formatDateTime(item.checkAt)}</td>
                <td><button onClick={() => setDetailId(item.disposalId)}>상세</button></td>
            </tr>
        );
    }
        
    // 검색 조건 입력칸 (SearchFilter 안에 들어감)
    function renderSearchFields() {
        return (
            <>
                <label>
                    식재료명
                    <input name="ingredientName" value={filter.ingredientName} onChange={e => change(e.target.name, e.target.value)} placeholder="식재료명을 입력하세요" />
                </label>

                <label>
                    처리 상태
                    <select name="disposalStatus" value={filter.disposalStatus} onChange={e => change(e.target.name, e.target.value)}>
                        <option value="">전체</option>
                        <option>요청</option>
                        <option>승인</option>
                        <option>거절</option>
                        <option>완료</option>
                    </select>
                </label>

                <label>
                    처리 방법
                    <select name="processingMethod" value={filter.processingMethod} onChange={e => change(e.target.name, e.target.value)}>
                        <option value="">전체</option>
                        <option>수시폐기</option>
                        <option>정기폐기</option>
                    </select>
                </label>

                <label className="period">
                    기간
                    <div>
                        <input type="date" name="startDate" value={filter.startDate} onChange={e => change(e.target.name, e.target.value)} />
                        ~
                        <input type="date" name="endDate" value={filter.endDate} onChange={e => change(e.target.name, e.target.value)} />
                    </div>
                </label>
            </>
        );
    }

    return (
        <div className="disposal-page">

            {/* 상단 카드 */}
            <section className="summary">
                <SummaryCard title="확인 필요한 폐기 건수" value={needToUpdateCount} unit="건" />
            </section>

            {/* 검색 조건 */}
            <section className="box">
                <SearchFilter onReset={() => setFilter(INITIAL_FILTER)} onSearch={() => search(1)}>{renderSearchFields()}</SearchFilter>
            </section>

            {/* 목록 */}
            <section className="box list">
                <ListHeader title="직영점 폐기 목록" total={result?.total} sortType={filter.sortType} size={filter.size} onChange={changeAndSearch}/>

                <div className="list-table">
                    <table>
                        <TableHead columns={STORE_COLUMNS}/>
                        <TableBody list={error ? [] : list} colSpan={STORE_COLUMNS.length} message={message} renderRow={renderRow}/>
                    </table>
                </div>

                <Pagination result={result} onChange={page => search(page)} />
            </section>
            
            {detailId && <DisposalModal disposalId={detailId} onClose={closeDetail} />}
        </div>
    );
}
