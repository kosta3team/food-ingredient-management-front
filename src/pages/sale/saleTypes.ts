// 판매 목록 한 줄 (GET /api/v1/hq/sales, /api/v1/store/sales)
export interface Sale {
    saleId: number;
    saleAt: string;            // 판매일시
    storeName: string;         // 직영점
    menuName: string;          // 대표 메뉴
    otherMenuCount: number;    // 대표 메뉴 외 개수 ("○○ 외 N건")
    totalQuantity: number;     // 총 수량
    totalPrice: number;        // 총 판매금액
}

// 판매 상세의 메뉴 한 줄
export interface SaleDetailItem {
    menuName: string;          // 판매 메뉴
    saleQuantity: number;      // 수량
    salePrice: number;         // 단가
    amount: number;            // 금액 (수량 × 단가)
}

// 판매 상세 (GET /api/v1/hq/sales/{saleId}, /api/v1/store/sales/{saleId})
export interface SaleDetail {
    saleId: number;
    saleAt: string;
    storeName: string;
    items: SaleDetailItem[];
    totalQuantity: number;
    totalPrice: number;
}

// 판매 요약 카드 (GET /api/v1/hq/sales/summary, /api/v1/store/sales/summary)
export interface SaleSummary {
    todayPrice: number;        // 오늘 판매 금액
    monthPrice: number;        // 이번달 판매 금액
    todayCount: number;        // 오늘 판매 건수
    monthCount: number;        // 이번달 판매 건수
}