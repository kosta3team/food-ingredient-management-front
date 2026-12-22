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