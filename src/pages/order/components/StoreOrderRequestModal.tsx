// 직영점 · 발주 요청 모달: 식재료 · 수량을 골라 발주 등록 (기존 storeOrderRequest.js)
import { useEffect, useRef, useState } from 'react';
import type { OrderIngredient } from '../orderApi';
import { addStoreOrder, availableQuantity, getOrderIngredients, orderErrorMessage } from '../orderApi';
import { won } from '../orderProposalData';
import { getClaims } from '../../../utils/auth';
import { Modal } from './OrderProposalParts';

interface Props {
  onClose: () => void;
  onDone: (orderId: number) => void; // 등록 후 목록 다시 조회
}

// 입력 중인 한 줄 (값은 입력칸 그대로 문자열)
interface DraftRow {
  key: number;
  ingredientId: string;
  qty: string;
}

// 화면 표시용 지점명 (토큰이 없거나 형식이 달라도 화면은 그대로)
const myStoreName = () => {
  try {
    return getClaims()?.storeName ?? '';
  } catch {
    return '';
  }
};

function StoreOrderRequestModal({ onClose, onDone }: Props) {
  const [ingredients, setIngredients] = useState<OrderIngredient[] | null>(null); // null: 불러오는 중
  const [loadError, setLoadError] = useState('');
  const [rows, setRows] = useState<DraftRow[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const nextKey = useRef(1);
  const storeName = myStoreName();

  const newRow = (): DraftRow => ({ key: nextKey.current++, ingredientId: '', qty: '1' });

  // 식재료 목록을 받고 첫 줄을 만듦
  useEffect(() => {
    let ignore = false;
    getOrderIngredients()
      .then((list) => {
        if (ignore) return;
        setIngredients(list);
        if (list.length > 0) setRows([{ key: nextKey.current++, ingredientId: '', qty: '1' }]);
      })
      .catch((e) => {
        if (ignore) return;
        setIngredients([]);
        setLoadError(orderErrorMessage(e, '식재료 목록을 불러오지 못했습니다.'));
      });
    return () => {
      ignore = true;
    };
  }, []);

  const findIngredient = (row: DraftRow) => ingredients?.find((i) => String(i.ingredientId) === row.ingredientId);

  // 주문 수량은 1 이상 정수, 현재 수량 이하
  const isValid = (row: DraftRow) => {
    const ingredient = findIngredient(row);
    if (!ingredient) return false;
    const qty = Number(row.qty);
    return Number.isInteger(qty) && qty > 0 && qty <= availableQuantity(ingredient);
  };
  const rowTotal = (row: DraftRow) => Number(findIngredient(row)?.supplyPrice ?? 0) * Number(row.qty);

  const selectedCount = rows.filter((row) => row.ingredientId).length;
  const total = rows.filter(isValid).reduce((sum, row) => sum + rowTotal(row), 0);

  const change = (key: number, patch: Partial<DraftRow>) => {
    setError('');
    setRows((prev) => prev.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  };
  const remove = (key: number) => {
    setError('');
    setRows((prev) => prev.filter((row) => row.key !== key));
  };
  const add = () => {
    if (!ingredients || ingredients.length === 0) {
      setError('식재료 목록을 먼저 불러와야 합니다.');
      return;
    }
    setError('');
    setRows((prev) => [...prev, newRow()]);
  };

  const submit = () => {
    if (rows.length === 0) {
      setError('발주 품목을 추가해주세요.');
      return;
    }
    if (!rows.every(isValid)) {
      setError('식재료와 주문 수량을 확인해주세요.');
      return;
    }
    const ids = rows.map((row) => row.ingredientId);
    if (new Set(ids).size !== ids.length) {
      setError('동일한 식재료를 중복 선택할 수 없습니다.');
      return;
    }

    setSaving(true);
    addStoreOrder(
      rows.map((row) => {
        const supplyPrice = Number(findIngredient(row)?.supplyPrice ?? 0);
        const orderQuantity = Number(row.qty);
        return { ingredientId: Number(row.ingredientId), orderQuantity, supplyPrice, orderPrice: supplyPrice * orderQuantity };
      }),
    )
      .then((res) => onDone(res.orderId))
      .catch((e) => setError(orderErrorMessage(e, '발주 등록 중 오류가 발생했습니다.')))
      .finally(() => setSaving(false));
  };

  return (
    <Modal
      title="발주 요청 (직영점)"
      size="xl"
      onClose={onClose}
      footer={
        <>
          <span className="op-spacer" />
          <button type="button" className="op-btn op-btn--outline-secondary" onClick={onClose}>
            닫기
          </button>
        </>
      }
    >
      <section className="op-section">
        <div className="op-section-title">
          발주 품목 작성
          {storeName && <span className="op-hint">지점: {storeName}</span>}
        </div>
        <div className="op-table-wrap">
          <table className="op-table op-table--head-bg">
            <thead>
              <tr>
                <th>순번</th>
                <th>품목 선택</th>
                <th>현재 수량</th>
                <th>주문 수량</th>
                <th>공급가액(단가)</th>
                <th>주문금액</th>
                <th>삭제</th>
              </tr>
            </thead>
            <tbody>
              {loadError ? (
                <tr>
                  <td colSpan={7} className="op-empty op-error">
                    {loadError}
                  </td>
                </tr>
              ) : ingredients === null ? (
                <tr>
                  <td colSpan={7} className="op-empty">
                    식재료 목록을 불러오는 중입니다.
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="op-empty">
                    {ingredients.length === 0 ? '발주할 수 있는 식재료가 없습니다.' : '품목을 추가해 주세요.'}
                  </td>
                </tr>
              ) : (
                rows.map((row, index) => {
                  const ingredient = findIngredient(row);
                  return (
                    <tr key={row.key}>
                      <td>{index + 1}</td>
                      <td>
                        <select
                          className="op-control op-control--ingredient"
                          aria-label={`${index + 1}번 품목 선택`}
                          value={row.ingredientId}
                          disabled={saving}
                          onChange={(e) => change(row.key, { ingredientId: e.target.value })}
                        >
                          <option value="">-- 품목 선택 --</option>
                          {ingredients.map((i) => (
                            <option key={i.ingredientId} value={i.ingredientId}>
                              {i.ingredientName}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>{ingredient ? availableQuantity(ingredient).toLocaleString('ko-KR') : '-'}</td>
                      <td>
                        <div className="op-qty">
                          <input
                            type="number"
                            className="op-control"
                            aria-label={`${index + 1}번 주문 수량`}
                            min={1}
                            step={1}
                            value={row.qty}
                            disabled={saving}
                            onChange={(e) => change(row.key, { qty: e.target.value })}
                          />
                        </div>
                      </td>
                      <td>{ingredient ? won(Number(ingredient.supplyPrice ?? 0)) : '0원'}</td>
                      <td className="op-strong">
                        {!ingredient ? '0원' : isValid(row) ? won(rowTotal(row)) : <span className="op-error">수량 확인</span>}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="op-btn op-btn--outline-danger"
                          disabled={saving}
                          onClick={() => remove(row.key)}
                        >
                          삭제
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <button type="button" className="op-btn op-btn--outline-primary op-add" disabled={saving} onClick={add}>
          + 품목 추가
        </button>

        <div className="op-summary">
          {error && <span className="op-error">{error}</span>}
          <span className="op-spacer" />
          <span>
            선택된 품목: <strong>{selectedCount}</strong>개
          </span>
          <span>
            총 발주금액: <strong className="op-total">{won(total)}</strong>
          </span>
          <button type="button" className="op-btn op-btn--primary" disabled={saving} onClick={submit}>
            {saving ? '요청 중…' : '발주 요청 완료'}
          </button>
        </div>
      </section>
    </Modal>
  );
}

export default StoreOrderRequestModal;
