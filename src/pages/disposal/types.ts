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

// ==================== 폐기 통계 (GET /api/v1/main/dashboard) ====================

// 상단 카드, 발주 대비 통폐기율
export interface DashboardSummary {
    totalDisposalPriceForWeek: number | null;   // 최근 7일간 총 폐기 금액
    totalDisposalCountForWeek: number | null;   // 최근 7일간 폐기 건수
    orderDisposalRate: number | null;           // 전체 발주 대비 통폐기율(%)
    totalDisposalPriceForToday: number | null;  // 금일 총 폐기 금액
    today: string | null;                       // 금일 날짜
    totalOrderCount: number | null;             // 발주 상세 건수
    totalDisposalCount: number | null;          // 폐기 발생 건수
}

// 최근 7일간 폐기 추이 한 점
export interface DailyTrend {
    date: string;
    price: number;
    quantity: number;
}

// 금일 직영점별 폐기 비용
export interface StoreDisposalCost {
    storeName: string;
    totalDisposalPrice: number | null;
}

// 직영점별 발주 대비 통폐기율
export interface StoreOrderDisposalRate {
    storeName: string;
    totalOrderCount: number | null;
    totalDisposalCount: number | null;
    disposalRatePct: number | null;
}

// 식재료별 폐기 비용 (전체 / 매장)
export interface IngredientDisposalCost {
    ingredientName: string;
    totalDisposalQuantity: number | null;
    totalDisposalPrice: number | null;
}

// 폐기 유형별 비율 (전체 / 매장)
export interface DisposalTypeRate {
    disposalType: string;
    disposalCount: number | null;
    disposalRatePct: number | null;
}

// 식재료별 발주 수량 대비 폐기 수량 (전체 / 매장)
export interface IngredientQuantityRate {
    ingredientName: string;
    totalOrderQuantity: number | null;
    totalDisposalQuantity: number | null;
    orderUnit: string | null;
    disposalRatePct: number | null;
}

// 매장 식재료별 발주 건수 대비 폐기율
export interface IngredientCountRate {
    ingredientName: string;
    totalOrderCount: number | null;
    totalDisposalCount: number | null;
    disposalRatePct: number | null;
}

// 최근 7일간 일자별 통계
export interface DailyDisposalTotal {
    disposalDate: string;
    disposalCount: number | null;
    totalDisposalQuantity: number | null;
    totalDisposalPrice: number | null;
}

// 매장 선택 목록
export interface StoreOption {
    storeId: number;
    storeName: string;
}

// 대시보드 응답 전체
export interface DisposalDashboard {
    summary: DashboardSummary | null;
    dailyTrend: DailyTrend[] | null;
    disposalCostsByIngredient: IngredientDisposalCost[] | null;
    storeDisposalCostRanking: StoreDisposalCost[] | null;
    storeOrderDisposalRates: StoreOrderDisposalRate[] | null;
    disposalTypeRates: DisposalTypeRate[] | null;
    ingredientDisposalQuantityRates: IngredientQuantityRate[] | null;
    dailyDisposalTotals: DailyDisposalTotal[] | null;
    storeList: StoreOption[] | null;
    selectedStoreId: number | null;
}
