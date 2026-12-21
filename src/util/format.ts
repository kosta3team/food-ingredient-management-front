// 화면 표시용 공통 포맷 (기존 hqDisposal.js, storeDisposal.js에서 옮김)

// yyyy-MM-dd HH:mm:ss, 값이 없으면 '—'
export const formatDateTime = (value?: string | null) => {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;

    const pad = (n: number) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} `
        + `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

// 천 단위 콤마, 값이 없으면 0
export const formatNumber = (value?: number | null) => {
    const num = Number(value);
    if (value === null || value === undefined || Number.isNaN(num)) return "0";
    return num.toLocaleString("ko-KR");
};

// 폐기 상태별 CSS 클래스 (common.css의 .status-*)
const STATUS_CLASS: Record<string, string> = {
    요청: "status status-pending",
    승인: "status status-approved",
    거절: "status status-rejected",
    완료: "status status-completed",
};

export const statusClass = (status?: string) => STATUS_CLASS[status ?? ""] ?? "status status-pending";
