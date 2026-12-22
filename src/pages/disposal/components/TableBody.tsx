// 팀원 공유 차원에서 유지 -> 삭제 예정
interface TableBodyProps<T> {
    list: T[];
    colSpan: number;
    message?: string;
    renderRow: (item: T) => React.ReactNode; // 화면에 그릴 수 있는 값
}

export default function TableBody<T>(tableBodyProps : TableBodyProps<T>) {
    return (
        <>
            <tbody>
                    {tableBodyProps.message && (<tr className="message"><td colSpan={tableBodyProps.colSpan}>{tableBodyProps.message}</td></tr>)}
                    {tableBodyProps.list.map(tableBodyProps.renderRow)}
            </tbody>
        </>
    );
}