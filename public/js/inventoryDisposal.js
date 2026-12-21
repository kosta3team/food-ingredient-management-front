// 재고 → 폐기 요청/등록 모달 (본사·직영점 공용)
// - 등록 API 주소: 모달의 data-submit-url
// - 매장: 버튼의 data-store-id (없으면 직영점 고정값)
(function () {
    const modalEl = document.getElementById('disposalModal');
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    const form = document.getElementById('disposalForm');
    const batchSelect = document.getElementById('disBatch');
    const typeSelect = document.getElementById('disType');
    const reasonSelect = document.getElementById('disReason');
    const detailWrap = document.getElementById('disDetailWrap');
    const detailInput = document.getElementById('disDetail');
    const DIRECT = '직접 입력';

    // 상세 사유 칸 보이기/숨기기
    function toggleDetail(show) {
        detailWrap.classList.toggle('d-none', !show);
        detailInput.required = show;
        if (!show) detailInput.value = '';
    }

    let ingredientId = null;
    let storeId = null;
    let batches = [];

    const day = v => v ? v.substring(0, 10) : '-';
    const dateTime = v => v ? v.replace('T', ' ').substring(0, 16) : '-';
    // 입고일련번호: 입고일(yyyyMMdd) + 입고 건 번호 4자리 → 202611060001
    const serial = b => (b.storeAt ? b.storeAt.substring(0, 10).replaceAll('-', '') : '') + String(b.orderDetailId).padStart(4, '0');

    async function getJson(url) {
        const res = await fetch(url);
        if (!res.ok) throw new Error('조회 실패: ' + res.status);
        return res.json();
    }

    // 선택한 입고 건 정보 표시
    function showBatch() {
        const b = batches.find(x => String(x.orderDetailId) === batchSelect.value);
        if (!b) return;
        document.getElementById('disSerial').textContent = serial(b);
        document.getElementById('disStoreAt').textContent = dateTime(b.storeAt);
        document.getElementById('disExpiration').textContent = day(b.expirationDate);
        document.getElementById('disConsumption').textContent = day(b.consumptionAt);
        document.getElementById('disCurrent').textContent = b.currentQuantity + ' ' + b.orderUnit;
        document.getElementById('disQuantity').value = b.currentQuantity + ' ' + b.orderUnit;
    }

    // 모달 열기
    async function open(btn) {
        ingredientId = btn.dataset.ingredientId;
        storeId = btn.dataset.storeId || 2;   // 본사 화면: 행의 직영점 / 직영점 화면: 내 매장 (TODO: 로그인)
        form.reset();
        document.getElementById('disIngredient').textContent = btn.dataset.ingredientName;
        document.getElementById('disReqAt').value = dateTime(new Date(Date.now() + 9 * 3600 * 1000).toISOString());
        reasonSelect.replaceChildren(new Option('폐기유형을 먼저 선택하세요', ''));
        reasonSelect.disabled = true;
        toggleDetail(false);

        try {
            // 입고 건 목록
            batches = await getJson('/api/inventory/batches?storeId=' + storeId + '&ingredientId=' + ingredientId);
            if (batches.length === 0) {
                alert('폐기할 수 있는 입고 건이 없습니다.');
                return;
            }
            batchSelect.replaceChildren(...batches.map(b =>
                new Option(dateTime(b.storeAt) + ' 입고 · 남은 ' + b.currentQuantity + ' ' + b.orderUnit, b.orderDetailId)));
            showBatch();

            // 폐기유형 목록
            const types = await getJson('/api/inventory/disposal-types');
            typeSelect.replaceChildren(new Option('선택', ''), ...types.map(t => new Option(t, t)));

            modal.show();
        } catch (e) {
            alert(e.message);
        }
    }

    batchSelect.addEventListener('change', showBatch);

    // 폐기유형 → 사유 목록
    typeSelect.addEventListener('change', async () => {
        reasonSelect.replaceChildren(new Option('선택', ''));
        reasonSelect.disabled = true;
        toggleDetail(false);                                    // 추가: 유형 바뀌면 숨김
        if (!typeSelect.value) return;
        try {
            const reasons = await getJson('/api/inventory/disposal-reasons?disposalType=' + encodeURIComponent(typeSelect.value));
            reasons.forEach(r => reasonSelect.add(new Option(r, r)));
            reasonSelect.add(new Option('직접 입력', DIRECT));   // 추가
            reasonSelect.disabled = false;
        } catch (e) {
            alert(e.message);
        }
    });

    // 사유에서 '직접 입력' 선택 → 상세 사유 칸 표시
    reasonSelect.addEventListener('change', () => {
        toggleDetail(reasonSelect.value === DIRECT);
    });

    // 등록
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!form.reportValidity()) return;
        if (!confirm('선택한 입고 건의 남은 수량 전체를 폐기 요청하시겠습니까?')) return;

        try {
            const res = await fetch(modalEl.dataset.submitUrl, {   // 화면마다 다른 API
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    storeId: Number(storeId),
                    ingredientId: Number(ingredientId),
                    orderDetailId: Number(batchSelect.value),
                    processingMethod: document.getElementById('disMethod').value,
                    disposalType: typeSelect.value,
                    disposalReason: reasonSelect.value,
                    disposalDetailReason: reasonSelect.value === DIRECT ? detailInput.value.trim() : null
                })
            });
            if (!res.ok) throw new Error('폐기 등록에 실패했습니다.');

            alert('폐기가 등록되었습니다.');
            modal.hide();
            if (typeof loadInventoryList === 'function') loadInventoryList(1);   // 잔여수량 갱신
        } catch (e) {
            alert(e.message);
        }
    });

    // 목록의 [폐기 요청]/[폐기 등록] 버튼 (목록이 다시 그려져도 동작)
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('.btn-disposal');
        if (btn) open(btn);
    });
})();