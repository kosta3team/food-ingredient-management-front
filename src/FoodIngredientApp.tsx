import { BrowserRouter, Routes, Route } from "react-router";
import Login from "./pages/user/Login";
import MainLayout from "./layouts/MainLayout";
import HqDisposal from "./pages/disposal/HqDisposal";
import StoreDisposal from "./pages/disposal/StoreDisposal";
import HqDisposalStatistics from "./pages/disposal/HqDisposalStatistics";
import HqOrderProposalPage from "./pages/order/HqOrderProposalPage";
import StoreOrderProposalPage from "./pages/order/StoreOrderProposalPage";
import HqOrderList from "./pages/order/HqOrderList";
import StoreOrderList from "./pages/order/StoreOrderList";
import IngredientList from "./pages/ingredient/IngredientList";
import GuestOnly from "./layouts/GuestOnly";
import StoreInventoryList from "./pages/inventory/StoreInventoryList";
import HqInventoryList from "./pages/inventory/HqInventoryList";
import StoreSaleList from "./pages/sale/StoreSaleList";
import HqSaleList from "./pages/sale/HqSaleList";

export default function FoodingredientApp() {
    return (
        <BrowserRouter>
            <Routes>
                <Route element={<GuestOnly />}>
                    <Route path="/" element={<Login />}></Route>
                    <Route path="/login" element={<Login />}></Route>
                </Route>
                <Route element={<MainLayout />}>
                    {/* 본사 폐기 관리 */}
                    <Route path="/hq/disposals" element={<HqDisposal />} />
                    <Route path="/hq/disposalstatistics" element={<HqDisposalStatistics />} />
                    
                    {/* 본사 재고 관리 */}
                    <Route path="/hq/inventorys" element={<HqInventoryList />} />
                    {/* 본사 식재료 관리 */}
                    <Route path="/hq/ingredients" element={<IngredientList />} />
                    {/* 본사 판매 관리 */}
                    <Route path="/hq/sales" element={<HqSaleList />} />

                    {/* 본사 발주 관리 */}
                    <Route path="/hq/orders" element={<HqOrderList />} />
                    <Route path="/hq/proposals" element={<HqOrderProposalPage />} />

                    {/* 직영점 폐기 관리 */}
                    <Route path="/store/disposals" element={<StoreDisposal />} />
                    {/* 직영점 재고 관리 */}
                    <Route path="/store/inventorys" element={<StoreInventoryList />} />
                    {/* 직영점 판매 관리 */}
                    <Route path="/store/sales" element={<StoreSaleList />} />

                    {/* 직영점 발주 관리 */}
                    <Route path="/store/orders" element={<StoreOrderList />} />
                    <Route path="/store/proposals" element={<StoreOrderProposalPage />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}
