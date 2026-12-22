// 본사 폐기 통계 (기존 index.html + index.js)
import { useEffect, useState } from "react";
import api from "../../utils/api";
import type {
    DailyDisposalTotal, DisposalDashboard, DisposalTypeRate, IngredientCountRate,
    IngredientDisposalCost, IngredientQuantityRate, StoreDisposalCost, StoreOrderDisposalRate,
} from "./types";
import { formatChartNumber, formatRate, formatValue, toNumber } from "./statisticsFormat";
import TrendChart from "./components/TrendChart";
import DonutChart, { type DonutSegment } from "./components/DonutChart";
import StatTable, { RateBarCell } from "./components/StatTable";
import StoreStatPanel from "./components/StoreStatPanel";
import "./HqDisposalStatistics.css";

// 식재료별 폐기 비용 도넛 색상 (상위 5개 + 기타)
const COLORS = ["#3478df", "#16a085", "#f59e0b", "#8b5cf6", "#ef6461", "#94a3b8"];

// 상세 통계 탭
const TABS = [
    "직영점별 비용", "직영점별 폐기율", "전체 식재료 비용", "매장 식재료 비용", "전체 폐기 유형",
    "매장 폐기 유형", "전체 수량 폐기율", "매장 수량 폐기율", "매장 건수 폐기율", "일자별 통계",
];

export default function HqDisposalStatistics() {
    const [dashboard, setDashboard] = useState<DisposalDashboard | null>(null);
    const [failed, setFailed] = useState(false);
    const [trendType, setTrendType] = useState<"price" | "quantity">("price");
    const [tab, setTab] = useState(0); // 선택된 상세 통계 탭

    // 처음 들어왔을 때: 대시보드 전체 조회
    useEffect(() => {
        api.get<DisposalDashboard>("/api/v1/main/dashboard")
            .then(response => setDashboard(response.data))
            .catch(error => {
                console.error("메인 대시보드 조회 실패:", error);
                setFailed(true);
            });
    }, []);

    const summary = dashboard?.summary;
    const trendData = (dashboard?.dailyTrend ?? []).map(row => ({
        date: row.date || "",
        price: toNumber(row.price),
        quantity: toNumber(row.quantity),
    }));
    const orderDisposalRate = Math.min(100, toNumber(summary?.orderDisposalRate));
    const ingredientCost = toIngredientCost(dashboard?.disposalCostsByIngredient ?? []);

    // 선택된 탭만 보이게
    function panelClass(index: number) {
        return index === tab ? "tab-panel active" : "tab-panel";
    }

    // 특정 직영점 통계에 공통으로 넘기는 값
    // key: 대시보드가 조회되면 새로 만들어서 처음 선택된 직영점으로 조회
    const storePanel = {
        key: dashboard ? "loaded" : "loading",
        stores: dashboard?.storeList,
        initialStoreId: dashboard?.selectedStoreId,
        failed,
    };

    return (
        <div className="statistics-page">

            {/* 상단 카드 */}
            <section className="kpi-section">
                <div className="card hq-card">
                    <div className="text-secondary small">최근 7일간 총 폐기 금액</div>
                    <div className="hq-kpi-number">{withUnit(summary?.totalDisposalPriceForWeek, "원")}</div>
                    <small className="text-secondary">전체 직영점 · 최근 7일</small>
                </div>

                <div className="card hq-card">
                    <div className="text-secondary small">최근 7일간 폐기 건수</div>
                    <div className="hq-kpi-number">{withUnit(summary?.totalDisposalCountForWeek, "건")}</div>
                    <small className="text-secondary">승인 및 완료된 폐기</small>
                </div>

                <div className="card hq-card">
                    <div className="text-secondary small">전체 발주 대비 통폐기율</div>
                    <div className="hq-kpi-number">{formatRate(summary?.orderDisposalRate)}</div>
                    <small className="text-secondary">전체 기간 · 발주 상세 기준</small>
                </div>

                <div className="card hq-card">
                    <div className="text-secondary small">금일 총 폐기 금액</div>
                    <div className="hq-kpi-number">{withUnit(summary?.totalDisposalPriceForToday, "원")}</div>
                    <small className="text-secondary">{summary?.today ?? ""}</small>
                </div>
            </section>

            {/* 차트 */}
            <section className="chart-section">

                {/* 최근 7일간 폐기 추이 */}
                <div className="card hq-card">
                    <div className="dashboard-head">
                        <h6>최근 7일간 폐기 추이</h6>
                        <div className="trend-switch">
                            <button className={trendType === "price" ? "active price" : ""} onClick={() => setTrendType("price")}>폐기 비용</button>
                            <button className={trendType === "quantity" ? "active quantity" : ""} onClick={() => setTrendType("quantity")}>폐기 수량</button>
                        </div>
                    </div>
                    <div className="chart-wrap">
                        <TrendChart type={trendType} data={trendData} />
                    </div>
                </div>

                {/* 발주 대비 통폐기율 */}
                <div className="card hq-card">
                    <div className="dashboard-head">
                        <h6>발주 대비 통폐기율</h6>
                    </div>
                    <p className="note">전체 기간 · 발주 상세 건수 기준</p>

                    <div className="donut-container">
                        <DonutChart segments={[{ percentage: orderDisposalRate, color: "#3478df" }]}>
                            <div className="donut-number">
                                {summary?.orderDisposalRate == null ? "0.00%" : formatRate(summary.orderDisposalRate)}
                            </div>
                            <small className="text-secondary">통폐기율</small>
                        </DonutChart>
                    </div>

                    <div className="legend">
                        <span><span className="legend-dot legend-blue"></span>통폐기 발생</span>
                        <span><span className="legend-dot legend-gray"></span>미발생</span>
                    </div>

                    <div className="rate-summary">
                        발주 상세 <strong>{summary ? formatValue(summary.totalOrderCount) + "건" : ""}</strong>
                        {" / "}
                        폐기 발생 <strong>{summary ? formatValue(summary.totalDisposalCount) + "건" : ""}</strong>
                    </div>
                </div>

                {/* 식재료별 폐기 비용 TOP 5 */}
                <div className="card hq-card">
                    <div className="dashboard-head">
                        <h6>식재료별 폐기 비용 TOP 5</h6>
                    </div>
                    <p className="note">전체 직영점 · 전체 기간</p>

                    <div className="ingredient-chart-layout">
                        <div className="donut-container">
                            <DonutChart segments={ingredientCost.segments}>
                                <div className="ingredient-total">{formatChartNumber(ingredientCost.total)}원</div>
                                <small className="text-secondary">총 폐기 비용</small>
                            </DonutChart>
                        </div>

                        <div className="ingredient-legend">
                            {ingredientCost.total === 0
                                ? <div className="empty">조회된 폐기 비용이 없습니다.</div>
                                : ingredientCost.items.map(item => (
                                    <div key={item.name} className="ingredient-item">
                                        <span className="legend-dot" style={{ backgroundColor: item.color }}></span>
                                        <span className="ingredient-name" title={item.name}>{item.name}</span>
                                        <span className="ingredient-price">{formatChartNumber(item.price)}원</span>
                                    </div>
                                ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* 상세 통계 */}
            <section className="statistics-section">
                <div className="card hq-card">
                    <div className="dashboard-head">
                        <h6>폐기 상세 통계</h6>
                        <span className="note">매장별 통계는 직영점 선택 후 조회</span>
                    </div>

                    <div className="tab-labels">
                        {TABS.map((label, index) => (
                            <button key={label} className={index === tab ? "active" : ""} onClick={() => setTab(index)}>
                                {label}
                            </button>
                        ))}
                    </div>

                    <div className={panelClass(0)}>
                        <h6>금일 직영점별 폐기 비용</h6>
                        <StatTable columns={["순위", "직영점명", "폐기 비용"]} alignEndLast
                                   rows={dashboard?.storeDisposalCostRanking} failed={failed} renderRow={renderRankingRow} />
                    </div>

                    <div className={panelClass(1)}>
                        <h6>직영점별 발주 대비 통폐기율</h6>
                        <StatTable columns={["직영점명", "발주 건수", "폐기 건수", "폐기율"]}
                                   rows={dashboard?.storeOrderDisposalRates} failed={failed} renderRow={renderStoreRateRow} />
                    </div>

                    <div className={panelClass(2)}>
                        <h6>전체 식재료별 폐기 비용</h6>
                        <StatTable columns={["식재료명", "폐기 수량", "폐기 비용"]}
                                   rows={dashboard?.disposalCostsByIngredient} failed={failed} renderRow={renderIngredientCostRow} />
                    </div>

                    <div className={panelClass(3)}>
                        <h6>특정 직영점 식재료별 폐기 비용</h6>
                        <StoreStatPanel {...storePanel} path="/api/v1/ingredientDisposalCosts/"
                                        columns={["식재료명", "폐기 수량", "폐기 비용"]} renderRow={renderIngredientCostRow} />
                    </div>

                    <div className={panelClass(4)}>
                        <h6>전체 직영점 폐기 유형별 비율</h6>
                        <StatTable columns={["폐기 유형", "건수", "비율"]}
                                   rows={dashboard?.disposalTypeRates} failed={failed} renderRow={renderTypeRateRow} />
                    </div>

                    <div className={panelClass(5)}>
                        <h6>특정 직영점 폐기 유형별 비율</h6>
                        <StoreStatPanel {...storePanel} path="/api/v1/disposalTypeRates/"
                                        columns={["폐기 유형", "건수", "비율"]} renderRow={renderTypeRateRow} />
                    </div>

                    <div className={panelClass(6)}>
                        <h6>전체 식재료별 발주 수량 대비 폐기 수량</h6>
                        <StatTable columns={["식재료명", "발주 수량", "폐기 수량", "폐기율"]}
                                   rows={dashboard?.ingredientDisposalQuantityRates} failed={failed} renderRow={renderQuantityRateBarRow} />
                    </div>

                    <div className={panelClass(7)}>
                        <h6>특정 직영점 식재료별 발주 수량 대비 폐기 수량</h6>
                        <StoreStatPanel {...storePanel} path="/api/v1/ingredientDisposalQuantityRates/"
                                        columns={["식재료명", "발주 수량", "폐기 수량", "폐기율"]} renderRow={renderQuantityRateRow} />
                    </div>

                    <div className={panelClass(8)}>
                        <h6>특정 직영점 식재료별 발주 건수 대비 폐기율</h6>
                        <StoreStatPanel {...storePanel} path="/api/v1/ingredientDisposalCountRates/"
                                        columns={["식재료명", "발주 건수", "폐기 건수", "폐기율"]} renderRow={renderCountRateRow} />
                    </div>

                    <div className={panelClass(9)}>
                        <h6>최근 7일간 일자별 폐기 비용 및 수량</h6>
                        <StatTable columns={["날짜", "폐기 건수", "폐기 수량", "폐기 비용"]}
                                   rows={dashboard?.dailyDisposalTotals} failed={failed} renderRow={renderDailyRow} />
                    </div>
                </div>
            </section>
        </div>
    );
}

// 값 + 단위, 조회 전이면 '—'
function withUnit(value: number | null | undefined, unit: string) {
    return value === undefined ? "—" : formatValue(value) + unit;
}

// 식재료별 폐기 비용: 비용 상위 5개 + 6위 이하 합산(기타)
function toIngredientCost(rows: IngredientDisposalCost[]) {
    const costs = rows
        .map(row => ({ name: row.ingredientName || "", price: toNumber(row.totalDisposalPrice) }))
        .filter(row => row.price > 0)
        .sort((a, b) => b.price - a.price);

    const total = costs.reduce((sum, row) => sum + row.price, 0);

    const items = costs.slice(0, 5).map((row, index) => ({ ...row, color: COLORS[index] }));
    const otherPrice = costs.slice(5).reduce((sum, row) => sum + row.price, 0);
    if (otherPrice > 0) {
        items.push({ name: "기타", price: otherPrice, color: COLORS[5] });
    }

    const segments: DonutSegment[] = total === 0 ? []
        : items.map(item => ({ percentage: item.price / total * 100, color: item.color }));

    return { total, items, segments };
}

// ==================== 표 한 줄 ====================

// 금일 직영점별 폐기 비용
function renderRankingRow(row: StoreDisposalCost, index: number) {
    return (
        <tr key={index}>
            <td>{index + 1}</td>
            <td>{row.storeName ?? "—"}</td>
            <td className="text-end">{formatValue(row.totalDisposalPrice)}원</td>
        </tr>
    );
}

// 직영점별 발주 대비 통폐기율
function renderStoreRateRow(row: StoreOrderDisposalRate, index: number) {
    return (
        <tr key={index}>
            <td>{row.storeName ?? "—"}</td>
            <td>{row.totalOrderCount ?? "—"}</td>
            <td>{row.totalDisposalCount ?? "—"}</td>
            <td>{formatRate(row.disposalRatePct)}</td>
        </tr>
    );
}

// 식재료별 폐기 비용 (전체 / 매장)
function renderIngredientCostRow(row: IngredientDisposalCost, index: number) {
    return (
        <tr key={index}>
            <td>{row.ingredientName ?? "—"}</td>
            <td>{formatValue(row.totalDisposalQuantity)}</td>
            <td>{formatValue(row.totalDisposalPrice)}원</td>
        </tr>
    );
}

// 폐기 유형별 비율 (전체 / 매장)
function renderTypeRateRow(row: DisposalTypeRate, index: number) {
    return (
        <tr key={index}>
            <td>{row.disposalType ?? "—"}</td>
            <td>{formatValue(row.disposalCount)}건</td>
            <RateBarCell rate={row.disposalRatePct} />
        </tr>
    );
}

// 전체 식재료별 수량 폐기율 (막대 그래프)
function renderQuantityRateBarRow(row: IngredientQuantityRate, index: number) {
    return (
        <tr key={index}>
            <td>{row.ingredientName ?? "—"}</td>
            <td>{formatValue(row.totalOrderQuantity)}{row.orderUnit ?? ""}</td>
            <td>{formatValue(row.totalDisposalQuantity)}{row.orderUnit ?? ""}</td>
            <RateBarCell rate={row.disposalRatePct} />
        </tr>
    );
}

// 매장 식재료별 수량 폐기율
function renderQuantityRateRow(row: IngredientQuantityRate, index: number) {
    return (
        <tr key={index}>
            <td>{row.ingredientName ?? "—"}</td>
            <td>{formatValue(row.totalOrderQuantity)}{row.orderUnit ?? ""}</td>
            <td>{formatValue(row.totalDisposalQuantity)}{row.orderUnit ?? ""}</td>
            <td>{formatRate(row.disposalRatePct)}</td>
        </tr>
    );
}

// 매장 식재료별 건수 폐기율
function renderCountRateRow(row: IngredientCountRate, index: number) {
    return (
        <tr key={index}>
            <td>{row.ingredientName ?? "—"}</td>
            <td>{formatValue(row.totalOrderCount)}</td>
            <td>{formatValue(row.totalDisposalCount)}</td>
            <td>{formatRate(row.disposalRatePct)}</td>
        </tr>
    );
}

// 최근 7일간 일자별 통계
function renderDailyRow(row: DailyDisposalTotal, index: number) {
    return (
        <tr key={index}>
            <td>{row.disposalDate ?? "—"}</td>
            <td>{row.disposalCount ?? "—"}</td>
            <td>{row.totalDisposalQuantity ?? "—"}</td>
            <td>{formatValue(row.totalDisposalPrice)}원</td>
        </tr>
    );
}
