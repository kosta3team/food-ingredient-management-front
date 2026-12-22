import { formatNumber } from "../../../utils/format";

interface ListTitleProps {
    title: string;
    total?: number; // 전체 검색 건수
}

// 목록 상단의 제목과 총 건수 
export default function ListTitle(listTitleProps: ListTitleProps) {
    return (
        <div className="list-header">
            <div>
                <h2>{listTitleProps.title}</h2>
                <span>총 <strong>{formatNumber(listTitleProps.total)}</strong>건</span>
            </div>
        </div>
    );
}