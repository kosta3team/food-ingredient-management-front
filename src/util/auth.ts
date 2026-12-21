// 기존 public/js/sidebar.js의 getClaims를 옮김
// AT의 payload(claims)를 꺼낸다. 화면 표시용으로만 사용 (권한 검사는 서버가 한다)

export type Role = "HQ_ADMIN" | "HQ" | "STORE";

export interface Claims {
    role: Role;
    userName: string;
    storeName?: string;
}

export const getClaims = (): Claims | null => {
    const header = sessionStorage.getItem("__au__"); // "Bearer eyJ..."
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
    const bytes = Uint8Array.from(atob(payload), c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
};
