// 재고 화면이 같이 쓰는 함수들
import { formatNumber } from "../../utils/format";

interface QuantityInfo {
    currentQuantity: number;          // 남은 수량 (입고 단위)
    orderUnit: string;                // 입고 단위 (예: 봉)
    capacity?: number;                // 입고 단위 1개 안의 낱개 수
    capacityUnit?: string | null;     // 낱개 단위 (예: 장)
    partialDisposedQuantity?: number; // 낱개로 이미 폐기한 수량
}

// 잔여수량 표시: 부분폐기한 낱개가 있으면 낱개까지 반영해서 보여 준다
// 예) 1봉(10장) 중 1장 폐기 → "9 장", 2봉(3kg) 중 1kg 폐기 → "1 봉 + 2 kg"
export const quantityText = (info: QuantityInfo) => {
    const { currentQuantity, orderUnit, capacity = 0, capacityUnit, partialDisposedQuantity = 0 } = info;

    if (partialDisposedQuantity <= 0 || capacity <= 1) {
        return `${formatNumber(currentQuantity)} ${orderUnit}`;
    }

    const total = currentQuantity * capacity - partialDisposedQuantity; // 남은 낱개 전체
    const boxes = Math.floor(total / capacity);
    const rest = total % capacity;
    const unit = capacityUnit ?? "개";

    if (boxes === 0) return `${formatNumber(rest)} ${unit}`;
    if (rest === 0) return `${formatNumber(boxes)} ${orderUnit}`;
    return `${formatNumber(boxes)} ${orderUnit} + ${formatNumber(rest)} ${unit}`;
};
