interface SearchFilterProps {
    children: React.ReactNode; // 페이지마다 다른 검색 입력칸들
    onReset: () => void;  // 초기화 버튼
    onSearch: () => void; // 검색 버튼
}

export default function SearchFilter(searchFilterProps: SearchFilterProps) {

    return (
        <div className="filters">
            {searchFilterProps.children}

            <div className="actions">
                <button onClick={searchFilterProps.onReset}>초기화</button>
                <button className="primary" onClick={searchFilterProps.onSearch}>검색</button>
            </div>
        </div>
    );
}
