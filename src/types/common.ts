// 여러 도메인이 같이 쓰는 서버 응답 타입

// 목록 조회 응답 (페이지 정보 포함)
export interface PageResult<T> {
    list: T[];
    total: number;    // 전체 검색 건수
    pageNum: number;  // 현재 페이지
    pages: number;    // 전체 페이지 수
    startRow: number;
    endRow: number;
}
