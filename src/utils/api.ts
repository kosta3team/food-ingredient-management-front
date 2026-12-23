// 모든 API 요청은 이 api로 보낸다. (기존 index.js의 apiFetch를 axios로 옮김)
// - 요청마다 AT를 Authorization 헤더에 담는다
// - AT가 만료(TOKEN_EXPIRED)되면 RT로 재발급 후 한 번만 재요청한다
// - 재발급 실패, 잘못된 토큰이면 로그인 화면으로 보낸다
import axios from "axios";

const API_BASE_URL = "http://localhost:8881"; // 서버 주소

declare module "axios" {
    interface InternalAxiosRequestConfig {
        retried?: boolean; // 재요청 여부
    }
}

const api = axios.create({ baseURL: API_BASE_URL });

// 요청 전: AT 담기
api.interceptors.request.use(config => {
    const at = sessionStorage.getItem("__au__");
    if (at) {
        config.headers.Authorization = at;
    }
    return config;
});

// 진행 중인 재발급 요청 (동시에 여러 요청이 만료돼도 재발급은 한 번만 보내기 위함)
// 같은 RT로 두 번 재발급하면 서버가 탈취로 판단해 RT를 삭제한다
let reissuePromise: Promise<void> | null = null;

const reissue = () => {
    if (!reissuePromise) {
        reissuePromise = axios.post(API_BASE_URL + "/api/v1/auth/reissue", {}, { withCredentials: true }) // RT 쿠키 전송
            .then(response => {
                sessionStorage.setItem("__au__", response.headers.authorization);
            })
            .finally(() => {
                reissuePromise = null;
            });
    }
    return reissuePromise;
};

const goLogin = () => {
    sessionStorage.removeItem("__au__");
    location.href = "/login";
};

// 응답 후: 401 처리
api.interceptors.response.use(
    response => response,
    async error => {
        const { config, response } = error;

        if (response?.status !== 401) {
            throw error;
        }

        if (response.data?.message === "TOKEN_EXPIRED" && !config.retried) {
            config.retried = true; // 재요청은 한 번만
            try {
                await reissue();
            } catch (reissueError) {
                goLogin(); // 재발급 실패시 로그인
                throw reissueError;
            }
            return api(config); // 토큰 만료로 실패했던 api 재요청
        }

        goLogin(); // INVALID_TOKEN, NOT_FOUND
        throw error;
    }
);

export default api;
