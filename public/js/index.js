
/* ==================== 상단 카드 ==================== */

const totalDisposalPriceForWeek = document.querySelector('#totalDisposalPriceForWeek'); // 최근 7일간 총 폐기 금액
const totalDisposalCountForWeek = document.querySelector('#totalDisposalCountForWeek'); // 최근 7일간 폐기 건수
const orderDisposalRate = document.querySelector('#orderDisposalRate'); // 전체 발주 대비 통폐기율
const totalDisposalPriceForToday = document.querySelector('#totalDisposalPriceForToday'); // 금일 총 폐기 금액
const todayText = document.querySelector('#today'); // 금일 날짜

/* ==================== 그래프 ==================== */

const trendChart = document.querySelector('#trendChart'); // 최근 7일간 폐기 추이
const trendPriceInput = document.querySelector('#trend-price'); // 폐기 비용 탭
const trendQuantityInput = document.querySelector('#trend-quantity'); // 폐기 수량 탭

const rateDonutSvg = document.querySelector('#rateDonutSvg'); // 통폐기율 도넛
const rateDonutNumber = document.querySelector('#rateDonutNumber'); // 통폐기율 도넛 중앙 수치
const totalOrderCount = document.querySelector('#totalOrderCount'); // 발주 상세 건수
const totalDisposalCount = document.querySelector('#totalDisposalCount'); // 폐기 발생 건수

const ingredientDonutSvg = document.querySelector('#ingredientDonutSvg'); // 식재료별 폐기 비용 도넛
const ingredientLegend = document.querySelector('#ingredientLegend'); // 식재료별 폐기 비용 범례
const ingredientTotal = document.querySelector('#ingredientTotal'); // 식재료별 총 폐기 비용

/* ==================== 전체 직영점 통계 테이블 ==================== */

const rankingRows = document.querySelector('#rankingRows'); // 금일 직영점별 폐기 비용
const storeRateRows = document.querySelector('#storeRateRows'); // 직영점별 발주 대비 통폐기율
const ingredientPriceRows = document.querySelector('#ingredientPriceRows'); // 전체 식재료별 폐기 비용
const typeRows = document.querySelector('#typeRows'); // 전체 폐기 유형별 비율
const ingredientRows = document.querySelector('#ingredientRows'); // 전체 식재료별 수량 폐기율
const dailyRows = document.querySelector('#dailyRows'); // 최근 7일간 일자별 통계

/* ==================== 매장별 통계 ==================== */

const costStore = document.querySelector('#costStore');
const typeStore = document.querySelector('#typeStore');
const ingredientStore = document.querySelector('#ingredientStore');
const ingredientCountStore = document.querySelector('#ingredientCountStore');

const storeIngredientPriceRows = document.querySelector('#storeIngredientPriceRows');
const storeTypeRows = document.querySelector('#storeTypeRows');
const storeIngredientQuantityRows = document.querySelector('#storeIngredientQuantityRows');
const storeIngredientCountRows = document.querySelector('#storeIngredientCountRows');


/* ==================== api 매핑 ==================== */
const API_BASE_URL = 'http://localhost:8881'; // 서버 주소
const statisticsUrl = '/api/v1'; // 공통 api 경로

// 진행 중인 재발급 요청 (동시에 여러 요청이 만료돼도 재발급은 한 번만 보내기 위함)
// 같은 RT로 두 번 재발급하면 서버가 탈취로 판단해 RT를 삭제한다
let reissuePromise = null;

const reissue = function () {
    if (!reissuePromise) {
        reissuePromise = fetch(API_BASE_URL + '/auth/reissue', {
            method: 'POST',
            credentials: 'include'                    // RT 쿠키 전송, 새 쿠키 저장
        })
            .then(response => {
                if (!response.ok) {
                    throw new Error('재발급 실패: ' + response.status);
                }
                sessionStorage.__au__ = response.headers.get('Authorization');
            })
            .finally(() => {
                reissuePromise = null;
            });
    }
    return reissuePromise;
};

const goLogin = function () {
    sessionStorage.removeItem('__au__');
    location.href = '/login.html';
};

// 모든 API 요청은 이 함수로
const apiFetch = function (url, options) {
    options = options || {}; // 객체가 비어있으면 빈 객체로 초기화
    options.headers = Object.assign({}, options.headers, { // 헤더에 AT 담기
        'Authorization': sessionStorage.__au__
    });

    return fetch(API_BASE_URL + url, options)
        .then(response => { // url 에 메세지 전달
            if (response.status !== 401) {
                return response;
            }

            return response.json().then(body => {
                if (body.message === 'TOKEN_EXPIRED' && !options.retried) {
                    options.retried = true; // 재요청은 한 번만
                    return reissue()
                        .then(
                            () => apiFetch(url, options), // 토큰 만료로 실패했던 api 재요청
                            error => { // 재발급 실패시 로그인
                                goLogin();
                                throw error;
                            });
                }
                goLogin();                                // INVALID_TOKEN, NOT_FOUND
                throw new Error(body.message);
            });
        });
};

/* ==================== 그래프 상수 ==================== */

const SVG_NS = 'http://www.w3.org/2000/svg';

const COLORS = [
    '#3478df',
    '#16a085',
    '#f59e0b',
    '#8b5cf6',
    '#ef6461',
    '#94a3b8'
];

const chartNumberFormatter = new Intl.NumberFormat('ko-KR', {
    maximumFractionDigits: 2
});

// 최근 7일간 폐기 추이 데이터 (탭 전환 시 재사용)
let trendData = [];


/* ==================== 공통 포맷 ==================== */

function formatNumber(value) {
    return value == null
        ? '—'
        : Number(value).toLocaleString('ko-KR');
}


function formatRate(value) {
    return value == null
        ? '—'
        : Number(value).toFixed(2) + '%';
}


function formatChartNumber(value) {
    return chartNumberFormatter.format(value);
}


function toNumber(value) {
    const number = Number(value);
    return Number.isFinite(number)
        ? Math.max(0, number)
        : 0;
}


/* ==================== 공통 테이블 처리 ==================== */

function createRow(...values) {

    const tr = document.createElement('tr');

    values.forEach(value => {
        const td = document.createElement('td');
        td.textContent = value ?? '—';
        tr.appendChild(td);
    });

    return tr;
}


// 비율 수치 + 막대 그래프 셀
function createRateBarCell(rate) {

    const td = document.createElement('td');

    const span = document.createElement('span');
    span.textContent = formatRate(rate);

    const rateBar = document.createElement('div');
    rateBar.className = 'rate-bar';

    const rateBarFill = document.createElement('div');
    rateBarFill.className = 'rate-bar-fill';
    rateBarFill.style.width =
        Math.max(0, Math.min(100, Number(rate) || 0)) + '%';

    rateBar.appendChild(rateBarFill);

    td.appendChild(span);
    td.appendChild(rateBar);

    return td;
}


function renderEmpty(tbody, colspan, message) {

    tbody.replaceChildren();

    const tr = document.createElement('tr');
    const td = document.createElement('td');

    td.colSpan = colspan;
    td.className = 'empty';
    td.textContent = message;

    tr.appendChild(td);
    tbody.appendChild(tr);
}


// 목록 데이터를 테이블에 렌더링
function renderRows(tbody, colspan, data, render) {

    tbody.replaceChildren();

    if (!Array.isArray(data) || data.length === 0) {
        renderEmpty(tbody, colspan, '조회된 데이터가 없습니다.');
        return;
    }

    const fragment = document.createDocumentFragment();

    data.forEach((row, index) => {
        fragment.appendChild(render(row, index));
    });

    tbody.appendChild(fragment);
}


/* ==================== 공통 비동기 조회 ==================== */

function fetchStatistics(url, tbody, colspan, render) {

    apiFetch(url, {
        method: 'GET'
    })
        .then(response => {

            if (!response.ok) {
                throw new Error('통계 조회 실패: ' + response.status);
            }

            return response.json();
        })
        .then(data => {
            renderRows(tbody, colspan, data, render);
        })
        .catch(error => {

            console.error(error);

            renderEmpty(tbody, colspan, '통계 조회에 실패했습니다.');
        });
}


/* ==================== SVG 공통 ==================== */

function createSvg(tag, attributes, text) {

    const element = document.createElementNS(SVG_NS, tag);

    Object.entries(attributes).forEach(([key, value]) => {
        element.setAttribute(key, String(value));
    });

    if (text !== undefined) {
        element.textContent = String(text);
    }

    return element;
}


function appendSvg(parent, tag, attributes, text) {

    const element = createSvg(tag, attributes, text);

    parent.appendChild(element);

    return element;
}


/* ==================== 최근 7일간 폐기 추이 ==================== */

function drawTrend(type, data) {

    if (!trendChart) {
        return;
    }

    const svg = trendChart;

    svg.replaceChildren();

    /* 그래프 유형 */

    const isPrice = type === 'price';

    const color = isPrice ? '#3478df' : '#16a085';

    const unit = isPrice ? '단위: 원' : '폐기 수량';

    /* 그래프 좌표 */

    const left = 90;
    const right = 550;
    const top = 40;
    const bottom = 235;

    const width = right - left;
    const height = bottom - top;

    /* 선택된 그래프 데이터 */

    const values = data.map(row => isPrice ? row.price : row.quantity);

    /* Y축 최대값 */

    const maxValue = Math.max(0, ...values);

    const step = Math.max(1, Math.ceil(maxValue / 4));

    const maxY = step * 4;

    /* 그래프 단위 */

    appendSvg(svg, 'text', {
        x: left,
        y: 16,
        fill: '#6c757d',
        'font-size': 12
    }, unit);

    /* Y축 눈금 및 가로선 */

    for (let i = 0; i <= 4; i++) {

        const value = step * i;

        const y = bottom - height * i / 4;

        appendSvg(svg, 'line', {
            x1: left,
            y1: y,
            x2: right,
            y2: y,
            stroke: '#e5e9ef',
            'stroke-width': 1
        });

        appendSvg(svg, 'text', {
            x: left - 10,
            y: y + 4,
            fill: '#6c757d',
            'font-size': 11,
            'text-anchor': 'end'
        }, formatChartNumber(value));
    }

    /* Y축 */

    appendSvg(svg, 'line', {
        x1: left,
        y1: top,
        x2: left,
        y2: bottom,
        stroke: '#adb5bd',
        'stroke-width': 1
    });

    /* X축 */

    appendSvg(svg, 'line', {
        x1: left,
        y1: bottom,
        x2: right,
        y2: bottom,
        stroke: '#adb5bd',
        'stroke-width': 1
    });

    /* 데이터가 없는 경우 */

    if (data.length === 0) {

        appendSvg(svg, 'text', {
            x: (left + right) / 2,
            y: (top + bottom) / 2,
            fill: '#6c757d',
            'font-size': 13,
            'text-anchor': 'middle'
        }, '조회된 데이터가 없습니다.');

        return;
    }

    /* 데이터별 좌표 계산 */

    const points = values.map((value, index) => {

        const x = values.length === 1
            ? (left + right) / 2
            : left + width * index / (values.length - 1);

        const y = bottom - height * value / maxY;

        return {x, y, value};
    });

    /* 꺾은선 */

    const linePoints = points
        .map(point => point.x + ',' + point.y)
        .join(' ');

    appendSvg(svg, 'polyline', {
        points: linePoints,
        fill: 'none',
        stroke: color,
        'stroke-width': 3,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
    });

    /* 데이터 점 및 날짜 */

    points.forEach((point, index) => {

        const circle = appendSvg(svg, 'circle', {
            cx: point.x,
            cy: point.y,
            r: 4.5,
            fill: color,
            stroke: '#ffffff',
            'stroke-width': 1.5
        });

        /* 마우스 오버 상세 정보 */

        appendSvg(
            circle,
            'title',
            {},
            data[index].date
            + ' : '
            + formatChartNumber(point.value)
            + (isPrice ? '원' : '')
        );

        /* 데이터 수치 */

        appendSvg(svg, 'text', {
            x: point.x,
            y: point.y - 12,
            fill: color,
            'font-size': 11,
            'font-weight': 600,
            'text-anchor': 'middle'
        }, formatChartNumber(point.value));

        /* X축 날짜 */

        const date = data[index].date;

        const dateLabel = date.length >= 10
            ? date.substring(5, 10)
            : date;

        appendSvg(svg, 'text', {
            x: point.x,
            y: bottom + 22,
            fill: '#6c757d',
            'font-size': 11,
            'text-anchor': 'middle'
        }, dateLabel);
    });
}


// 현재 선택된 탭 기준으로 추이 그래프 렌더링
function renderTrendChart() {

    const type = trendQuantityInput && trendQuantityInput.checked
        ? 'quantity'
        : 'price';

    drawTrend(type, trendData);
}


/* ==================== 공통 도넛 그래프 ==================== */

function drawDonut(svg, segments) {

    if (!svg) {
        return;
    }

    svg.replaceChildren();

    /* 도넛 기본 배경 */

    appendSvg(svg, 'circle', {
        cx: 50,
        cy: 50,
        r: 40,
        fill: 'none',
        stroke: '#e5e9ef',
        'stroke-width': 20
    });

    /* 누적 비율 */

    let offset = 0;

    segments.forEach(segment => {

        const percentage = Math.max(
            0,
            Math.min(100 - offset, segment.percentage)
        );

        if (percentage === 0) {
            return;
        }

        appendSvg(svg, 'circle', {
            cx: 50,
            cy: 50,
            r: 40,
            pathLength: 100,
            fill: 'none',
            stroke: segment.color,
            'stroke-width': 20,
            'stroke-dasharray': percentage + ' ' + (100 - percentage),
            'stroke-dashoffset': -offset,
            transform: 'rotate(-90 50 50)'
        });

        offset += percentage;
    });
}


/* ==================== 발주 대비 통폐기율 ==================== */

function drawRateDonut(rateValue) {

    const rate = Math.min(100, toNumber(rateValue));

    drawDonut(rateDonutSvg, [
        {
            percentage: rate,
            color: '#3478df'
        }
    ]);
}


/* ==================== 식재료별 폐기 비용 ==================== */

function drawIngredientDonut(disposalCostsByIngredient) {

    if (!ingredientDonutSvg || !ingredientLegend || !ingredientTotal) {
        return;
    }

    ingredientLegend.replaceChildren();

    const costs = (disposalCostsByIngredient ?? [])
        .map(row => ({
            name: row.ingredientName || '',
            price: toNumber(row.totalDisposalPrice)
        }))
        .filter(row => row.price > 0)
        .sort((a, b) => b.price - a.price);

    /* 전체 식재료 폐기 비용 */

    const total = costs.reduce((sum, row) => sum + row.price, 0);

    ingredientTotal.textContent = formatChartNumber(total) + '원';

    /* 데이터가 없는 경우 */

    if (total === 0) {

        drawDonut(ingredientDonutSvg, []);

        const empty = document.createElement('div');
        empty.className = 'empty';
        empty.textContent = '조회된 폐기 비용이 없습니다.';

        ingredientLegend.appendChild(empty);

        return;
    }

    /* 폐기 비용 상위 5개 + 6위 이하 합산(기타) */

    const items = costs.slice(0, 5).map((row, index) => ({
        name: row.name,
        price: row.price,
        color: COLORS[index]
    }));

    const otherPrice = costs.slice(5).reduce((sum, row) => sum + row.price, 0);

    if (otherPrice > 0) {
        items.push({
            name: '기타',
            price: otherPrice,
            color: COLORS[5]
        });
    }

    /* 도넛 그래프 렌더링 */

    drawDonut(ingredientDonutSvg, items.map(row => ({
        percentage: row.price / total * 100,
        color: row.color
    })));

    /* 우측 범례 생성 */

    items.forEach(row => {

        const item = document.createElement('div');
        item.className = 'ingredient-item';

        const dot = document.createElement('span');
        dot.className = 'legend-dot';
        dot.style.backgroundColor = row.color;

        const name = document.createElement('span');
        name.className = 'ingredient-name';
        name.textContent = row.name;
        name.title = row.name;

        const price = document.createElement('span');
        price.className = 'ingredient-price';
        price.textContent = formatChartNumber(row.price) + '원';

        item.appendChild(dot);
        item.appendChild(name);
        item.appendChild(price);

        ingredientLegend.appendChild(item);
    });
}


/* ==================== 상단 카드 / 통폐기율 ==================== */

function renderSummary(summary) {

    if (!summary) {
        return;
    }

    totalDisposalPriceForWeek.textContent = formatNumber(summary.totalDisposalPriceForWeek) + '원';
    totalDisposalCountForWeek.textContent = formatNumber(summary.totalDisposalCountForWeek) + '건';
    orderDisposalRate.textContent = formatRate(summary.orderDisposalRate);
    totalDisposalPriceForToday.textContent = formatNumber(summary.totalDisposalPriceForToday) + '원';
    todayText.textContent = summary.today ?? '';

    rateDonutNumber.textContent = summary.orderDisposalRate == null
        ? '0.00%'
        : formatRate(summary.orderDisposalRate);
    totalOrderCount.textContent = formatNumber(summary.totalOrderCount) + '건';
    totalDisposalCount.textContent = formatNumber(summary.totalDisposalCount) + '건';
}


/* ==================== 전체 직영점 통계 테이블 ==================== */

function renderOverallTables(data) {

    // 금일 직영점별 폐기 비용
    renderRows(rankingRows, 3, data.storeDisposalCostRanking, (row, index) => {
        const tr = createRow(
            index + 1,
            row.storeName,
            formatNumber(row.totalDisposalPrice) + '원'
        );
        tr.cells[2].className = 'text-end';
        return tr;
    });

    // 직영점별 발주 대비 통폐기율
    renderRows(storeRateRows, 4, data.storeOrderDisposalRates, row => createRow(
        row.storeName,
        row.totalOrderCount,
        row.totalDisposalCount,
        formatRate(row.disposalRatePct)
    ));

    // 전체 식재료별 폐기 비용
    renderRows(ingredientPriceRows, 3, data.disposalCostsByIngredient, row => createRow(
        row.ingredientName,
        row.totalDisposalQuantity,
        formatNumber(row.totalDisposalPrice) + '원'
    ));

    // 전체 폐기 유형별 비율
    renderRows(typeRows, 3, data.disposalTypeRates, row => {
        const tr = createRow(
            row.disposalType,
            formatNumber(row.disposalCount) + '건'
        );
        tr.appendChild(createRateBarCell(row.disposalRatePct));
        return tr;
    });

    // 전체 식재료별 수량 폐기율
    renderRows(ingredientRows, 4, data.ingredientDisposalQuantityRates, row => {
        const tr = createRow(
            row.ingredientName,
            formatNumber(row.totalOrderQuantity) + (row.orderUnit ?? ''),
            formatNumber(row.totalDisposalQuantity) + (row.orderUnit ?? '')
        );
        tr.appendChild(createRateBarCell(row.disposalRatePct));
        return tr;
    });

    // 최근 7일간 일자별 통계
    renderRows(dailyRows, 4, data.dailyDisposalTotals, row => createRow(
        row.disposalDate,
        row.disposalCount,
        row.totalDisposalQuantity,
        formatNumber(row.totalDisposalPrice) + '원'
    ));
}


/* ==================== 매장 선택 셀렉트 ==================== */

function renderStoreOptions(storeList, selectedStoreId) {

    [costStore, typeStore, ingredientStore, ingredientCountStore].forEach(select => {

        select.replaceChildren();

        if (!Array.isArray(storeList) || storeList.length === 0) {
            const option = document.createElement('option');
            option.value = '';
            option.textContent = '등록된 직영점이 없습니다.';
            select.appendChild(option);
            return;
        }

        storeList.forEach(store => {
            const option = document.createElement('option');
            option.value = store.storeId;
            option.textContent = store.storeName;
            option.selected = selectedStoreId != null && store.storeId === selectedStoreId;
            select.appendChild(option);
        });
    });
}


/* ==================== 1. 매장 식재료별 폐기 비용 ==================== */

function getStoreIngredientCosts(storeId) {

    if (!storeId) {
        renderEmpty(storeIngredientPriceRows, 3, '조회된 데이터가 없습니다.');
        return;
    }

    fetchStatistics(
        statisticsUrl + '/ingredientDisposalCosts/' + storeId,
        storeIngredientPriceRows,
        3,
        row => createRow(
            row.ingredientName,
            formatNumber(row.totalDisposalQuantity),
            formatNumber(row.totalDisposalPrice) + '원'
        )
    );
}


/* ==================== 2. 매장 폐기 유형별 비율 ==================== */

function getStoreDisposalTypeRates(storeId) {

    if (!storeId) {
        renderEmpty(storeTypeRows, 3, '조회된 데이터가 없습니다.');
        return;
    }

    fetchStatistics(
        statisticsUrl + '/disposalTypeRates/' + storeId,
        storeTypeRows,
        3,
        row => {
            const tr = createRow(
                row.disposalType,
                formatNumber(row.disposalCount) + '건'
            );
            tr.appendChild(createRateBarCell(row.disposalRatePct));
            return tr;
        }
    );
}


/* ==================== 3. 매장 식재료별 수량 폐기율 ==================== */

function getStoreIngredientQuantityRates(storeId) {

    if (!storeId) {
        renderEmpty(storeIngredientQuantityRows, 4, '조회된 데이터가 없습니다.');
        return;
    }

    fetchStatistics(
        statisticsUrl + '/ingredientDisposalQuantityRates/' + storeId,
        storeIngredientQuantityRows,
        4,
        row => createRow(
            row.ingredientName,
            formatNumber(row.totalOrderQuantity) + (row.orderUnit ?? ''),
            formatNumber(row.totalDisposalQuantity) + (row.orderUnit ?? ''),
            formatRate(row.disposalRatePct)
        )
    );
}


/* ==================== 4. 매장 식재료별 건수 폐기율 ==================== */

function getStoreIngredientCountRates(storeId) {

    if (!storeId) {
        renderEmpty(storeIngredientCountRows, 4, '조회된 데이터가 없습니다.');
        return;
    }

    fetchStatistics(
        statisticsUrl + '/ingredientDisposalCountRates/' + storeId,
        storeIngredientCountRows,
        4,
        row => createRow(
            row.ingredientName,
            formatNumber(row.totalOrderCount),
            formatNumber(row.totalDisposalCount),
            formatRate(row.disposalRatePct)
        )
    );
}


/* ==================== 메인 대시보드 조회 ==================== */

const getMainDashboard = function () {

    return apiFetch(statisticsUrl + '/main/dashboard', {method: 'GET'})
        .then(response => {
            if (!response.ok) {
                throw new Error('서버 요청 실패: ' + response.status);
            }
            return response.json();
        })
        .then(data => {

            // 상단 카드 및 통폐기율
            renderSummary(data.summary);

            // 그래프
            trendData = (data.dailyTrend ?? []).map(row => ({
                date: row.date || '',
                price: toNumber(row.price),
                quantity: toNumber(row.quantity)
            }));
            renderTrendChart();
            drawRateDonut(data.summary?.orderDisposalRate);
            drawIngredientDonut(data.disposalCostsByIngredient);

            // 전체 직영점 통계 테이블
            renderOverallTables(data);

            // 매장 선택 및 매장별 통계
            renderStoreOptions(data.storeList, data.selectedStoreId);

            const storeId = data.selectedStoreId;
            getStoreIngredientCosts(storeId);
            getStoreDisposalTypeRates(storeId);
            getStoreIngredientQuantityRates(storeId);
            getStoreIngredientCountRates(storeId);
        })
        .catch(error => {

            console.error('메인 대시보드 조회 실패:', error);

            drawTrend('price', []);
            drawRateDonut(0);
            drawIngredientDonut([]);

            [
                [rankingRows, 3], [storeRateRows, 4], [ingredientPriceRows, 3],
                [typeRows, 3], [ingredientRows, 4], [dailyRows, 4],
                [storeIngredientPriceRows, 3], [storeTypeRows, 3],
                [storeIngredientQuantityRows, 4], [storeIngredientCountRows, 4]
            ].forEach(([tbody, colspan]) => {
                renderEmpty(tbody, colspan, '통계 조회에 실패했습니다.');
            });
        });
};


/* ==================== 이벤트 등록 ==================== */

trendPriceInput.addEventListener('change', () => {
    if (trendPriceInput.checked) drawTrend('price', trendData);
});

trendQuantityInput.addEventListener('change', () => {
    if (trendQuantityInput.checked) drawTrend('quantity', trendData);
});

costStore.addEventListener('change', () => getStoreIngredientCosts(costStore.value));
typeStore.addEventListener('change', () => getStoreDisposalTypeRates(typeStore.value));
ingredientStore.addEventListener('change', () => getStoreIngredientQuantityRates(ingredientStore.value));
ingredientCountStore.addEventListener('change', () => getStoreIngredientCountRates(ingredientCountStore.value));

window.addEventListener('load', () => {
    getMainDashboard();
});
