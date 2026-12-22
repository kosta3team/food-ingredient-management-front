// 폐기 통계 표 (기존 index.js의 renderRows, renderEmpty, createRateBarCell)
import type { ReactNode } from "react";
import { formatRate } from "../statisticsFormat";

interface StatTableProps<T> {
    columns: string[];
    rows?: T[] | null;      // 조회 전이면 undefined
    failed?: boolean;       // 조회 실패
    alignEndLast?: boolean; // 마지막 열 오른쪽 정렬
    renderRow: (row: T, index: number) => ReactNode;
}

export default function StatTable<T>(statTableProps: StatTableProps<T>) {
    const { columns, rows, failed, alignEndLast, renderRow } = statTableProps;

    const message = failed ? "통계 조회에 실패했습니다."
        : rows === null || rows?.length === 0 ? "조회된 데이터가 없습니다."
        : null;

    return (
        <div className="table-scroll">
            <table className="table table-sm hq-table align-middle">
                <thead>
                    <tr>
                        {columns.map((column, index) => (
                            <th key={column} className={alignEndLast && index === columns.length - 1 ? "text-end" : undefined}>
                                {column}
                            </th>
                        ))}
                    </tr>
                </thead>

                <tbody>
                    {message
                        ? <tr><td colSpan={columns.length} className="empty">{message}</td></tr>
                        : rows?.map(renderRow)}
                </tbody>
            </table>
        </div>
    );
}

// 비율 수치 + 막대 그래프 셀
export function RateBarCell(rateBarCellProps: { rate: number | null }) {
    const width = Math.max(0, Math.min(100, Number(rateBarCellProps.rate) || 0));

    return (
        <td>
            <span>{formatRate(rateBarCellProps.rate)}</span>
            <div className="rate-bar">
                <div className="rate-bar-fill" style={{ width: width + "%" }} />
            </div>
        </td>
    );
}
