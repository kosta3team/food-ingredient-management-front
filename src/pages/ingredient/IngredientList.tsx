// 식재료 목록 (기존 ingredientList.html + ingredientList.js)
import { useEffect, useState } from "react";
import api from "../../utils/api";
import { formatNumber } from "../../utils/format";
import type { PageResult } from "../../types/common";
import Pagination from "../../components/Pagination";
import SearchFilter from "../../components/SearchFilter";
import TextFilter from "../../components/TextFilter";
import IngredientListHeader from "./components/IngredientListHeader";
import type { Ingredient, IngredientDetail } from "./ingredientTypes";
import IngredientDetailModal from "./IngredientDetailModal";
import IngredientFormModal from "./IngredientFormModal";
import "../disposal/Disposal.css"; // 목록 화면 공통 모양을 임시로 빌려 씀
import "./ingredient.css";

// 검색 조건 기본값 (name 속성과 서버 파라미터 이름이 같다)
const INITIAL_FILTER = {
    ingredientName: "",
    size: "10",
};

export default function IngredientList() {
    const [filter, setFilter] = useState(INITIAL_FILTER);
    const [result, setResult] = useState<PageResult<Ingredient> | null>(null);
    const [error, setError] = useState(false);
    const [selected, setSelected] = useState<number[]>([]); // 체크한 식재료
    const [detailId, setDetailId] = useState<number | null>(null); // 상세 모달로 보고 있는 식재료
    const [form, setForm] = useState<{ ingredient: IngredientDetail | null } | null>(null); // 등록/수정 모달 (null: 닫힘, ingredient가 null이면 등록)

    // 목록 조회
    const search = (page: number, searchFilter = filter) => {
        api.get("/api/ingredient/list", { params: { ...searchFilter, page } })
            .then(response => {
                setResult(response.data);
                setError(false);
                setSelected([]);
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
    const message = error ? "식재료 목록을 불러오지 못했습니다."
        : result && list.length === 0 ? "조회된 식재료가 없습니다."
        : null;

    // 체크 / 전체 체크
    const toggle = (id: number) => {
        setSelected(selected.includes(id) ? selected.filter(item => item !== id) : [...selected, id]);
    };

    const toggleAll = (checked: boolean) => {
        setSelected(checked ? list.map(item => item.ingredientId) : []);
    };

    // 선택항목 삭제
    const deleteSelected = () => {
        if (selected.length === 0) {
            alert("삭제할 식재료를 선택해주세요.");
            return;
        }
        if (!confirm(`선택한 ${selected.length}개 식재료를 삭제하시겠습니까?`)) return;

        api.delete("/api/ingredient", { data: { ingredientIds: selected } })
            .then(response => {
                alert(`${response.data}개 식재료가 삭제되었습니다.`);
                search(1);
            })
            .catch(() => alert("식재료 삭제에 실패했습니다."));
    };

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
                <IngredientListHeader title="식재료 목록" total={result?.total} size={filter.size} onChange={changeAndSearch} />

                <div className="list-table">
                    <table>
                        <thead>
                            <tr>
                                <th>
                                    <input type="checkbox" aria-label="현재 목록 전체 선택"
                                           checked={list.length > 0 && selected.length === list.length}
                                           onChange={e => toggleAll(e.target.checked)} />
                                </th>
                                <th>분류</th>
                                <th>보관유형</th>
                                <th>식재료명</th>
                                <th>용량 단위</th>
                                <th>단가</th>
                                <th>상세</th>
                            </tr>
                        </thead>

                        <tbody>
                            {message && (
                                <tr className="message"><td colSpan={7}>{message}</td></tr>
                            )}

                            {!error && list.map(item => (
                                <tr key={item.ingredientId}>
                                    <td>
                                        <input type="checkbox" aria-label="선택"
                                               checked={selected.includes(item.ingredientId)}
                                               onChange={() => toggle(item.ingredientId)} />
                                    </td>
                                    <td>{item.subCategoryName}</td>
                                    <td>{item.storageType}</td>
                                    <td>{item.ingredientName}</td>
                                    <td>{formatNumber(item.capacity)} {item.capacityUnit}</td>
                                    <td className="price">{formatNumber(item.supplyPrice)}원</td>
                                    <td><button onClick={() => setDetailId(item.ingredientId)}>상세</button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <Pagination result={result} onChange={page => search(page)} />
                <div className="list-actions">
                    <button onClick={deleteSelected}>선택항목 삭제</button>
                    <button className="primary" onClick={() => setForm({ ingredient: null })}>식재료 등록</button>
                </div>
            </section>

            {detailId && (
                <IngredientDetailModal
                    ingredientId={detailId}
                    onClose={() => setDetailId(null)}
                    onEdit={detail => {
                        setDetailId(null);
                        setForm({ ingredient: detail });
                    }}
                />
            )}

            {form && (
                <IngredientFormModal
                    ingredient={form.ingredient}
                    onClose={changed => {
                        setForm(null);
                        if (changed) search(1);
                    }}
                />
            )}
        </div>
    );
}
