// 직영점 재고 목록 (기존 storeInventoryList.html + storeInventoryList.js)
import { useEffect, useState } from "react";
import api from "../../utils/api";
import type { PageResult } from "../../types/common";
import Pagination from "../../components/Pagination";
import SearchFilter from "../../components/SearchFilter";
import Table from "../../components/Table";
import TextFilter from "../../components/TextFilter";
import InventoryListHeader from "./components/InventoryListHeader";
import type { StoreInventory } from "./inventoryTypes";
import { quantityText } from "./inventoryUtils";
import InventoryDetailModal from "./InventoryDetailModal";
import InventoryDisposalModal from "./InventoryDisposalModal";
import "../disposal/Disposal.css"; // 목록 화면 공통 모양을 임시로 빌려 씀

// 검색 조건 기본값 
const INITIAL_FILTER = {
    ingredientName: "",
    size: "10",
};

const STORE_COLUMNS = ["번호", "분류", "식재료명", "보관유형", "잔여수량", "담당자", "상세", "폐기"];

export default function StoreInventoryList() {
    const [filter, setFilter] = useState(INITIAL_FILTER);
    const [result, setResult] = useState<PageResult<StoreInventory> | null>(null);
    const [error, setError] = useState(false);
    const [detailId, setDetailId] = useState<number | null>(null); // 상세 모달로 보고 있는 식재료
    const [disposalTarget, setDisposalTarget] = useState<StoreInventory | null>(null); // 폐기 요청 모달로 보고 있는 재고

    // 목록 조회
    const search = (page: number, searchFilter = filter) => {
        api.get("/api/store/inventory/list", { params: { ...searchFilter, page } })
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

    function renderRow(item: StoreInventory) {
        return (
            <tr key={item.ingredientId}>
                <td>{(result?.startRow ?? 1) + list.indexOf(item)}</td>
                <td>{item.subCategoryName}</td>
                <td>{item.ingredientName}</td>
                <td>{item.storageType}</td>
                <td>{quantityText(item)}</td>
                <td>{item.userName ?? "-"}</td>
                <td><button onClick={() => setDetailId(item.ingredientId)}>상세 보기</button></td>
                <td><button onClick={() => setDisposalTarget(item)}>폐기 요청</button></td>
            </tr>
        );
    }

    return (
        <div className="disposal-page">

            {/* 검색 조건 */}
            <section className="box">
                <SearchFilter onReset={() => setFilter(INITIAL_FILTER)} onSearch={() => search(1)}>
                    <TextFilter label="식재료명" name="ingredientName" value={filter.ingredientName}
                        placeholder="식재료명을 입력하세요" onChange={change} />
                </SearchFilter>
            </section>

            {/* 목록 */}
            <section className="box list">
                <InventoryListHeader title="재고 목록" total={result?.total} size={filter.size} onChange={changeAndSearch} />
                <Table columns={STORE_COLUMNS} list={error ? [] : list} message={message} renderRow={renderRow} />
                <Pagination result={result} onChange={page => search(page)} />
            </section>

            {detailId && <InventoryDetailModal ingredientId={detailId} onClose={() => setDetailId(null)} />}

            {disposalTarget && (
                <InventoryDisposalModal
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