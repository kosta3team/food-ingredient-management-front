import { formatNumber } from "../utils/format";

interface ListHeaderProps {
    title: string;
    total?: number;
    sortType: string;
    sortLabel?: string; // 정렬 칸 이름 (없으면 요청일시)
    size: string;
    onChange: (name: string, value: string) => void; // 바뀐 select의 name, 값
}
export default function ListHeader(listHeaderProps: ListHeaderProps) {
    return (
        <>
            <div className="list-header">
                <div>
                    <h2>{listHeaderProps.title}</h2>
                    <span>총 <strong>{formatNumber(listHeaderProps.total)}</strong>건</span>
                </div>

                <div>
                    <label>
                        {listHeaderProps.sortLabel ?? "요청일시"}
                        <select name="sortType" value={listHeaderProps.sortType} onChange={e => listHeaderProps.onChange(e.target.name, e.target.value)}>
                            <option value="desc">최신순</option>
                            <option value="asc">오래된순</option>
                        </select>
                    </label>

                    <label>
                        몇 개씩 보기
                        <select name="size" value={listHeaderProps.size} onChange={e => listHeaderProps.onChange(e.target.name, e.target.value)}>
                            <option value="5">5개</option>
                            <option value="10">10개</option>
                            <option value="15">15개</option>
                        </select>
                    </label>
                </div>
            </div>
        </>
    );
}