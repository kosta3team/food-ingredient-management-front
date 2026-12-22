// 최근 7일간 폐기 추이 꺾은선 그래프 (기존 index.js의 drawTrend)
import type { DailyTrend } from "../types";
import { formatChartNumber } from "../statisticsFormat";

// 그래프 좌표 (viewBox 600 x 280 기준)
const LEFT = 90;
const RIGHT = 550;
const TOP = 40;
const BOTTOM = 235;
const WIDTH = RIGHT - LEFT;
const HEIGHT = BOTTOM - TOP;

interface TrendChartProps {
    type: "price" | "quantity"; // 폐기 비용 / 폐기 수량
    data: DailyTrend[];
}

export default function TrendChart(trendChartProps: TrendChartProps) {
    const { type, data } = trendChartProps;

    const isPrice = type === "price";
    const color = isPrice ? "#3478df" : "#16a085";
    const unit = isPrice ? "단위: 원" : "폐기 수량";

    // Y축 최대값: 4칸으로 나눠 떨어지게
    const values = data.map(row => (isPrice ? row.price : row.quantity));
    const step = Math.max(1, Math.ceil(Math.max(0, ...values) / 4));
    const maxY = step * 4;

    // 데이터별 좌표
    const points = values.map((value, index) => ({
        x: values.length === 1 ? (LEFT + RIGHT) / 2 : LEFT + WIDTH * index / (values.length - 1),
        y: BOTTOM - HEIGHT * value / maxY,
        value,
        date: data[index].date,
    }));

    return (
        <svg viewBox="0 0 600 280" preserveAspectRatio="xMidYMid meet" role="img" aria-label="최근 7일간 폐기 추이">
            {/* 그래프 단위 */}
            <text x={LEFT} y={16} fill="#6c757d" fontSize={12}>{unit}</text>

            {/* Y축 눈금 및 가로선 */}
            {[0, 1, 2, 3, 4].map(i => {
                const y = BOTTOM - HEIGHT * i / 4;
                return (
                    <g key={i}>
                        <line x1={LEFT} y1={y} x2={RIGHT} y2={y} stroke="#e5e9ef" strokeWidth={1} />
                        <text x={LEFT - 10} y={y + 4} fill="#6c757d" fontSize={11} textAnchor="end">
                            {formatChartNumber(step * i)}
                        </text>
                    </g>
                );
            })}

            {/* Y축, X축 */}
            <line x1={LEFT} y1={TOP} x2={LEFT} y2={BOTTOM} stroke="#adb5bd" strokeWidth={1} />
            <line x1={LEFT} y1={BOTTOM} x2={RIGHT} y2={BOTTOM} stroke="#adb5bd" strokeWidth={1} />

            {data.length === 0 ? (
                <text x={(LEFT + RIGHT) / 2} y={(TOP + BOTTOM) / 2} fill="#6c757d" fontSize={13} textAnchor="middle">
                    조회된 데이터가 없습니다.
                </text>
            ) : (
                <>
                    {/* 꺾은선 */}
                    <polyline
                        points={points.map(point => point.x + "," + point.y).join(" ")}
                        fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"
                    />

                    {/* 데이터 점, 수치, 날짜 */}
                    {points.map((point, index) => (
                        <g key={index}>
                            <circle cx={point.x} cy={point.y} r={4.5} fill={color} stroke="#ffffff" strokeWidth={1.5}>
                                <title>{point.date + " : " + formatChartNumber(point.value) + (isPrice ? "원" : "")}</title>
                            </circle>
                            <text x={point.x} y={point.y - 12} fill={color} fontSize={11} fontWeight={600} textAnchor="middle">
                                {formatChartNumber(point.value)}
                            </text>
                            <text x={point.x} y={BOTTOM + 22} fill="#6c757d" fontSize={11} textAnchor="middle">
                                {toDateLabel(point.date)}
                            </text>
                        </g>
                    ))}
                </>
            )}
        </svg>
    );
}

// X축 날짜: yyyy-MM-dd → MM-dd
function toDateLabel(date: string) {
    return date.length >= 10 ? date.substring(5, 10) : date;
}
