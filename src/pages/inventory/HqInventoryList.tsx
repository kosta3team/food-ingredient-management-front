// 본사 재고 목록 (기존 hqInventoryList.html + hqInventoryList.js)
import { useEffect, useState, type ChangeEvent } from "react";
import api from "../../utils/api";
import { formatDateTime, formatNumber } from "../../utils/format";
import type { PageResult } from "../../types/common";
import Pagination from "../../components/Pagination";
import type { HqInventory } from "./inventoryTypes";
import HqInventoryDetailModal from "./HqInventoryDetailModal";
import InventoryDisposalModal from "./InventoryDisposalModal";
import "../disposal/Disposal.css"; // 목록 화면 공통 모양을 임시로 빌려 씀

// 검색 조건 기본값
const INITIAL_FILTER = {
    storeName: "",
    ingredientName: "",
    dateType: "",   // "" 전체 기간, "storeAt" 입고일시, "consumptionAt" 소비기한
    startDate: "",
    endDate: "",
};

type Filter = typeof INITIAL_FILTER;
type InputEvent = ChangeEvent<HTMLInputElement | HTMLSelectElement>;

// 화면의 검색 조건을 서버 파라미터로 바꾼다
// 입고일시 → storeStartDate, storeEndDate / 소비기한 → manageStartDate, manageEndDate
const toParams = (filter: Filter) => {
    const params: Record<string, string> = {};

    if (filter.storeName.trim()) params.storeName = filter.storeName.trim();
    if (filter.ingredientName.trim()) params.ingredientName = filter.ingredientName.trim();

    if (filter.dateType) {
        const prefix = filter.dateType === "storeAt" ? "store" : "manage";
        if (filter.startDate) params[prefix + "StartDate"] = filter.startDate;
        if (filter.endDate) params[prefix + "EndDate"] = filter.endDate;
    }
    return params;
};

export default function HqInventoryList() {
    const [filter, setFilter] = useState(INITIAL_FILTER);
    const [result, setResult] = useState<PageResult<HqInventory> | null>(null);
    const [error, setError] = useState(false);
    const [detailTarget, setDetailTarget] = useState<HqInventory | null>(null); // 상세 모달로 보고 있는 재고
    const [disposalTarget, setDisposalTarget] = useState<HqInventory | null>(null); // 폐기 등록 모달로 보고 있는 재고

    // 목록 조회
    const search = (page: number, searchFilter = filter) => {
        api.get("/api/inventory/list", { params: { ...toParams(searchFilter), page } })
            .then(response => {
                setResult(response.data);
                setError(false);
            })
            .catch(() => setError(true));
    };

    // 처음 들어왔을 때 1페이지 조회
    useEffect(() => {
        search(1);
    }, []);

    // 검색 버튼: 기간을 잘못 입력했으면 알리고 조회하지 않음
    const searchFirstPage = () => {
        if (filter.dateType && filter.startDate && filter.endDate && filter.startDate > filter.endDate) {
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
    const message = error ? "재고 목록을 불러오지 못했습니다."
        : result && list.length === 0 ? "조회된 재고가 없습니다."
        : null;

    return (
        <div className="disposal-page">

            {/* 검색 조건 */}
            <section className="box">
                <div className="filters">
                    <label>
                        직영점명
                        <input name="storeName" value={filter.storeName} onChange={change} placeholder="직영점명을 입력하세요" />
                    </label>

                    <label>
                        식재료명
                        <input name="ingredientName" value={filter.ingredientName} onChange={change} placeholder="식재료명을 입력하세요" />
                    </label>

                    <label className="period">
                        기간
                        <div>
                            <select name="dateType" value={filter.dateType} onChange={change}>
                                <option value="">전체 기간</option>
                                <option value="storeAt">입고일시</option>
                                <option value="consumptionAt">소비기한</option>
                            </select>
                            <input type="date" name="startDate" value={filter.startDate} onChange={change} disabled={!filter.dateType} />
                            ~
                            <input type="date" name="endDate" value={filter.endDate} onChange={change} disabled={!filter.dateType} />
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
                        <h2>재고 목록</h2>
                        <span>총 <strong>{formatNumber(result?.total)}</strong>건</span>
                    </div>
                </div>

                <div className="list-table">
                    <table>
                        <thead>
                            <tr>
                                <th>번호</th>
                                <th>직영점명</th>
                                <th>식재료명</th>
                                <th>보관유형</th>
                                <th>잔여수량</th>
                                <th>입고일시</th>
                                <th>소비기한</th>
                                <th>담당자</th>
                                <th>상세</th>
                                <th>폐기</th>
                            </tr>
                        </thead>

                        <tbody>
                            {message && (
                                <tr className="message"><td colSpan={10}>{message}</td></tr>
                            )}

                            {!error && list.map((item, index) => (
                                <tr key={item.orderDetailId}>
                                    <td>{(result?.startRow ?? 1) + index}</td>
                                    <td>{item.storeName}</td>
                                    <td>{item.ingredientName}</td>
                                    <td>{item.storageType}</td>
                                    <td>{formatNumber(item.currentQuantity)} {item.orderUnit}</td>
                                    <td>{formatDateTime(item.storeAt)}</td>
                                    <td>{formatDateTime(item.consumptionAt)}</td>
                                    <td>{item.userName ?? "-"}</td>
                                    <td><button onClick={() => setDetailTarget(item)}>상세 보기</button></td>
                                    <td><button onClick={() => setDisposalTarget(item)}>폐기 등록</button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <Pagination result={result} onChange={page => search(page)} />
            </section>

                {detailTarget && (
                <HqInventoryDetailModal
                    storeId={detailTarget.storeId}
                    ingredientId={detailTarget.ingredientId}
                    orderDetailId={detailTarget.orderDetailId}
                    onClose={() => setDetailTarget(null)}
                />
            )}


            {disposalTarget && (
                <InventoryDisposalModal
                    mode="hq"
                    storeId={disposalTarget.storeId}
                    ingredientId={disposalTarget.ingredientId}
                    ingredientName={disposalTarget.ingredientName}
                    onClose={changed => {
                        setDisposalTarget(null);
                        if (changed) search(1);
                    }}
                />
            )}
        </div>
    );
}