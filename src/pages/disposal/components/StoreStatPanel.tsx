// 특정 직영점 통계: 직영점 선택 + 표 (기존 index.js의 getStoreIngredientCosts 등 4개)
import { useEffect, useState, type ReactNode } from "react";
import api from "../../../utils/api";
import type { StoreOption } from "../types";
import StatTable from "./StatTable";

interface StoreStatPanelProps<T> {
    path: string;                    // 조회 api 경로, 뒤에 storeId가 붙는다
    stores?: StoreOption[] | null;   // 대시보드 조회 전이면 undefined
    initialStoreId?: number | null;  // 처음 선택된 직영점
    failed?: boolean;                // 대시보드 조회 실패
    columns: string[];
    renderRow: (row: T, index: number) => ReactNode;
}

export default function StoreStatPanel<T>(storeStatPanelProps: StoreStatPanelProps<T>) {
    const { path, stores, initialStoreId, failed, columns, renderRow } = storeStatPanelProps;

    const [storeId, setStoreId] = useState(initialStoreId ?? null);
    const [rows, setRows] = useState<T[]>();
    const [loadFailed, setLoadFailed] = useState(false);

    // 직영점이 바뀌면 다시 조회
    useEffect(() => {
        if (!stores || !storeId) return;

        let ignore = false; // 직영점을 빠르게 바꿨을 때 늦게 온 이전 응답 무시

        api.get<T[]>(path + storeId)
            .then(response => {
                if (ignore) return;
                setRows(response.data);
                setLoadFailed(false);
            })
            .catch(error => {
                if (ignore) return;
                console.error(error);
                setLoadFailed(true);
            });

        return () => {
            ignore = true;
        };
    }, [path, stores, storeId]);

    function changeStore(value: string) {
        setStoreId(value ? Number(value) : null);
    }

    return (
        <>
            <div className="controls p-2">
                <select className="form-select form-select-sm" value={storeId ?? ""} onChange={e => changeStore(e.target.value)}>
                    {stores && stores.length > 0
                        ? stores.map(store => <option key={store.storeId} value={store.storeId}>{store.storeName}</option>)
                        : <option value="">등록된 직영점이 없습니다.</option>}
                </select>
            </div>

            <StatTable
                columns={columns}
                rows={stores && !storeId ? [] : rows} // 대시보드는 조회됐는데 선택된 직영점이 없으면 빈 표
                failed={failed || loadFailed}
                renderRow={renderRow}
            />
        </>
    );
}
