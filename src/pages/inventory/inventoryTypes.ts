// 재고 화면에서 쓰는 서버 응답 타입
// 목록 응답 형태(PageResult)는 공통: ../../types/common

// 직영점 재고 목록 한 줄 (서버 StoreInventoryListResponseDTO)
export interface StoreInventory {
    storeId: number;
    ingredientId: number;
    subCategoryName: string;   // 분류
    ingredientName: string;
    storageType: string;       // 보관 방법
    currentQuantity: number;
    orderUnit: string;         // 단위
    partialDisposedQuantity: number; // 낱개로 이미 폐기한 수량
    capacity: number;          // 입고 단위 1개 안의 낱개 수
    capacityUnit: string | null;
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
    partialDisposedQuantity: number; // 낱개로 이미 폐기한 수량
    capacity: number;
    capacityUnit: string | null;
    storeAt: string | null;        // 입고일시
    consumptionAt: string | null;  // 소비기한
    userName: string;
}


// 직영점 재고 사용 이력 한 줄 (서버 StoreInventoryUsageResponseDTO)
export interface StoreInventoryUsage {
    consumptionAt: string | null;      // 소비기한
    managementStartAt: string | null;  // 관리시작일시
    expirationAt: string | null;       // 유통기한
    manufactureAt: string | null;      // 제조일자
    storeAt: string | null;            // 입고일자
    orderQuantity: number;             // 입고수량
    usageQuantity: number;             // 사용개수
    orderUnit: string;                 // 단위
}

// 직영점 재고 상세 (서버 StoreInventoryDetailResponseDTO)
export interface StoreInventoryDetail {
    storeName: string;
    ingredientName: string;
    currentQuantity: number;
    orderUnit: string;
    partialDisposedQuantity: number; // 낱개로 이미 폐기한 수량
    capacity: number;
    capacityUnit: string;
    storageType: string;
    managementMethod: string | null;
    expirationPeriod: number;
    consumptionPeriod: number;
    summerConsumptionPeriod: number;
    userName: string | null;
    usageList: StoreInventoryUsage[];
}


// 폐기용 입고 건 (서버 InventoryBatchResponseDTO)
export interface InventoryBatch {
    orderDetailId: number;
    manufactureAt: string | null;   // 제조일자
    expirationDate: string | null;  // 유통기한
    storeAt: string | null;         // 입고일시
    consumptionAt: string | null;   // 소비기한
    orderQuantity: number;
    currentQuantity: number;        // 남은 수량
    orderUnit: string;
    capacity: number;               // 입고 단위 1개 안의 낱개 수
    capacityUnit: string | null;    // 낱개 단위
    partialDisposedQuantity: number; // 낱개로 이미 폐기한 수량
}


// 본사 재고 사용 이력 한 줄 (서버 HQInventoryUsageResponseDTO)
export interface HqInventoryUsage {
    consumptionAt: string | null;      // 소비기한
    managementStartAt: string | null;  // 관리시작일시
    usageQuantity: number;             // 사용개수
    orderUnit: string;                 // 단위
}

// 본사 재고 상세 (서버 HQInventoryDetailResponseDTO)
export interface HqInventoryDetail {
    // 기본 정보
    storeName: string;
    ingredientName: string;
    currentQuantity: number;
    orderUnit: string;
    partialDisposedQuantity: number; // 낱개로 이미 폐기한 수량
    capacity: number;
    capacityUnit: string;
    storageType: string;
    managementMethod: string | null;
    expirationPeriod: number;
    consumptionPeriod: number;
    summerConsumptionPeriod: number;
    userName: string | null;

    // 입고 정보
    manufactureAt: string | null;   // 제조일자
    expirationDate: string | null;  // 유통기한
    storeAt: string | null;         // 입고일자
    orderQuantity: number;          // 입고수량

    usageList: HqInventoryUsage[];
}