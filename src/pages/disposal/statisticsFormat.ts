// 폐기 통계 화면 표시용 포맷 (기존 index.js에서 옮김)

const chartNumberFormatter = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 2 });

// 천 단위 콤마, 값이 없으면 '—'
export function formatValue(value?: number | null) {
    return value == null ? "—" : Number(value).toLocaleString("ko-KR");
}

// 소수 둘째 자리 비율, 값이 없으면 '—'
export function formatRate(value?: number | null) {
    return value == null ? "—" : Number(value).toFixed(2) + "%";
}

// 그래프 수치 (소수 둘째 자리까지)
export function formatChartNumber(value: number) {
    return chartNumberFormatter.format(value);
}

// 그래프 계산용 숫자, 숫자가 아니거나 음수면 0
export function toNumber(value?: number | null) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(0, number) : 0;
}
