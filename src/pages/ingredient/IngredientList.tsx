// 식재료 목록 (기존 ingredientList.html + ingredientList.js)
import { useEffect, useState, type ChangeEvent } from "react";
import api from "../../utils/api";
import { formatNumber } from "../../utils/format";
import type { PageResult } from "../../types/common";
import Pagination from "../../components/Pagination";
import type { Ingredient, IngredientDetail } from "./ingredientTypes";
import IngredientDetailModal from "./IngredientDetailModal";
import IngredientFormModal from "./IngredientFormModal";
import "../disposal/Disposal.css"; // 목록 화면 공통 모양을 임시로 빌려 씀

// 검색 조건 기본값 (name 속성과 서버 파라미터 이름이 같다)
const INITIAL_FILTER = {
    ingredientName: "",
};

type InputEvent = ChangeEvent<HTMLInputElement>;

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
    const change = (e: InputEvent) => {
        setFilter({ ...filter, [e.target.name]: e.target.value });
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
                        <h2>식재료 목록</h2>
                        <span>총 <strong>{formatNumber(result?.total)}</strong>건</span>
                    </div>
                </div>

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
                     <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
                    <button onClick={deleteSelected}>선택항목 삭제</button>
                    <button onClick={() => setForm({ ingredient: null })}>식재료 등록</button>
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