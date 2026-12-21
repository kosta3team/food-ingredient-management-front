const prevPageBtn = document.querySelector("#prevPageBtn"); // 이전 페이지
const nextPageBtn = document.querySelector("#nextPageBtn"); // 다음 페이지
const pageButtons = document.querySelectorAll(".page-number-btn"); // 페이지네이션 버튼
const listFooter = document.querySelector("#listFooter"); // 페이지 네이션 하단부 표시

/**
 * 하단 조회 범위 갱신
 * 예시 : 1–5 / 총 63건
 */
function updateListFooter(data) {
    // 하단 조회 범위 요소가 없으면 종료
    if (!listFooter) return;
    // 조회 결과가 없는 경우
    if (data.total === 0) {
        listFooter.textContent = "총 0건";
        return;
    }
    // 현재 조회 범위 및 전체 검색 건수 출력
    listFooter.textContent = formatNumber(data.startRow) + "–" + formatNumber(data.endRow) + " / 총 " + formatNumber(data.total) + "건";
}

const updatePageBtns = function (startPage, currentPage, totalPages) {
    pageButtons.forEach((button, index) => {
        const page = startPage + index; // 각 버튼이 가리킬 페이지 번호
        const isOutOfRange = page > totalPages; // 전체 페이지 개수를 초과하는지 확인
        const isActive = page === currentPage && !isOutOfRange; // 현재 조회 중인 페이지인지 확인
        button.textContent = page; // 화면에 표시되는 숫자 변경
        button.dataset.page = page; // 클릭 시 서버에 요청할 페이지 번호 변경
        // 전체 페이지를 초과하면 숨김 처리
        button.parentElement.hidden = isOutOfRange;
        button.disabled = isOutOfRange; // 숨겨진 버튼은 비활성화
        button.parentElement.classList.toggle("active", isActive); // 현재 조회 중인 페이지 강조
        // 현재 페이지 접근성 속성 갱신
        if (isActive) {
            button.setAttribute("aria-current", "page");
        } else {
            button.removeAttribute("aria-current");
        }
    });
}

const updatePrevPageBtn = function (startPage, blockSize, totalPages) {
    prevPageBtn.dataset.page = Math.max(1, startPage - blockSize); // 이전 블록의 첫 번째 페이지 번호 설정
    prevPageBtn.disabled = startPage === 1 || totalPages === 0;     // 첫 번째 블록이거나 조회 결과가 없으면 비활성화
    prevPageBtn.parentElement.classList.toggle("disabled", prevPageBtn.disabled);     // Bootstrap 비활성화 스타일 적용
}

const updateNextPageBtn = function (endPage, totalPages) {
    nextPageBtn.dataset.page = endPage + 1; // 다음 블록의 첫 번째 페이지 번호 설정
    nextPageBtn.disabled = endPage >= totalPages; // 마지막 블록이면 비활성화
    nextPageBtn.parentElement.classList.toggle("disabled", nextPageBtn.disabled); // Bootstrap 비활성화 스타일 적용
}

// 버튼 값 변경
const updatePagination = function (currentPage, totalPages) {
    const blockSize = pageButtons.length; // 버튼 개수
    // 현재 페이지가 속한 블록의 시작 번호 계산
    const startPage = Math.floor((Math.max(1, currentPage) - 1) / blockSize) * blockSize + 1;
    const endPage = Math.min(startPage + blockSize - 1, totalPages); // 현재 페이지 블록의 마지막 번호

    updatePageBtns(startPage, currentPage, totalPages);
    updatePrevPageBtn(startPage, blockSize, totalPages)
    updateNextPageBtn(endPage, totalPages)
};