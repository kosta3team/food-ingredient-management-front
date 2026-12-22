// 팀원 공유 차원에서 유지 -> 삭제 예정
interface TableHeadProps {
    columns: string[];
}

export default function TableHead(tableHeadProps : TableHeadProps) {
    return (
        <>
            <thead>
                <tr>
                    {tableHeadProps.columns.map(colum => (<th key={colum}>{colum}</th>))}
                </tr>
            </thead>
        </>
    );
}