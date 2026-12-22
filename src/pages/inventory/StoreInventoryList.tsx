// 직영점 재고 목록 (기존 storeInventoryList.html + storeInventoryList.js)
import { useEffect, useState, type ChangeEvent } from "react";
import api from "../../utils/api";
import { formatNumber } from "../../utils/format";
import type { PageResult } from "../../types/common";
import Pagination from "../../components/Pagination";
import type { StoreInventory } from "./inventoryTypes";
import InventoryDetailModal from "./InventoryDetailModal";
import InventoryDisposalModal from "./InventoryDisposalModal";
import "../disposal/Disposal.css"; // 목록 화면 공통 모양을 임시로 빌려 씀

// 검색 조건 기본값 (name 속성과 서버 파라미터 이름이 같다)
const INITIAL_FILTER = {
    ingredientName: "",
};

type InputEvent = ChangeEvent<HTMLInputElement>;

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
                        식재료명
                        <input name="ingredientName" value={filter.ingredientName} onChange={change} placeholder="식재료명을 입력하세요" />
                    </label>

                    <div className="actions">
                        <button onClick={() => setFilter(INITIAL_FILTER)}>초기화</button>
                        <button className="primary" onClick={() => search(1)}>검색</button>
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
                                <th>분류</th>
                                <th>식재료명</th>
                                <th>보관유형</th>
                                <th>잔여수량</th>
                                <th>담당자</th>
                                <th>상세</th>
                                <th>폐기</th>
                            </tr>
                        </thead>

                        <tbody>
                            {message && (
                                <tr className="message"><td colSpan={8}>{message}</td></tr>
                            )}

                            {!error && list.map((item, index) => (
                                <tr key={item.ingredientId}>
                                    <td>{(result?.startRow ?? 1) + index}</td>
                                    <td>{item.subCategoryName}</td>
                                    <td>{item.ingredientName}</td>
                                    <td>{item.storageType}</td>
                                    <td>{formatNumber(item.currentQuantity)} {item.orderUnit}</td>
                                    <td>{item.userName ?? "-"}</td>
                                    <td><button onClick={() => setDetailId(item.ingredientId)}>상세 보기</button></td>
                                    <td><button onClick={() => setDisposalTarget(item)}>폐기 요청</button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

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