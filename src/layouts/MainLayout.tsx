import { Navigate, Outlet } from "react-router";
import Sidebar from "./Sidebar"; 

export default function MainLayout() {
    // AT가 없으면 로그인 화면으로 -> 공용으로 빠져야할거같은데
    if (!sessionStorage.getItem("__au__")) { 
        return <Navigate to="/login" replace />;
    }

    return (
        <div className="hq-layout d-flex">
            <Sidebar />
            <main className="hq-main">
                <Outlet />
            </main>
        </div>
    );
}
