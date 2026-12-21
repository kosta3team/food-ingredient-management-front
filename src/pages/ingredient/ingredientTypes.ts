// 식재료 화면에서 쓰는 서버 응답 타입
// 목록 응답 형태(PageResult)는 공통: ../../utils/types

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