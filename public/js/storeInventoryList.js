let currentParams = new URLSearchParams();
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('searchBtn').addEventListener('click', searchInventory);

    // 페이지 버튼 (이전 / 숫자 / 다음)
    document.querySelectorAll('#prevPageBtn, #nextPageBtn, .page-number-btn').forEach(btn => {
        btn.addEventListener('click', () => loadInventoryList(Number(btn.dataset.page)));
    });
});

// 재고 목록 조회
async function loadInventoryList(page = 1) {
    const tbody = document.getElementById('inventoryTableBody');
    const params = new URLSearchParams(currentParams);
    params.set('page', page);

    try {
        const response = await fetch('/api/store/inventory/list?' + params.toString());
        if (!response.ok) throw new Error('재고 목록 조회 실패: ' + response.status);

        const data = await response.json();   // PageInfo
        const list = data.list;

        updatePagination(data.pageNum, data.pages);
        updateListFooter(data);

        if (list.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center text-secondary py-4">조회된 재고가 없습니다.</td></tr>';
            return;
        }

        tbody.innerHTML = list.map((item, index) => `
            <tr>
              <td>${data.startRow + index}</td>
              <td>${item.subCategoryName}</td>
              <td>${item.ingredientName}</td>
              <td>${item.storageType}</td>
              <td>${item.currentQuantity} ${item.orderUnit}</td>
              <td>${item.userName ?? '-'}</td>
              <td>
                <button type="button" class="btn btn-outline-primary btn-sm btn-detail"
                        data-store-id="${item.storeId}"
                        data-ingredient-id="${item.ingredientId}">상세 보기</button>
              </td>
<td>
  <button type="button" class="btn btn-outline-danger btn-sm btn-disposal"
          data-ingredient-id="${item.ingredientId}"
          data-ingredient-name="${item.ingredientName}">폐기 요청</button>
</td>            </tr>
        `).join('');
    } catch (e) {
        console.error(e);
        tbody.innerHTML = '<tr><td colspan="8" class="text-center text-danger py-4">재고 목록을 불러오지 못했습니다.</td></tr>';
    }
}


function searchInventory() {
    const params = new URLSearchParams();

    const subCategoryName = document.getElementById('subCategoryName').value.trim();
    if (subCategoryName) params.append('subCategoryName', subCategoryName);

    const ingredientName = document.getElementById('ingredientName').value.trim();
    if (ingredientName) params.append('ingredientName', ingredientName);

    currentParams = params;   // 검색 조건 저장
    loadInventoryList(1);     // 검색하면 1페이지부터
}

// 페이지 버튼 숫자/활성화 갱신
function updatePagination(currentPage, totalPages) {
    const pageButtons = document.querySelectorAll('.page-number-btn');
    const prevBtn = document.getElementById('prevPageBtn');
    const nextBtn = document.getElementById('nextPageBtn');
    const blockSize = pageButtons.length;   // 5

    const startPage = Math.floor((Math.max(1, currentPage) - 1) / blockSize) * blockSize + 1;
    const endPage = Math.min(startPage + blockSize - 1, totalPages);

    pageButtons.forEach((btn, i) => {
        const page = startPage + i;
        const out = page > totalPages;
        btn.textContent = page;
        btn.dataset.page = page;
        btn.parentElement.hidden = out;
        btn.parentElement.classList.toggle('active', page === currentPage && !out);
    });

    prevBtn.dataset.page = Math.max(1, startPage - blockSize);
    prevBtn.disabled = startPage === 1 || totalPages === 0;
    prevBtn.parentElement.classList.toggle('disabled', prevBtn.disabled);

    nextBtn.dataset.page = endPage + 1;
    nextBtn.disabled = endPage >= totalPages;
    nextBtn.parentElement.classList.toggle('disabled', nextBtn.disabled);
}

// "1–10 / 총 20건"
function updateListFooter(data) {
    document.getElementById('inventoryListFooter').textContent =
        data.total === 0 ? '총 0건' : `${data.startRow}–${data.endRow} / 총 ${data.total}건`;
}
