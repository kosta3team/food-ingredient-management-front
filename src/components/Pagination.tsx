// 목록 하단: 조회 범위 + 페이지 버튼 (기존 pagination.js를 옮김)
import type { PageResult } from "../utils/types";
import { formatNumber } from "../utils/format";
import "./Pagination.css";

const BLOCK_SIZE = 5; // 한 번에 보여줄 페이지 버튼 수

interface Props {
    result: PageResult<unknown> | null;
    onChange: (page: number) => void;
}

export default function Pagination({ result, onChange }: Props) {
    const current = result?.pageNum ?? 1;
    const totalPages = result?.pages ?? 0;

    // 현재 페이지가 속한 블록의 시작, 끝 번호
    const start = Math.floor((Math.max(1, current) - 1) / BLOCK_SIZE) * BLOCK_SIZE + 1;
    const end = Math.min(start + BLOCK_SIZE - 1, totalPages);

    const pages = [];
    for (let page = start; page <= end; page++) {
        pages.push(page);
    }

    // 예시 : 1–5 / 총 63건
    const summary = result && result.total > 0
        ? `${formatNumber(result.startRow)}–${formatNumber(result.endRow)} / 총 ${formatNumber(result.total)}건`
        : "총 0건";

    return (
        <div className="pagination-area">
            <p>{summary}</p>

            <nav>
                <button disabled={start === 1 || totalPages === 0} onClick={() => onChange(start - BLOCK_SIZE)}>이전</button>

                {pages.map(page => (
                    <button key={page} className={page === current ? "active" : ""} onClick={() => onChange(page)}>
                        {page}
                    </button>
                ))}

                <button disabled={end >= totalPages} onClick={() => onChange(end + 1)}>다음</button>
            </nav>
        </div>
    );
}
