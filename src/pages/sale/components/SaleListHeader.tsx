import { formatNumber } from "../../../utils/format";

interface SaleListHeaderProps {
    title: string;
    total?: number;
    sortType: string;
    size: string;
    onChange: (name: string, value: string) => void; // 바뀐 select의 name, 값
}

// 판매 목록 상단: 제목, 총 건수, 판매일시 정렬, 몇 개씩 보기
export default function SaleListHeader(saleListHeaderProps: SaleListHeaderProps) {
    return (
        <div className="list-header">
            <div>
                <h2>{saleListHeaderProps.title}</h2>
                <span>총 <strong>{formatNumber(saleListHeaderProps.total)}</strong>건</span>
            </div>

            <div>
                <label>
                    판매일시
                    <select name="sortType" value={saleListHeaderProps.sortType} onChange={e => saleListHeaderProps.onChange(e.target.name, e.target.value)}>
                        <option value="desc">최신순</option>
                        <option value="asc">오래된순</option>
                    </select>
                </label>

                <label>
                    몇 개씩 보기
                    <select name="size" value={saleListHeaderProps.size} onChange={e => saleListHeaderProps.onChange(e.target.name, e.target.value)}>
                        <option value="5">5개</option>
                        <option value="10">10개</option>
                        <option value="15">15개</option>
                    </select>
                </label>
            </div>
        </div>
    );
}
