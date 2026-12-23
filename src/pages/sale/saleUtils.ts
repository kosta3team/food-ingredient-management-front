// 본사/직영점 판매 목록이 같이 쓰는 함수들
import type { Sale } from "./saleTypes";

// 검색 조건 
export interface SaleFilter {
    storeName?: string;
    startDate: string;
    endDate: string;
    sortType?: string; // desc: 최신순, asc: 오래된순
    size?: string;     // 한 페이지 건수
}

// 값이 있는 검색 조건만 서버로
export const toParams = (filter: SaleFilter) => {
    const params: Record<string, string> = {};

    if (filter.storeName?.trim()) params.storeName = filter.storeName.trim();
    if (filter.startDate) params.startDate = filter.startDate;
    if (filter.endDate) params.endDate = filter.endDate;
    if (filter.sortType) params.sortType = filter.sortType;
    if (filter.size) params.size = filter.size;
    return params;
};

//  메뉴 표시
export const menuText = (sale: Sale) =>
    sale.otherMenuCount > 0 ? `${sale.menuName} 외 ${sale.otherMenuCount}건` : sale.menuName;

// 기간을 잘못 입력했는지 ?
export const isWrongPeriod = (startDate: string, endDate: string) =>
    !!startDate && !!endDate && startDate > endDate;