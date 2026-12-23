// 본사 · 발주 상세 모달: 품목별 승인 / 거절 처리 (기존 hqOrderDetail.js)
import { useEffect, useState } from 'react';
import type { HqOrderInfo, HqOrderItem } from '../orderApi';
import { fmtOrderDateTime, getHqOrder, orderErrorMessage, priceText, saveHqOrderStatus } from '../orderApi';
import { InfoGrid, Modal } from './OrderProposalParts';
import { OrderStatusBadge } from './OrderParts';

interface Props {
  orderId: number;
  onClose: () => void;
  onSaved: (message: string) => void; // 저장 후 목록 · 건수 다시 조회
}

// 화면에서 고르는 값 (decision: 변경 상태, reason: 거절 사유)
interface ItemRow extends HqOrderItem {
  decision: string;
  reason: string;
}

const DECISIONS = ['대기', '승인', '거절'];

function HqOrderDetailModal({ orderId, onClose, onSaved }: Props) {
  const [info, setInfo] = useState<HqOrderInfo | null>(null);
  const [rows, setRows] = useState<ItemRow[] | null>(null); // null: 불러오는 중
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let ignore = false;
    getHqOrder(orderId)
      .then((data) => {
        if (ignore) return;
        if (!data.info) throw new Error('발주 기본 정보가 존재하지 않습니다.');
        setInfo(data.info);
        setRows(
          (data.items ?? []).map((item) => ({
            ...item,
            decision: item.orderStatus ?? '대기',
            reason: item.rejectReason ?? '',
          })),
        );
      })
      .catch((e) => !ignore && setLoadError(orderErrorMessage(e, '발주 상세 정보를 불러오지 못했습니다.')));
    return () => {
      ignore = true;
    };
  }, [orderId]);

  // 대기 상태인 품목만 처리할 수 있음
  const editable = (row: ItemRow) => row.orderStatus === '대기';
  const hasEditable = rows?.some(editable) ?? false;

  const change = (orderDetailId: number, patch: Partial<ItemRow>) => {
    setError('');
    setRows((prev) => prev && prev.map((row) => (row.orderDetailId === orderDetailId ? { ...row, ...patch } : row)));
  };

  const changeDecision = (row: ItemRow, decision: string) =>
    // 거절이 아니면 사유를 비움
    change(row.orderDetailId, decision === '거절' ? { decision } : { decision, reason: '' });

  const save = () => {
    if (!rows) return;
    // 대기 → 승인 / 거절로 바꾼 품목만 저장
    const changed = rows.filter((row) => editable(row) && row.decision !== '대기');
    if (changed.length === 0) {
      setError('변경된 처리 결과가 없습니다.');
      return;
    }
    const noReason = changed.find((row) => row.decision === '거절' && !row.reason.trim());
    if (noReason) {
      setError('거절 처리된 품목은 거절 사유를 입력해야 합니다.');
      document.getElementById(`reject-reason-${noReason.orderDetailId}`)?.focus();
      return;
    }

    setSaving(true);
    saveHqOrderStatus(
      orderId,
      changed.map((row) => ({
        orderDetailId: row.orderDetailId,
        orderStatus: row.decision as '승인' | '거절',
        rejectReason: row.decision === '거절' ? row.reason.trim() : null,
      })),
    )
      .then((res) => onSaved(res?.message || '발주 처리 결과가 저장되었습니다.'))
      .catch((e) => setError(orderErrorMessage(e, '발주 처리에 실패했습니다.')))
      .finally(() => setSaving(false));
  };

  return (
    <Modal
      title="발주 상세 조회 (본사)"
      size="xl"
      onClose={onClose}
      footer={
        <>
          {error && <span className="op-error">{error}</span>}
          <span className="op-spacer" />
          <button type="button" className="op-btn op-btn--primary" disabled={!hasEditable || saving} onClick={save}>
            {saving ? '저장 중…' : '처리 결과 저장'}
          </button>
          <button type="button" className="op-btn op-btn--outline-secondary" onClick={onClose}>
            닫기
          </button>
        </>
      }
    >
      <section className="op-section">
        <div className="op-section-title">발주 기본 정보</div>
        <InfoGrid
          rows={[
            [
              ['발주일련번호', info?.orderId ?? '-'],
              ['발주일시', fmtOrderDateTime(info?.orderAt)],
              ['직영점명', info?.storeName ?? '-'],
              ['상태', info ? <OrderStatusBadge status={info.orderStatus} /> : '-'],
            ],
            [
              ['처리일시', fmtOrderDateTime(info?.appAt)],
              ['입고일시', fmtOrderDateTime(info?.storeAt)],
              ['총 발주금액', priceText(info?.totalPrice)],
              ['승인 담당자', info?.userName ?? '-'],
            ],
          ]}
        />
      </section>

      <section className="op-section">
        <div className="op-section-title">
          발주 상세 품목
          <span className="op-hint">대기 상태인 품목만 처리할 수 있습니다.</span>
        </div>
        <div className="op-table-wrap">
          <table className="op-table op-table--head-bg">
            <thead>
              <tr>
                <th>순번</th>
                <th>식재료</th>
                <th>요청수량</th>
                <th>입고단위</th>
                <th>단가</th>
                <th>요청금액</th>
                <th>변경 상태</th>
                <th>거절·조정 사유</th>
              </tr>
            </thead>
            <tbody>
              {loadError ? (
                <tr>
                  <td colSpan={8} className="op-empty op-error">
                    {loadError}
                  </td>
                </tr>
              ) : rows === null ? (
                <tr>
                  <td colSpan={8} className="op-empty">
                    발주 상세 정보를 불러오는 중입니다.
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="op-empty">
                    등록된 발주 품목이 없습니다.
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
                    <td>
                      <select
                        className="op-control op-control--status"
                        aria-label={`${row.ingredientName ?? ''} 변경 상태`}
                        value={row.decision}
                        disabled={!editable(row) || saving}
                        onChange={(e) => changeDecision(row, e.target.value)}
                      >
                        {/* 이미 처리된 품목은 기존 상태(부분·완료 등)도 그대로 보여줌 */}
                        {(DECISIONS.includes(row.decision) ? DECISIONS : [row.decision, ...DECISIONS]).map((d) => (
                          <option key={d}>{d}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        id={`reject-reason-${row.orderDetailId}`}
                        className="op-control"
                        aria-label={`${row.ingredientName ?? ''} 거절·조정 사유`}
                        maxLength={200}
                        placeholder={row.decision === '거절' && editable(row) ? '거절 사유 필수 입력' : '사유'}
                        value={row.reason}
                        disabled={!editable(row) || row.decision !== '거절' || saving}
                        onChange={(e) => change(row.orderDetailId, { reason: e.target.value })}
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

export default HqOrderDetailModal;
