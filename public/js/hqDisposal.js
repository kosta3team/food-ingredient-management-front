const hqDisposalurl = "/api/v1"; // 공통 api 주소
// 검색 조건
const storeName = document.querySelector("#storeName");
const ingredientName = document.querySelector("#ingredientName");
const disposalStatus = document.querySelector("#status");
const startDate = document.querySelector("#startDate");
const endDate = document.querySelector("#endDate");
const disposalType = document.querySelector("#disposalType");
const processingMethod = document.querySelector("#disposalTiming");

const sortType = document.querySelector("#requestedAtSort"); // 정렬
const pageSize = document.querySelector("#pageSize"); // 표시될 항목 개수
const tbody = document.querySelector("#disposalListRows"); // 폐기 목록
const searchedCount = document.querySelector("#disposalTotalCount"); // 검색된 수
const searchBtn = document.querySelector("#disposalSearchBtn"); // 검색 버튼
const searchFilterResetBtn =document.querySelector("#disposalResetBtn"); // 검색 필터 리셋 버튼

const pendingDisposalCount =document.querySelector("#pendingDisposalCount"); // 대기 중인 폐기 건수
const todayDisposalCount = document.querySelector("#todayDisposalCount"); // 금일 폐기 처리 건수
const todayDisposalPrice =document.querySelector("#todayDisposalPrice"); // 금일 총폐기 금액


/**
 * TODO : 서버에서 처리 예정
 * 날짜 문자열/타임스탬프를
 * yyyy-MM-dd HH:mm:ss 형식으로 변환
 *
 * 값이 없으면 '—', 파싱 실패 시 원본 문자열 반환
 */
function formatDateTime(value) {

    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    const yyyy = date.getFullYear();
    const MM = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    const HH = String(date.getHours()).padStart(2, "0");
    const mm = String(date.getMinutes()).padStart(2, "0");
    const ss = String(date.getSeconds()).padStart(2, "0");

    return `${yyyy}-${MM}-${dd} ${HH}:${mm}:${ss}`;
}

/**
 * TODO : 공용 파일로 분리
 * 숫자 포맷 (천 단위 콤마)
 * null/undefined/NaN 방어
 */
function formatNumber(value) {
    const num = Number(value);
    if (value === null || value === undefined || Number.isNaN(num)) { return "0"; }
    return num.toLocaleString("ko-KR");
}

/**
 * 폐기 상태에 따른 CSS 클래스명 반환
 */
function getStatusClass(status) {

    switch (status) {

        case "승인":
            return "status-approved";

        case "거절":
            return "status-rejected";

        case "완료":
            return "status-completed";

        case "요청":
        default:
            return "status-pending";
    }
}

// 항목이 없을때 표시되어야 할 형태
function renderEmptyRow() {

    tbody.innerHTML = `
        <tr>
            <td colspan="10"
                class="text-center text-secondary py-4">
                조회된 폐기 내역이 없습니다.
            </td>
        </tr>
    `;
}

// 폐기 항목 형태
function createDisposalRowTemplate() {
    return `
        <td class="nowrap"
            style="white-space:nowrap !important;word-break:keep-all;">
        </td>

        <td></td>

        <td class="fw-semibold"></td>

        <td class="nowrap"></td>

        <td class="cost-cell"></td>

        <td></td>

        <td></td>

        <td>
            <span class="status"></span>
        </td>

        <td class="nowrap"
            style="white-space:nowrap !important;word-break:keep-all;">
        </td>

        <td class="text-center">
            <button type="button"
                    class="btn btn-outline-primary btn-sm py-0 px-2 nowrap disposal-detail-btn">
                상세
            </button>
        </td>
    `;
}

// 최종적으로 목록에 표시되어야 하는 형태 생성
function createDisposalRow(item) {
    const tr = document.createElement("tr");
    // 폐기 상세 조회를 위한 ID 저장
    if (item.disposalId != null) {
        tr.dataset.disposalId = item.disposalId;
    }
    // HTML 구조 생성
    tr.innerHTML = createDisposalRowTemplate();
    // 각 셀에 데이터 삽입
    const cells = tr.cells;
    cells[0].textContent = formatDateTime(item.disposalReqAt);
    cells[1].textContent = item.storeName ?? "—";
    cells[2].textContent = item.ingredientName ?? "—";
    cells[3].textContent = formatNumber(item.disposalQuantity);
    cells[4].textContent = formatNumber(item.disposalPrice) + "원";
    cells[5].textContent = item.disposalType ?? "—";
    cells[6].textContent = item.processingMethod ?? "—";
    cells[8].textContent = formatDateTime(item.checkAt);
    // 폐기 상태 및 CSS 클래스 설정
    const statusElement = tr.querySelector(".status");
    statusElement.textContent = item.disposalStatus ?? "—";
    statusElement.classList.add(getStatusClass(item.disposalStatus));
    // 상세 버튼에 폐기 ID 설정
    const detailButton = tr.querySelector(".disposal-detail-btn");
    detailButton.dataset.disposalId = item.disposalId ?? "";
    return tr;
}

// 페기 목록
function renderDisposalRows(data) {
    const list = data.list ?? [];
    // 전체 검색 건수 갱신
    searchedCount.textContent = formatNumber(data.total);
    // 기존 목록 제거
    tbody.replaceChildren();
    // 조회 결과가 없는 경우
    if (!Array.isArray(list) || list.length === 0) {
        renderEmptyRow();
        return;
    }
    // 생성된 행을 모아서 DOM에 한 번에 추가
    const fragment = document.createDocumentFragment();
    list.forEach(item => {
        fragment.appendChild(createDisposalRow(item));
    });
    tbody.appendChild(fragment);
}

/**
 * 검색 조건을 기본값으로 초기화한다.
 */
const resetFilter = function () {

    // 텍스트 및 날짜 입력값 초기화
    if (storeName) storeName.value = "";
    if (ingredientName) ingredientName.value = "";
    if (startDate) startDate.value = "";
    if (endDate) endDate.value = "";

    // 셀렉트 박스 기본값으로 초기화
    if (disposalStatus) disposalStatus.selectedIndex = 0;
    if (disposalType) disposalType.selectedIndex = 0;
    if (processingMethod) processingMethod.selectedIndex = 0;
    if (sortType) sortType.selectedIndex = 0;
    if (pageSize) pageSize.selectedIndex = 0;
};


/**
 * 선택한 페이지로 비동기 조회 요청
 */
const changePage = function (page) {
    getDisposalList(page);
};

const getSearchFilterData = function (page) {
    // 유효하지 않은 페이지 번호 방어
    if (!Number.isInteger(page) || page < 1) {
        return;
    }

    return queryMap = {
        storeName: storeName.value.trim(),
        ingredientName: ingredientName.value.trim(),
        disposalStatus: disposalStatus.value,
        startDate: startDate.value,
        endDate: endDate.value,
        disposalType: disposalType.value,
        processingMethod: processingMethod.value,
        sortType: sortType.value,
        page: page,
        size: pageSize.value
    };
}

const getDisposalList = function (page) {

    const filterData = getSearchFilterData(page);

    const queryParams = new URLSearchParams(filterData);

    return fetch(hqDisposalurl + "/hq/disposalList?" + queryParams.toString(), {
        method: "GET",
    })
        .then((response) => {
            if (!response.ok) {
                throw new Error(
                    "서버 요청 실패: " + response.status
                );
            }
            return response.json();
        })
        .then((data) => {
            // 폐기 목록 갱신
            renderDisposalRows(data);
            // 하단 조회 범위 갱신
            updateListFooter(data);
            // 기존 페이지 버튼의 속성 갱신
            updatePagination(data.pageNum, data.pages);
        })
        .catch((error) => {
            tbody.innerHTML = `
                <tr>
                    <td colspan="10"
                        class="text-center text-danger py-4">
                        목록을 불러오는 중 오류가 발생했습니다.
                    </td>
                </tr>
            `;
        });
};

const updateDisposalCard = function () {

    fetch(hqDisposalurl + "/hq/disposalSummary", {
        method: "GET"
    })
        .then(response => {

            if (!response.ok) {
                throw new Error("서버 요청 실패: " + response.status);
            }

            return response.json();
        })
        .then(data => {
            pendingDisposalCount.textContent = formatNumber(data.pendingDisposalCount) + "건";
            todayDisposalCount.textContent = formatNumber(data.todayDisposalCount) + "건";
            todayDisposalPrice.textContent = formatNumber(data.todayDisposalPrice) + "원";
        })
        .catch(error => {
            console.error("폐기 카드 갱신 실패:", error);
        });
};


const getDisposalTypeList = function () {
    return fetch( hqDisposalurl + "/disposalTypeList", {
    }).then((response) => {
        if (!response.ok) {
            throw new Error(
                "서버 요청 실패: " + response.status
            );
        }
        return response.json();
    }).then((data) => {

        const disposalType = document.querySelector("#disposalType");
        disposalType.innerHTML = '<option value="">전체</option>';

        data.forEach(type => {
            const option = document.createElement("option");
            option.value = type;
            option.text = type;
            disposalType.appendChild(option);
        });
    })
}

searchBtn.addEventListener("click", () => getDisposalList(1));
searchFilterResetBtn.addEventListener("click", () => resetFilter());

// 이전 페이지 블록 이동
prevPageBtn.addEventListener("click", () => {
    // 이전 버튼이 가지고 있는 페이지 번호 추출
    const page = Number(prevPageBtn.dataset.page);
    changePage(page);
});

// 다음 페이지 블록 이동
nextPageBtn.addEventListener("click", () => {
    // 다음 버튼이 가지고 있는 페이지 번호 추출
    const page = Number(nextPageBtn.dataset.page);
    changePage(page);
});

// 숫자 페이지 버튼 이벤트 등록
// 기존 버튼을 유지하므로 최초 한 번만 등록
pageButtons.forEach(button => {
    button.addEventListener("click", () => {
        // 클릭 시점에 버튼이 가지고 있는 페이지 번호 추출
        const page = Number(button.dataset.page);
        // 해당 페이지 비동기 조회
        changePage(page);
    });
});

pageSize.addEventListener("change", () => getDisposalList(1));

sortType.addEventListener("change", () => getDisposalList(1));

window.addEventListener("load", () => {
    getDisposalList();
    updateDisposalCard();
    getDisposalTypeList();
})