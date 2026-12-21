import { BrowserRouter, Routes, Route } from "react-router";
import Login from "./page/Login";
import MainLayout from "./layout/MainLayout";
import HqDisposal from "./page/HqDisposal";
import StoreDisposal from "./page/StoreDisposal";
import HqDisposalStatistics from "./page/HqDisposalStatistics";

export default function ProjectMainApp() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<Login />} />

                <Route element={<MainLayout />}>
                    <Route path="/" element={<div>홈</div>} />
                    <Route path="/hq/disposalList" element={<HqDisposal />} />
                    <Route path="/store/disposalList" element={<StoreDisposal />} />
                    <Route path="/hq/disposalStatistics" element={<HqDisposalStatistics />} />
                    <Route path="/hq/orders" element={<div>발주 목록</div>} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}
