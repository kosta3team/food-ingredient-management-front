// 공통 도넛 그래프 (기존 index.js의 drawDonut)
import type { ReactNode } from "react";

export interface DonutSegment {
    percentage: number; // 0 ~ 100
    color: string;
}

interface DonutChartProps {
    segments: DonutSegment[];
    children: ReactNode; // 도넛 가운데에 표시할 내용
}

export default function DonutChart(donutChartProps: DonutChartProps) {
    const { segments, children } = donutChartProps;

    return (
        <div className="donut-chart">
            <svg viewBox="0 0 100 100" aria-hidden="true">
                {/* 도넛 기본 배경 */}
                <circle cx={50} cy={50} r={40} fill="none" stroke="#e5e9ef" strokeWidth={20} />

                {toArcs(segments).map((arc, index) => (
                    <circle
                        key={index}
                        cx={50} cy={50} r={40} pathLength={100}
                        fill="none" stroke={arc.color} strokeWidth={20}
                        strokeDasharray={arc.percentage + " " + (100 - arc.percentage)}
                        strokeDashoffset={-arc.offset}
                        transform="rotate(-90 50 50)"
                    />
                ))}
            </svg>

            <div className="donut-center">{children}</div>
        </div>
    );
}

// 비율을 누적해서 각 조각의 시작 위치(offset) 계산. 합계가 100을 넘지 않게 자른다
function toArcs(segments: DonutSegment[]) {
    const arcs: (DonutSegment & { offset: number })[] = [];
    let offset = 0;

    for (const segment of segments) {
        const percentage = Math.max(0, Math.min(100 - offset, segment.percentage));
        if (percentage === 0) continue;

        arcs.push({ ...segment, percentage, offset });
        offset += percentage;
    }

    return arcs;
}
