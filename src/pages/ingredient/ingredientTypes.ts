// 식재료 화면에서 쓰는 서버 응답 타입
// 목록 응답 형태(PageResult)는 공통: ../../types/common

// 식재료 목록 한 줄 (서버 IngredientListResponseDTO)
export interface Ingredient {
    ingredientId: number;
    ingredientName: string;
    subCategoryName: string;   // 분류
    capacity: number;
    capacityUnit: string;      // 용량 단위
    storageType: string;       // 보관유형
    supplyPrice: number;       // 단가
}


// 식재료 상세 (서버 IngredientDetailResponseDTO)
export interface IngredientDetail {
    // 기본 식재료 정보
    ingredientId: number;
    ingredientName: string;
    majorCategoryName: string;   // 대분류
    subCategoryName: string;     // 소분류
    orderUnit: string;           // 입고 단위
    capacity: number;            // 용량
    capacityUnit: string;        // 용량 단위
    storageType: string;         // 보관유형

    // 공급 정보
    supplyPrice: number;         // 공급 단가
    supplyQuantity: number;      // 공급 수량

    // 보관 및 소비기한 정보
    managementMethod: string | null;       // 관리방식
    expirationPeriod: number;              // 유통기한(일)
    consumptionPeriod: number;             // 소비기한(일)
    summerConsumptionPeriod: number | null; // 여름 소비기한(일)

    // 기타 정보
    usableFlag: string;          // 사용가능여부 (Y / N)
    registAt: string | null;     // 등록/수정 일시
}