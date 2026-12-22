// 직영점 · 발주 상세 모달: 승인된 품목의 제조일자 · 입고일자 저장 (기존 storeOrderDetail.js)
import { useEffect, useState } from 'react';
import type { StoreOrderInfo, StoreOrderItem } from '../orderApi';
import {
  fmtOrderDateTime,
  getStoreOrderInfo,
  getStoreOrderItems,
  orderErrorMessage,
  priceText,
  saveOrderDates,
  toDateInput,
} from '../orderApi';
import { InfoGrid, Modal } from './OrderProposalParts';
import { OrderStatusBadge } from './OrderParts';

interface Props {
  orderId: number;
  onClose: () => void;
  onSaved: (message: string) => void; // 저장 후 목록 다시 조회
}

// 화면에서 고치는 날짜 (YYYY-MM-DD)
interface ItemRow extends StoreOrderItem {
  manufactureDate: string;
  storeDate: string;
}

function StoreOrderDetailModal({ orderId, onClose, onSaved }: Props) {
  const [info, setInfo] = useState<StoreOrderInfo | null>(null);
  const [rows, setRows] = useState<ItemRow[] | null>(null); // null: 불러오는 중
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let ignore = false;
    Promise.all([getStoreOrderInfo(orderId), getStoreOrderItems(orderId)])
      .then(([order, items]) => {
        if (ignore) return;
        if (!order) throw new Error('해당 발주 정보를 찾을 수 없습니다.');
        setInfo(order);
        setRows(
          items.map((item) => ({
            ...item,
            manufactureDate: toDateInput(item.manufactureAt),
            storeDate: toDateInput(item.storeAt),
          })),
        );
      })
      .catch((e) => !ignore && setLoadError(orderErrorMessage(e, '발주 상세 정보를 불러오지 못했습니다.')));
    return () => {
      ignore = true;
    };
  }, [orderId]);

  // 승인된 품목만 날짜를 입력할 수 있음
  const editable = (row: ItemRow) => row.orderStatus === '승인';
  const hasEditable = rows?.some(editable) ?? false;

  const change = (orderDetailId: number, patch: Partial<ItemRow>) => {
    setError('');
    setRows((prev) => prev && prev.map((row) => (row.orderDetailId === orderDetailId ? { ...row, ...patch } : row)));
  };

  const save = () => {
    if (!rows) return;
    const approved = rows.filter(editable);
    if (approved.length === 0) {
      setError('수정할 수 있는 승인 품목이 없습니다.');
      return;
    }
    // 바뀐 품목만 저장
    const changed = approved.filter(
      (row) => row.manufactureDate !== toDateInput(row.manufactureAt) || row.storeDate !== toDateInput(row.storeAt),
    );
    if (changed.length === 0) {
      setError('변경된 날짜가 없습니다.');
      return;
    }

    setSaving(true);
    Promise.all(changed.map((row) => saveOrderDates(row.orderDetailId, row.manufactureDate, row.storeDate)))
      .then(() => onSaved('제조일자 및 입고일자가 저장되었습니다.'))
      .catch((e) => setError(orderErrorMessage(e, '날짜 저장 중 오류가 발생했습니다.')))
      .finally(() => setSaving(false));
  };

  return (
    <Modal
      title="발주 상세 정보 (직영점)"
      size="xl"
      onClose={onClose}
      footer={
        <>
          {error && <span className="op-error">{error}</span>}
          <span className="op-spacer" />
          <button type="button" className="op-btn op-btn--primary" disabled={!hasEditable || saving} onClick={save}>
            {saving ? '저장 중…' : '날짜 일괄 저장'}
          </button>
          <button type="button" className="op-btn op-btn--outline-secondary" onClick={onClose}>
            닫기
          </button>
        </>
      }
    >
      <section className="op-section">
        <div className="op-section-title">발주 정보</div>
        <InfoGrid
          rows={[
            [
              ['발주일련번호', info?.orderId ?? '-'],
              ['발주일시', fmtOrderDateTime(info?.orderAt)],
              ['총금액', priceText(info?.totalPrice)],
              ['상태', info ? <OrderStatusBadge status={info.orderStatus} /> : '-'],
            ],
            [['처리일시', fmtOrderDateTime(info?.appAt)], ['입고일시', fmtOrderDateTime(info?.storeAt)], null, null],
          ]}
        />
      </section>

      <section className="op-section">
        <div className="op-section-title">
          품목 내역
          <span className="op-hint">승인된 품목만 날짜를 입력할 수 있습니다.</span>
        </div>
        <div className="op-table-wrap">
          <table className="op-table op-table--head-bg">
            <thead>
              <tr>
                <th>순번</th>
                <th>식재료명</th>
                <th>수량</th>
                <th>입고단위</th>
                <th>공급가액(단가)</th>
                <th>주문금액</th>
                <th>처리자</th>
                <th>상태</th>
                <th>제조일자</th>
                <th>입고일자</th>
              </tr>
            </thead>
            <tbody>
              {loadError ? (
                <tr>
                  <td colSpan={10} className="op-empty op-error">
                    {loadError}
                  </td>
                </tr>
              ) : rows === null ? (
                <tr>
                  <td colSpan={10} className="op-empty">
                    품목 정보를 조회하고 있습니다.
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="op-empty">
                    조회된 품목이 없습니다.
                  </td>
                </tr>
              ) : (
                rows.map((row, index) => (
                  <tr key={row.orderDetailId}>
                    <td>{index + 1}</td>
                    <td>{row.ingredientName ?? '-'}</td>
                    <td>{row.orderQuantity ?? '-'}</td>
                    <td>{row.orderUnit ?? '-'}</td>
                    <td>{priceText(row.supplyPrice)}</td>
                    <td className="op-strong">{priceText(row.orderPrice)}</td>
                    <td>{row.userName ?? '-'}</td>
                    <td>
                      <OrderStatusBadge status={row.orderStatus} />
                    </td>
                    <td>
                      <input
                        type="date"
                        className="op-control op-control--date"
                        aria-label={`${row.ingredientName ?? ''} 제조일자`}
                        value={row.manufactureDate}
                        disabled={!editable(row) || saving}
                        onChange={(e) => change(row.orderDetailId, { manufactureDate: e.target.value })}
                      />
                    </td>
                    <td>
                      <input
                        type="date"
                        className="op-control op-control--date"
                        aria-label={`${row.ingredientName ?? ''} 입고일자`}
                        value={row.storeDate}
                        disabled={!editable(row) || saving}
                        onChange={(e) => change(row.orderDetailId, { storeDate: e.target.value })}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </Modal>
  );
}

export default StoreOrderDetailModal;
