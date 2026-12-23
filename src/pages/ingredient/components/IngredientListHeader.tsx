import { formatNumber } from "../../../utils/format";

interface IngredientListHeaderProps {
    title: string;
    total?: number;
    size: string;
    onChange: (name: string, value: string) => void; // 바뀐 select의 name, 값
}

// 식재료 목록 상단: 제목, 총 건수, 몇 개씩 보기
export default function IngredientListHeader(ingredientListHeaderProps: IngredientListHeaderProps) {
    return (
        <div className="list-header">
            <div>
                <h2>{ingredientListHeaderProps.title}</h2>
                <span>총 <strong>{formatNumber(ingredientListHeaderProps.total)}</strong>건</span>
            </div>

            <div>
                <label>
                    몇 개씩 보기
                    <select name="size" value={ingredientListHeaderProps.size} onChange={e => ingredientListHeaderProps.onChange(e.target.name, e.target.value)}>
                        <option value="5">5개</option>
                        <option value="10">10개</option>
                        <option value="15">15개</option>
                    </select>
                </label>
            </div>
        </div>
    );
}
