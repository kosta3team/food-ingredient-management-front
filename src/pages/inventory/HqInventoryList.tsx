// 본사 재고 목록 (기존 hqInventoryList.html + hqInventoryList.js)
import { useEffect, useState } from "react";
import api from "../../utils/api";
import { formatDateTime } from "../../utils/format";
import type { PageResult } from "../../types/common";
import Pagination from "../../components/Pagination";
import SearchFilter from "../../components/SearchFilter";
import Table from "../../components/Table";
import TextFilter from "../../components/TextFilter";
import InventoryListHeader from "./components/InventoryListHeader";
import type { HqInventory } from "./inventoryTypes";
import { quantityText } from "./inventoryUtils";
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
    size: "10",
};

const HQ_COLUMNS = ["번호", "직영점명", "식재료명", "보관유형", "잔여수량", "입고일시", "소비기한", "담당자", "상세", "폐기"];

type Filter = typeof INITIAL_FILTER;

// 화면의 검색 조건을 서버 파라미터로 바꾼다
// 입고일시 → storeStartDate, storeEndDate / 소비기한 → manageStartDate, manageEndDate
const toParams = (filter: Filter) => {
    const params: Record<string, string> = {};

    if (filter.storeName.trim()) params.storeName = filter.storeName.trim();
    if (filter.ingredientName.trim()) params.ingredientName = filter.ingredientName.trim();
    if (filter.size) params.size = filter.size;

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
    const change = (name: string, value: string) => {
        setFilter({ ...filter, [name]: value });
    };

    // 표시 개수는 바꾸자마자 다시 조회
    const changeAndSearch = (name: string, value: string) => {
        const next = { ...filter, [name]: value }; // 바뀐 값이 반영된 새 검색 조건
        setFilter(next);
        search(1, next); // setFilter는 바로 반영되지 않아서 next로 조회
    };

    const list = result?.list ?? [];
    const message = error ? "재고 목록을 불러오지 못했습니다."
        : result && list.length === 0 ? "조회된 재고가 없습니다."
        : undefined;

    function renderRow(item: HqInventory) {
        return (
            <tr key={item.orderDetailId}>
                <td>{(result?.startRow ?? 1) + list.indexOf(item)}</td>
                <td>{item.storeName}</td>
                <td>{item.ingredientName}</td>
                <td>{item.storageType}</td>
                <td>{quantityText(item)}</td>
                <td>{formatDateTime(item.storeAt)}</td>
                <td>{formatDateTime(item.consumptionAt)}</td>
                <td>{item.userName ?? "-"}</td>
                <td><button onClick={() => setDetailTarget(item)}>상세 보기</button></td>
                <td><button onClick={() => setDisposalTarget(item)}>폐기 등록</button></td>
            </tr>
        );
    }

    return (
        <div className="disposal-page">

            {/* 검색 조건 */}
            <section className="box">
                <SearchFilter onReset={() => setFilter(INITIAL_FILTER)} onSearch={searchFirstPage}>
                    <TextFilter label="직영점명" name="storeName" value={filter.storeName}
                        placeholder="직영점명을 입력하세요" onChange={change} />

                    <TextFilter label="식재료명" name="ingredientName" value={filter.ingredientName}
                        placeholder="식재료명을 입력하세요" onChange={change} />

                    <label className="period">
                        기간
                        <div>
                            <select name="dateType" value={filter.dateType} onChange={e => change(e.target.name, e.target.value)}>
                                <option value="">전체 기간</option>
                                <option value="storeAt">입고일시</option>
                                <option value="consumptionAt">소비기한</option>
                            </select>
                            <input type="date" name="startDate" value={filter.startDate} onChange={e => change(e.target.name, e.target.value)} disabled={!filter.dateType} />
                            ~
                            <input type="date" name="endDate" value={filter.endDate} onChange={e => change(e.target.name, e.target.value)} disabled={!filter.dateType} />
                        </div>
                    </label>
                </SearchFilter>
            </section>

            {/* 목록 */}
            <section className="box list">
                <InventoryListHeader title="재고 목록" total={result?.total} size={filter.size} onChange={changeAndSearch} />
                <Table columns={HQ_COLUMNS} list={error ? [] : list} message={message} renderRow={renderRow} />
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