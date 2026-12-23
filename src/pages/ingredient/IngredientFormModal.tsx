// 식재료 등록/수정 모달 (기존 ingredientRegister.js)
//   ingredient 가 없으면 등록, 있으면 그 값으로 채운 수정
import { useEffect, useState, type ChangeEvent, type FormEvent, type MouseEvent } from "react";
import api from "../../utils/api";
import type { IngredientDetail } from "./ingredientTypes";
import "./ingredient.css";

interface Props {
    ingredient: IngredientDetail | null; // null: 등록, 값이 있으면 수정
    onClose: (changed: boolean) => void; // changed: 등록 또는 수정했는지
}

const DIRECT = "__direct__"; // 소분류에서 '직접 입력'을 고른 상태

// 입력칸은 모두 문자열로 다루고, 서버로 보낼 때 숫자로 바꾼다
const INITIAL_FORM = {
    ingredientName: "",
    majorCategoryName: "",
    subCategoryName: "",
    subCategoryDirect: "",   // 직접 입력한 새 소분류
    orderUnit: "",
    capacity: "",
    capacityUnit: "",
    storageType: "",
    expirationPeriod: "",
    managementMethod: "",
    consumptionPeriod: "",
    summerConsumptionPeriod: "",
    supplyPrice: "",
    supplyQuantity: "",
};

type Form = typeof INITIAL_FORM;
type FieldEvent = ChangeEvent<HTMLInputElement | HTMLSelectElement>;

// 서버에서 받은 상세 값을 입력칸 값으로 바꾼다
const toForm = (d: IngredientDetail): Form => ({
    ingredientName: d.ingredientName,
    majorCategoryName: d.majorCategoryName,
    subCategoryName: d.subCategoryName,
    subCategoryDirect: "",
    orderUnit: d.orderUnit,
    capacity: String(d.capacity),
    capacityUnit: d.capacityUnit,
    storageType: d.storageType,
    expirationPeriod: String(d.expirationPeriod),
    managementMethod: d.managementMethod ?? "",
    consumptionPeriod: String(d.consumptionPeriod),
    summerConsumptionPeriod: d.summerConsumptionPeriod == null ? "" : String(d.summerConsumptionPeriod),
    supplyPrice: String(d.supplyPrice),
    supplyQuantity: String(d.supplyQuantity),
});

// 대분류에 맞는 소분류 목록 조회
const fetchSubCategories = (major: string): Promise<string[]> =>
    api.get("/api/ingredient/sub-categories", { params: { majorCategoryName: major } })
        .then(response => response.data);

export default function IngredientFormModal({ ingredient, onClose }: Props) {
    const isEdit = ingredient !== null;

    const [form, setForm] = useState<Form>(ingredient ? toForm(ingredient) : INITIAL_FORM);
    const [subCategories, setSubCategories] = useState<string[]>([]);

    // 수정이면 처음 열 때 소분류 목록을 불러온다 (목록에 없는 소분류는 직접 입력으로 채움)
    useEffect(() => {
        if (!ingredient) return;

        fetchSubCategories(ingredient.majorCategoryName)
            .then(names => {
                setSubCategories(names);
                if (!names.includes(ingredient.subCategoryName)) {
                    setForm(prev => ({ ...prev, subCategoryName: DIRECT, subCategoryDirect: ingredient.subCategoryName }));
                }
            })
            .catch(() => alert("소분류를 조회하지 못했습니다."));
    }, []);

    // ESC로 닫기
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose(false);
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });

    // 배경을 누르면 닫기
    const closeOnBackdrop = (e: MouseEvent) => {
        if (e.target === e.currentTarget) onClose(false);
    };

    // 입력값 변경
    const change = (e: FieldEvent) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    // 대분류를 바꾸면 소분류를 다시 조회
    const changeMajor = (e: FieldEvent) => {
        const major = e.target.value;
        setForm({ ...form, majorCategoryName: major, subCategoryName: "", subCategoryDirect: "" });
        setSubCategories([]);

        if (!major) return;

        fetchSubCategories(major)
            .then(setSubCategories)
            .catch(() => alert("소분류를 조회하지 못했습니다."));
    };

    const isDirect = form.subCategoryName === DIRECT;

    // 등록 / 수정
    const submit = (e: FormEvent) => {
        e.preventDefault();

        const body = {
            ingredientName: form.ingredientName.trim(),
            majorCategoryName: form.majorCategoryName,
            subCategoryName: isDirect ? form.subCategoryDirect.trim() : form.subCategoryName,
            orderUnit: form.orderUnit.trim(),
            capacity: Number(form.capacity),
            capacityUnit: form.capacityUnit,
            storageType: form.storageType,
            expirationPeriod: Number(form.expirationPeriod),
            managementMethod: form.managementMethod,
            consumptionPeriod: Number(form.consumptionPeriod),
            summerConsumptionPeriod: Number(form.summerConsumptionPeriod),
            supplyPrice: Number(form.supplyPrice),
            supplyQuantity: Number(form.supplyQuantity),
        };

        const request = isEdit
            ? api.put(`/api/ingredient/${ingredient.ingredientId}`, body)
            : api.post("/api/ingredient", body);

        request
            .then(() => {
                alert(isEdit ? "식재료가 수정되었습니다." : "식재료가 등록되었습니다.");
                onClose(true);
            })
            .catch(() => alert(isEdit ? "식재료 수정에 실패했습니다." : "식재료 등록에 실패했습니다."));
    };

    return (
        <div className="ingredient-modal" onClick={closeOnBackdrop}>
            <div className="dialog">

                <header>
                    <h3>{isEdit ? "식재료 수정" : "식재료 등록"}</h3>
                    <button className="close" onClick={() => onClose(false)}>×</button>
                </header>

                <form onSubmit={submit}>
                    <div className="body">

                        {/* ===== 기본 식재료 정보 ===== */}
                        <section>
                            <h4>기본 식재료 정보</h4>
                            <div className="form-grid">
                                <label>
                                    식재료명
                                    <input type="text" name="ingredientName" value={form.ingredientName} onChange={change}
                                           placeholder="예: 토마토" required />
                                </label>

                                <label>
                                    식재료 대분류
                                    <select name="majorCategoryName" value={form.majorCategoryName} onChange={changeMajor} required>
                                        <option value="">대분류 선택</option>
                                        <option>비가공식품</option>
                                        <option>가공식품</option>
                                    </select>
                                </label>

                                <label>
                                    식재료 소분류
                                    <select name="subCategoryName" value={form.subCategoryName} onChange={change}
                                            required disabled={!form.majorCategoryName}>
                                        <option value="">{form.majorCategoryName ? "소분류 선택" : "대분류를 먼저 선택하세요"}</option>
                                        {subCategories.map(name => <option key={name}>{name}</option>)}
                                        {form.majorCategoryName && <option value={DIRECT}>직접 입력</option>}
                                    </select>
                                    {isDirect && (
                                        <input type="text" name="subCategoryDirect" value={form.subCategoryDirect} onChange={change}
                                               placeholder="새 소분류를 입력하세요 (예: 과일류)" maxLength={50} required />
                                    )}
                                </label>

                                <label>
                                    입고 단위
                                    <input type="text" name="orderUnit" value={form.orderUnit} onChange={change}
                                           placeholder="예: 박스, 봉, 판" required />
                                </label>

                                <label>
                                    용량
                                    <input type="number" name="capacity" value={form.capacity} onChange={change}
                                           min={1} step={1} placeholder="예: 1000" required />
                                </label>

                                <label>
                                    용량 단위
                                    <select name="capacityUnit" value={form.capacityUnit} onChange={change} required>
                                        <option value="">단위 선택</option>
                                        <option>g</option>
                                        <option>kg</option>
                                        <option>ml</option>
                                        <option>L</option>
                                        <option>개</option>
                                        <option>장</option>
                                    </select>
                                </label>
                            </div>
                        </section>

                        {/* ===== 보관 및 소비기한 정보 ===== */}
                        <section>
                            <h4>보관 및 소비기한 정보</h4>
                            <div className="form-grid">
                                <label>
                                    보관유형
                                    <select name="storageType" value={form.storageType} onChange={change} required>
                                        <option value="">보관유형 선택</option>
                                        <option>냉동</option>
                                        <option>냉장</option>
                                        <option>실온</option>
                                    </select>
                                </label>

                                <label>
                                    유통기한 (일)
                                    <input type="number" name="expirationPeriod" value={form.expirationPeriod} onChange={change}
                                           min={1} placeholder="예: 30" required />
                                </label>

                                <label>
                                    관리방식
                                    <select name="managementMethod" value={form.managementMethod} onChange={change} required>
                                        <option value="">관리방식 선택</option>
                                        <option>손질</option>
                                        <option>개봉</option>
                                        <option>해동</option>
                                    </select>
                                </label>

                                <label>
                                    소비기한 (일)
                                    <input type="number" name="consumptionPeriod" value={form.consumptionPeriod} onChange={change}
                                           min={1} placeholder="예: 3" required />
                                </label>

                                <label>
                                    여름 소비기한 (일)
                                    <input type="number" name="summerConsumptionPeriod" value={form.summerConsumptionPeriod} onChange={change}
                                           min={1} placeholder="예: 2" required />
                                </label>
                            </div>
                        </section>

                        {/* ===== 공급 정보 ===== */}
                        <section>
                            <h4>공급 정보</h4>
                            <div className="form-grid">
                                <label>
                                    공급가액 (원)
                                    <input type="number" name="supplyPrice" value={form.supplyPrice} onChange={change}
                                           min={0} placeholder="예: 15000" required />
                                </label>

                                <label>
                                    공급 수량
                                    <input type="number" name="supplyQuantity" value={form.supplyQuantity} onChange={change}
                                           min={1} step={1} placeholder="예: 10" required />
                                </label>
                            </div>
                        </section>
                    </div>

                    <footer className="modal-actions">
                        <button type="button" onClick={() => onClose(false)}>취소</button>
                        <button type="submit" className="primary">{isEdit ? "수정" : "등록"}</button>
                    </footer>
                </form>
            </div>
        </div>
    );
}