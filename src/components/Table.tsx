interface TableProps<T> {
    columns: string[];
    list: T[];
    message?: string;
    renderRow: (item: T) => React.ReactNode; // 화면에 그릴 수 있는 값
}

export default function Table<T>(tableProps: TableProps<T>) {
    return (
        <>
            <div className="list-table">
                <table>
                    <thead>
                        <tr>
                            {tableProps.columns.map(colum => (<th key={colum}>{colum}</th>))}
                        </tr>
                    </thead>

                    <tbody>
                        {tableProps.message && (<tr className="message"><td colSpan={tableProps.columns.length}>{tableProps.message}</td></tr>)}
                        {tableProps.list.map(tableProps.renderRow)}
                    </tbody>
                </table>
            </div>
        </>
    );
}
