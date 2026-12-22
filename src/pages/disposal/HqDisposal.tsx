// 본사 폐기 목록 (기존 hqDisposalList.html + hqDisposal.js)
import { useEffect, useState, type ChangeEvent } from "react";
import api from "../../utils/api";
import { formatDateTime, formatNumber, statusClass } from "../../utils/format";
import type { Disposal, PageResult } from "../../utils/types";
import Pagination from "../../components/Pagination";
import DisposalModal from "./DisposalModal";
import "./Disposal.css";
import SummaryCard from "./components/SummaryCard";

// 검색 조건 기본값 (name 속성과 서버 파라미터 이름이 같다)
const INITIAL_FILTER = {
    storeName: "",
    ingredientName: "",
    disposalStatus: "",
    startDate: "",
    endDate: "",
    disposalType: "",
    processingMethod: "",
    sortType: "desc",
    size: "5",
};

interface Summary {
    pendingDisposalCount: number;
    todayDisposalCount: number;
    todayDisposalPrice: number;
}

type InputEvent = ChangeEvent<HTMLInputElement | HTMLSelectElement>;

export default function HqDisposal() {
    const [filter, setFilter] = useState(INITIAL_FILTER);
    const [result, setResult] = useState<PageResult<Disposal> | null>(null);
    const [error, setError] = useState(false);
    const [summary, setSummary] = useState<Summary | null>(null);
    const [disposalTypes, setDisposalTypes] = useState<string[]>([]);
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [detailId, setDetailId] = useState<number | null>(null); // 상세 모달로 보고 있는 폐기

    // 목록 조회
    const search = (page: number, searchFilter = filter) => {
        api.get("/api/v1/hq/disposalList", { params: { ...searchFilter, page } })
            .then(response => {
                setResult(response.data);
                setError(false);
            })
            .catch(() => setError(true));
    };

    // 상단 요약 조회
    const loadSummary = () => {
        api.get("/api/v1/hq/disposalSummary")
            .then(response => setSummary(response.data))
            .catch(error => console.error("폐기 카드 갱신 실패:", error));
    };

    // 처음 들어왔을 때: 목록, 요약, 폐기 유형 목록
    useEffect(() => {
        search(1);
        loadSummary();

        api.get("/api/v1/disposalTypeList")
            .then(response => setDisposalTypes(response.data));
    }, []);

    // 상세 모달 닫기: 승인·거절했으면 목록과 요약 다시 조회
    const closeDetail = (changed: boolean) => {
        setDetailId(null);
        if (changed) {
            search(1);
            loadSummary();
        }
    };

    // 입력값 변경
    const change = (e: InputEvent) => {
        setFilter({ ...filter, [e.target.name]: e.target.value });
    };

    // 정렬, 표시 개수는 바꾸자마자 다시 조회
    const changeAndSearch = (e: InputEvent) => {
        const next = { ...filter, [e.target.name]: e.target.value };
        setFilter(next);
        search(1, next);
    };

    const list = result?.list ?? [];
    const message = error ? "목록을 불러오는 중 오류가 발생했습니다."
        : result && list.length === 0 ? "조회된 폐기 내역이 없습니다."
        : null;

    return (
        <div className="disposal-page">
            {/* 상단 요약 */}
            <section className="summary">
                <SummaryCard title="대기" value={summary?.pendingDisposalCount} unit="건" />
                <SummaryCard title="금일 폐기건수" value={summary?.todayDisposalCount} unit="건" />
                <SummaryCard title="금일 총폐기 금액" value={summary?.todayDisposalPrice} unit="원" />
            </section>

            {/* 검색 조건 */}
            <section className="box">
                <div className="filters">
                    <label>
                        직영점
                        <input name="storeName" value={filter.storeName} onChange={change} placeholder="직영점을 입력하세요" />
                    </label>

                    <label>
                        식재료명
                        <input name="ingredientName" value={filter.ingredientName} onChange={change} placeholder="식재료명을 입력하세요" />
                    </label>

                    <label>
                        처리 상태
                        <select name="disposalStatus" value={filter.disposalStatus} onChange={change}>
                            <option value="">전체</option>
                            <option>요청</option>
                            <option>승인</option>
                            <option>거절</option>
                            <option>완료</option>
                        </select>
                    </label>

                    <label className="period">
                        요청기간
                        <div>
                            <input type="date" name="startDate" value={filter.startDate} onChange={change} />
                            ~
                            <input type="date" name="endDate" value={filter.endDate} onChange={change} />
                            <button className="toggle" onClick={() => setShowAdvanced(!showAdvanced)}>
                                {showAdvanced ? "−" : "+"}
                            </button>
                        </div>
                    </label>

                    <div className="actions">
                        <button onClick={() => setFilter(INITIAL_FILTER)}>초기화</button>
                        <button className="primary" onClick={() => search(1)}>검색</button>
                    </div>
                </div>

                {/* 상세 검색 */}
                {showAdvanced && (
                    <div className="filters advanced">
                        <label>
                            폐기 유형
                            <select name="disposalType" value={filter.disposalType} onChange={change}>
                                <option value="">전체</option>
                                {disposalTypes.map(type => <option key={type}>{type}</option>)}
                            </select>
                        </label>

                        <label>
                            폐기 시기
                            <select name="processingMethod" value={filter.processingMethod} onChange={change}>
                                <option value="">전체</option>
                                <option>정기폐기</option>
                                <option>수시폐기</option>
                            </select>
                        </label>
                    </div>
                )}
            </section>

            {/* 목록 */}
            <section className="box list">
                <div className="list-header">
                    <div>
                        <h2>폐기 목록</h2>
                        <span>총 <strong>{formatNumber(result?.total)}</strong>건</span>
                    </div>

                    <div>
                        <label>
                            요청일시
                            <select name="sortType" value={filter.sortType} onChange={changeAndSearch}>
                                <option value="desc">최신순</option>
                                <option value="asc">오래된순</option>
                            </select>
                        </label>

                        <label>
                            몇 개씩 보기
                            <select name="size" value={filter.size} onChange={changeAndSearch}>
                                <option value="5">5개</option>
                                <option value="10">10개</option>
                                <option value="15">15개</option>
                            </select>
                        </label>
                    </div>
                </div>

                <div className="list-table">
                    <table>
                        <thead>
                            <tr>
                                <th>요청일시</th>
                                <th>직영점</th>
                                <th>식재료명</th>
                                <th>폐기수량</th>
                                <th>폐기비용</th>
                                <th>폐기 유형</th>
                                <th>처리 방식</th>
                                <th>처리 상태</th>
                                <th>처리 일시</th>
                                <th>상세</th>
                            </tr>
                        </thead>

                        <tbody>
                            {message && (
                                <tr className="message"><td colSpan={10}>{message}</td></tr>
                            )}

                            {!error && list.map(item => (
                                <tr key={item.disposalId}>
                                    <td>{formatDateTime(item.disposalReqAt)}</td>
                                    <td>{item.storeName ?? "—"}</td>
                                    <td>{item.ingredientName ?? "—"}</td>
                                    <td>{formatNumber(item.disposalQuantity)}</td>
                                    <td className="price">{formatNumber(item.disposalPrice)}원</td>
                                    <td>{item.disposalType ?? "—"}</td>
                                    <td>{item.processingMethod ?? "—"}</td>
                                    <td><span className={statusClass(item.disposalStatus)}>{item.disposalStatus ?? "—"}</span></td>
                                    <td>{formatDateTime(item.checkAt)}</td>
                                    <td><button onClick={() => setDetailId(item.disposalId)}>상세</button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <Pagination result={result} onChange={page => search(page)} />
            </section>

            {detailId && <DisposalModal disposalId={detailId} onClose={closeDetail} />}
        </div>
    );
}
