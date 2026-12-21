const logout = function () {

    axios.post("http://localhost:8881/auth/logout",
        {}, {withCredentials: true})
        .catch(error => {
            console.log(error);
    }).finally(() => {
        sessionStorage.removeItem("__au__"); // AT 제거
        location.href = "login.html"; // 로그인 페이지로 이동
    })
}

// AT의 payload(claims)를 꺼낸다. 화면 표시용으로만 사용 (권한 검사는 서버가 한다)
// 추후 사용자 정보 API(/me)가 생기면 이 함수 대신 API 응답을 사용
const getClaims = function () {
    let header = sessionStorage.__au__; // "Bearer eyJ..."
    if (!header) {
        return null;
    }

    let payload = header.replace("Bearer ", "").split(".")[1];

    // base64url → base64
    payload = payload.replace(/-/g, "+").replace(/_/g, "/");
    while (payload.length % 4 !== 0) {
        payload += "=";
    }

    // 한글(userName, storeName)이 깨지지 않도록 UTF-8로 디코딩
    let binary = atob(payload);
    let bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
}

const ROLE_LABEL = {
    HQ_ADMIN: "(본사 관리자)",
    HQ: "(본사 직원)",
    STORE: "(직영점 직원)"
};

// 사이드바 HTML을 불러온 뒤 사용자 정보로 채운다
const renderSidebar = function (claims) {
    let role = claims.role;

    if (role === "STORE") {
        document.querySelector("#storeMenu").style.display = "block";
    } else {
        document.querySelector("#hqMenu").style.display = "block";
    }

    if (role === "HQ_ADMIN") {
        document.querySelector("#joinLink").style.display = "flex";
    }

    let userName = claims.userName;
    if (claims.storeName) {
        userName = userName + " · " + claims.storeName;
    }
    document.querySelector("#sidebarUserName").textContent = userName;
    document.querySelector("#sidebarRole").textContent = ROLE_LABEL[role] || "";

    let today = new Date();
    let month = String(today.getMonth() + 1).padStart(2, "0");
    let day = String(today.getDate()).padStart(2, "0");
    document.querySelector("#sidebarToday").textContent = today.getFullYear() + "." + month + "." + day;

    // 로그아웃 버튼은 사이드바가 들어온 뒤에 존재하므로 여기서 이벤트 등록
    document.querySelector("#logout").addEventListener("click", logout);
}

const loadSidebar = function () {
    let claims = getClaims();

    // 토큰이 없으면 로그인하지 않은 상태 → 로그인 페이지로
    if (!claims) {
        location.href = "login.html";
        return;
    }

    fetch("/fragment/sidebar.html")
        .then(response => {
            if (!response.ok) {
                throw new Error("사이드바 로드 실패: " + response.status);
            }
            return response.text();
        })
        .then(html => {
            document.querySelector("#sidebarContainer").outerHTML = html;
            renderSidebar(claims);
        })
        .catch(error => {
            console.log(error);
        });
}

loadSidebar();
