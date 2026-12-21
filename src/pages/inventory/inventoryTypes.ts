// 재고 화면에서 쓰는 서버 응답 타입
// 목록 응답 형태(PageResult)는 공통: ../../utils/types

// 직영점 재고 목록 한 줄 (서버 StoreInventoryListResponseDTO)
export interface StoreInventory {
    storeId: number;
    ingredientId: number;
    subCategoryName: string;   // 분류
    ingredientName: string;
    storageType: string;       // 보관 방법
    currentQuantity: number;
    orderUnit: string;         // 단위
    userName: string;          // 담당자
}

// 본사 재고 목록 한 줄 (서버 HQInventoryListResponseDTO)
export interface HqInventory {
    storeId: number;
    ingredientId: number;
    orderDetailId: number;         // 입고 건 (재고 일련번호)
    storeName: string;
    ingredientName: string;
    storageType: string;
    currentQuantity: number;
    orderUnit: string;
    storeAt: string | null;        // 입고일시
    consumptionAt: string | null;  // 소비기한
    userName: string;
}