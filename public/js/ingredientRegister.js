// 식재료 등록/수정 모달
// - 목록의 [식재료 등록] 버튼 → openIngredientRegisterModal()
// - 상세 모달의 [수정] 버튼 → openIngredientEditModal(상세데이터)
document.addEventListener("DOMContentLoaded", function () {

    // 중복 생성 방지
    if (document.getElementById("ingredientRegisterModal")) return;

    // ===== 모달 HTML =====
    const modalHTML = `
        <div class="modal fade" id="ingredientRegisterModal"
             tabindex="-1" aria-labelledby="ingredientRegisterTitle" aria-hidden="true">
            <div class="modal-dialog modal-lg modal-dialog-scrollable h-100 my-0 py-3">
                <div class="modal-content h-100">

                    <div class="modal-header">
                        <h5 class="modal-title fw-bold" id="ingredientRegisterTitle">식재료 등록</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="닫기"></button>
                    </div>

                    <form id="ingredientRegisterForm" class="d-flex flex-column flex-grow-1 overflow-hidden">
                        <div class="modal-body overflow-y-auto">

                            <!-- 1. 기본 식재료 정보 -->
                            <div class="bg-light rounded p-3 mb-3">
                                <h6 class="fw-bold mb-3">기본 식재료 정보</h6>
                                <div class="row g-3">
                                    <div class="col-md-6">
                                        <label for="regIngredientName" class="form-label fw-semibold">식재료명</label>
                                        <input type="text" class="form-control" id="regIngredientName" name="ingredientName"
                                               placeholder="예: 토마토" required>
                                    </div>
                                    <div class="col-md-6">
                                        <label for="regMajorCategory" class="form-label fw-semibold">식재료 대분류</label>
                                        <select class="form-select" id="regMajorCategory" name="majorCategoryName" required>
                                            <option value="">대분류 선택</option>
                                            <option value="비가공식품">비가공식품</option>
                                            <option value="가공식품">가공식품</option>
                                        </select>
                                    </div>
                                    <div class="col-md-6">
                                        <label for="regSubCategory" class="form-label fw-semibold">식재료 소분류</label>
                                        <select class="form-select" id="regSubCategory" name="subCategoryName" required disabled>
                                            <option value="">대분류를 먼저 선택하세요</option>
                                        </select>
                                        <!-- '직접 입력' 선택 시에만 보임 -->
                                        <input type="text" class="form-control mt-2 d-none" id="regSubCategoryDirect"
                                               placeholder="새 소분류를 입력하세요 (예: 과일류)" maxlength="50">
                                    </div>
                                    <div class="col-md-6">
                                        <label for="regOrderUnit" class="form-label fw-semibold">입고 단위</label>
                                        <input type="text" class="form-control" id="regOrderUnit" name="orderUnit"
                                               placeholder="예: 박스, 봉, 판" required>
                                    </div>
                                    <div class="col-md-6">
                                        <label for="regCapacity" class="form-label fw-semibold">용량</label>
                                        <input type="number" class="form-control" id="regCapacity" name="capacity"
                                               min="1" step="1" placeholder="예: 1000" required>
                                    </div>
                                    <div class="col-md-6">
                                        <label for="regCapacityUnit" class="form-label fw-semibold">용량 단위</label>
                                        <select class="form-select" id="regCapacityUnit" name="capacityUnit" required>
                                            <option value="">단위 선택</option>
                                            <option value="g">g</option>
                                            <option value="kg">kg</option>
                                            <option value="ml">ml</option>
                                            <option value="L">L</option>
                                            <option value="개">개</option>
                                            <option value="장">장</option>
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <!-- 2. 보관 및 소비기한 정보 -->
                            <div class="bg-light rounded p-3 mb-3">
                                <h6 class="fw-bold mb-3">보관 및 소비기한 정보</h6>
                                <div class="row g-3">
                                    <div class="col-md-6">
                                        <label for="regStorageType" class="form-label fw-semibold">보관유형</label>
                                        <select class="form-select" id="regStorageType" name="storageType" required>
                                            <option value="">보관유형 선택</option>
                                            <option value="냉동">냉동</option>
                                            <option value="냉장">냉장</option>
                                            <option value="실온">실온</option>
                                        </select>
                                    </div>
                                    <div class="col-md-6">
                                        <label for="regExpirationPeriod" class="form-label fw-semibold">유통기한 (일)</label>
                                        <input type="number" class="form-control" id="regExpirationPeriod" name="expirationPeriod"
                                               min="1" placeholder="예: 30" required>
                                    </div>
                                    <div class="col-md-6">
                                        <label for="regManagementMethod" class="form-label fw-semibold">관리방식</label>
                                        <select class="form-select" id="regManagementMethod" name="managementMethod" required>
                                            <option value="">관리방식 선택</option>
                                            <option value="손질">손질</option>
                                            <option value="개봉">개봉</option>
                                            <option value="해동">해동</option>
                                        </select>
                                    </div>
                                    <div class="col-md-6">
                                        <label for="regConsumptionPeriod" class="form-label fw-semibold">소비기한 (일)</label>
                                        <input type="number" class="form-control" id="regConsumptionPeriod" name="consumptionPeriod"
                                               min="1" placeholder="예: 3" required>
                                    </div>
                                    <div class="col-md-6">
                                        <label for="regSummerConsumptionPeriod" class="form-label fw-semibold">여름 소비기한 (일)</label>
                                        <input type="number" class="form-control" id="regSummerConsumptionPeriod"
                                               name="summerConsumptionPeriod" min="1" placeholder="예: 2" required>
                                    </div>
                                </div>
                            </div>

                            <!-- 3. 공급 정보 -->
                            <div class="bg-light rounded p-3">
                                <h6 class="fw-bold mb-3">공급 정보</h6>
                                <div class="row g-3">
                                    <div class="col-md-6">
                                        <label for="regSupplyPrice" class="form-label fw-semibold">공급가액 (원)</label>
                                        <input type="number" class="form-control" id="regSupplyPrice" name="supplyPrice"
                                               min="0" placeholder="예: 15000" required>
                                    </div>
                                    <div class="col-md-6">
                                        <label for="regSupplyQuantity" class="form-label fw-semibold">공급 수량</label>
                                        <input type="number" class="form-control" id="regSupplyQuantity" name="supplyQuantity"
                                               min="1" step="1" placeholder="예: 10" required>
                                    </div>
                                </div>
                            </div>

                        </div>

                        <div class="modal-footer">
                            <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">취소</button>
                            <button type="submit" class="btn btn-primary" id="regSubmitBtn">등록</button>
                        </div>
                    </form>

                </div>
            </div>
        </div>
    `;

    // 모달을 페이지에 붙인 "뒤에" 요소를 찾아야 함
    document.body.insertAdjacentHTML("beforeend", modalHTML);

    // ===== 요소 =====
    const modalElement = document.getElementById("ingredientRegisterModal");
    const title = document.getElementById("ingredientRegisterTitle");
    const form = document.getElementById("ingredientRegisterForm");
    const submitBtn = document.getElementById("regSubmitBtn");
    const majorCategory = document.getElementById("regMajorCategory");
    const subCategory = document.getElementById("regSubCategory");
    const subCategoryDirect = document.getElementById("regSubCategoryDirect");

    const DIRECT = "__direct__";   // '직접 입력' 옵션 값
    let editingId = null;          // null이면 등록, 값이 있으면 수정

    // ===== 소분류 =====

    // 직접 입력칸 보이기/숨기기
    function toggleDirectInput(show) {
        subCategoryDirect.classList.toggle("d-none", !show);
        subCategoryDirect.required = show;
        if (!show) subCategoryDirect.value = "";
    }

    // 소분류 select 초기화
    function resetSubCategory(message) {
        subCategory.replaceChildren(new Option(message, ""));
        subCategory.disabled = true;
        toggleDirectInput(false);
    }

    // 대분류에 맞는 소분류 목록 불러오기
    async function loadSubCategories(major) {
        if (!major) {
            resetSubCategory("대분류를 먼저 선택하세요");
            return;
        }
        const response = await fetch(
            "/api/ingredient/sub-categories?majorCategoryName=" + encodeURIComponent(major));
        if (!response.ok) throw new Error("소분류 조회에 실패했습니다.");

        const names = await response.json();   // ["계란류", "채소류"]
        resetSubCategory("소분류 선택");
        names.forEach(name => subCategory.add(new Option(name, name)));
        subCategory.add(new Option("직접 입력", DIRECT));
        subCategory.disabled = false;
    }

    // 대분류 선택 → 소분류 조회
    majorCategory.addEventListener("change", async function () {
        try {
            await loadSubCategories(majorCategory.value);
        } catch (error) {
            alert(error.message);
        }
    });

    // 소분류에서 '직접 입력' 선택 → 입력칸 표시
    subCategory.addEventListener("change", function () {
        toggleDirectInput(subCategory.value === DIRECT);
    });

    // ===== 모달 열기 =====

    // 등록 모드 (HTML의 onclick="openIngredientRegisterModal()")
    window.openIngredientRegisterModal = function () {
        editingId = null;
        title.textContent = "식재료 등록";
        submitBtn.textContent = "등록";
        form.reset();
        resetSubCategory("대분류를 먼저 선택하세요");
        bootstrap.Modal.getOrCreateInstance(modalElement).show();
    };

    // 수정 모드 (d: 상세 조회 결과, ingredientDetail.js에서 호출)
    window.openIngredientEditModal = async function (d) {
        editingId = d.ingredientId;
        title.textContent = "식재료 수정";
        submitBtn.textContent = "수정";
        form.reset();

        // 기존 값 채우기
        document.getElementById("regIngredientName").value = d.ingredientName;
        majorCategory.value = d.majorCategoryName;
        document.getElementById("regOrderUnit").value = d.orderUnit;
        document.getElementById("regCapacity").value = d.capacity;
        document.getElementById("regCapacityUnit").value = d.capacityUnit;
        document.getElementById("regStorageType").value = d.storageType;
        document.getElementById("regExpirationPeriod").value = d.expirationPeriod;
        document.getElementById("regManagementMethod").value = d.managementMethod;
        document.getElementById("regConsumptionPeriod").value = d.consumptionPeriod;
        document.getElementById("regSummerConsumptionPeriod").value = d.summerConsumptionPeriod ?? "";
        document.getElementById("regSupplyPrice").value = d.supplyPrice;
        document.getElementById("regSupplyQuantity").value = d.supplyQuantity;

        // 소분류: 목록을 다 불러온 뒤 선택 (목록에 없으면 '직접 입력'으로)
        try {
            await loadSubCategories(d.majorCategoryName);
            const exists = [...subCategory.options].some(o => o.value === d.subCategoryName);
            if (exists) {
                subCategory.value = d.subCategoryName;
            } else {
                subCategory.value = DIRECT;
                toggleDirectInput(true);
                subCategoryDirect.value = d.subCategoryName;
            }
        } catch (error) {
            alert(error.message);
        }

        bootstrap.Modal.getOrCreateInstance(modalElement).show();
    };

    // ===== 등록 / 수정 저장 =====
    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (!form.reportValidity()) return;

        const data = Object.fromEntries(new FormData(form).entries());

        // '직접 입력'이면 입력한 값으로 교체
        if (data.subCategoryName === DIRECT) {
            data.subCategoryName = subCategoryDirect.value.trim();
        }

        // 숫자 칸은 숫자로 변환
        ["capacity", "expirationPeriod", "consumptionPeriod", "summerConsumptionPeriod",
            "supplyPrice", "supplyQuantity"]
            .forEach(key => data[key] = Number(data[key]));

        const isEdit = editingId !== null;

        try {
            const response = await fetch(isEdit ? "/api/ingredient/" + editingId : "/api/ingredient", {
                method: isEdit ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data)
            });
            if (!response.ok) {
                throw new Error(isEdit ? "식재료 수정에 실패했습니다." : "식재료 등록에 실패했습니다.");
            }

            alert(isEdit ? "식재료가 수정되었습니다." : "식재료가 등록되었습니다.");
            bootstrap.Modal.getInstance(modalElement).hide();

            // 목록 새로고침 (ingredientList.js, 현재 검색 조건 유지 + 1페이지)
            if (typeof loadIngredientList === "function") {
                loadIngredientList(1);
            }
        } catch (error) {
            alert(error.message);
        }
    });
});