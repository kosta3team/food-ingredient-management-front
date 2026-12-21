// 서버 응답 형태

// 목록 조회 응답 (페이지 정보 포함)
export interface PageResult<T> {
    list: T[];
    total: number;    // 전체 검색 건수
    pageNum: number;  // 현재 페이지
    pages: number;    // 전체 페이지 수
    startRow: number;
    endRow: number;
}

// 폐기 목록 한 줄
export interface Disposal {
    disposalId: number;
    disposalReqAt: string;    // 요청일시
    storeName?: string;       // 직영점 (본사 목록에만 있음)
    ingredientName: string;
    disposalQuantity: number;
    disposalPrice: number;
    disposalType: string;
    processingMethod: string;
    disposalStatus: string;
    checkAt: string | null;   // 처리일시
}

// 폐기 상세 (서버 DisposalDetailResponseDTO)
export interface DisposalDetail {
    disposalId: number;
    orderDetailId: number | null;   // 폐기 재고일련번호
    disposalUnit: string;           // 처리 단위
    disposalStatus: string;         // 요청, 승인, 거절, 완료

    storeName: string;
    ingredientName: string;
    processingMethod: string;
    disposalQuantity: number | null;
    orderUnit: string | null;

    disposalReqAt: string | null;   // 요청
    reqUserName: string | null;
    reqUserRole: string | null;

    disposalAppAt: string | null;   // 승인, 거절
    appUserName: string | null;
    appUserRole: string | null;

    disposalType: string;
    disposalReason: string;
    disposalDetailReason: string | null;
    rejectReason: string | null;

    supplyPrice: number | null;     // 단가
    disposalPrice: number | null;   // 폐기 비용

    checkAt: string | null;         // 폐기 확인 (직영점이 증빙 등록)
    checkUserName: string | null;
    checkUserRole: string | null;
    disposalImg: string | null;

    role: string;                   // 현재 로그인한 사용자 권한
}
