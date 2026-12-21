import { Link, useNavigate } from "react-router";
import axios from "axios";
import { getClaims } from "../utils/auth";
import { useHome } from "../hooks/useHome";

// 본사 전용 메뉴 : HQ / HQ_ADMIN
const HQ_MENU = [
    { icon: "♻", title: "폐기관리", links: [
        { to: "/hq/disposalList", label: "폐기 목록 조회" },
        { to: "/hq/disposalStatistics", label: "폐기 통계" },
    ]},
    { icon: "▣", title: "재고관리", links: [{ to: "/hq/inventorys", label: "재고 목록 조회" }] },
    { icon: "🥬", title: "식재료 관리", links: [{ to: "/hq/ingredients", label: "식재료 목록 조회" }] },
    { icon: "📊", title: "판매관리", links: [{ to: "/hq/sales", label: "판매 목록 조회" }] },
    { icon: "🛒", title: "발주관리", links: [
        { to: "/hq/orders", label: "발주 목록 조회" },
        { to: "/hq/proposals", label: "발주 제안 조회" }] },
];

// 직영점 전용 메뉴 : STORE
const STORE_MENU = [
    { icon: "♻", title: "폐기관리", links: [{ to: "/store/disposalList", label: "폐기 목록 조회" }] },
    { icon: "▣", title: "재고관리", links: [{ to: "/store/inventorys", label: "재고 목록 조회" }] },
    { icon: "📊", title: "판매관리", links: [{ to: "/store/sales", label: "판매 목록 조회" }] },
    { icon: "🛒", title: "발주관리", links: [
        { to: "/store/orders", label: "발주 목록 조회" },
        { to: "/store/proposals", label: "발주 제안 조회" }] },
];

const ROLE_LABEL = {
    HQ_ADMIN: "(본사 관리자)",
    HQ: "(본사 직원)",
    STORE: "(직영점 직원)",
};

export default function Sidebar() {
    const navigate = useNavigate();
    const goHome = useHome();
    const claims = getClaims();
    
    if (!claims) {
        return null; // 로그인 검사는 MainLayout에서 한다
    }

    // 역할에 따라 보여줄 메뉴 선택
    const menu = claims.role === "STORE" ? STORE_MENU : HQ_MENU;

    let userName = claims.userName;
    if (claims.storeName) {
        userName = userName + " · " + claims.storeName;
    }

    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    const logout = () => {
        axios.post("http://localhost:8881/auth/logout", {}, { withCredentials: true })
            .catch(error => {
                console.log(error);
            }).finally(() => {
                sessionStorage.removeItem("__au__"); // AT 제거
                navigate("/login", { replace: true });
            });
    };

    return (
        <aside className="hq-sidebar p-3 d-flex flex-column justify-content-between">

            <div>
                {/* 로고 */}
                <button
                    type="button"
                    onClick={goHome}
                    className="hq-brand d-flex align-items-center gap-2 mb-4 text-decoration-none border-0 bg-transparent p-0"
                >
                    <span className="brand-text fw-bold fs-5 text-white">
                        프랜차이즈 재고 관리
                    </span>
                </button>

                <nav className="nav flex-column gap-1" aria-label="업무 메뉴">
                    {menu.map(group => (
                        <div className="nav-group" key={group.title}>
                            <span className="nav-link nav-parent">
                                <span aria-hidden="true">{group.icon}</span>
                                <span className="ms-2">{group.title}</span>
                                <span className="ms-auto" aria-hidden="true">⌄</span>
                            </span>

                            <div className="nav-submenu">
                                {group.links.map(link => (
                                    <Link key={link.to} to={link.to}>{link.label}</Link>
                                ))}
                            </div>
                        </div>
                    ))}
                </nav>
            </div>

            {/* 하단 사용자 정보 */}
            <div className="sidebar-footer pt-3 border-top border-secondary">

                <div className="small mb-2 d-flex align-items-center justify-content-between text-light">
                    {/* 이름 + 직급 */}
                    <div className="d-flex flex-column">
                        <span>{userName}</span>
                        <span>{ROLE_LABEL[claims.role]}</span>
                    </div>

                    {/* 날짜 */}
                    <span>{today.getFullYear()}.{month}.{day}</span>
                </div>

                {/* 회원가입 : 본사 관리자 전용 */}
                {claims.role === "HQ_ADMIN" && (
                    <Link to="/join"
                          className="btn btn-outline-info btn-sm w-100 d-flex align-items-center justify-content-center gap-1 mb-2">
                        <span aria-hidden="true">👤</span>
                        <span>계정 생성</span>
                    </Link>
                )}

                {/* 로그아웃 */}
                <button type="button" onClick={logout}
                        className="btn btn-outline-light btn-sm w-100 d-flex align-items-center justify-content-center gap-1">
                    <span aria-hidden="true">🚪</span>
                    <span>로그아웃</span>
                </button>
            </div>

        </aside>
    );
}
