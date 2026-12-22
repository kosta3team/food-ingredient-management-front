// 본사 · 발주 제안 (목록 + 등록 모달 + 상세 조회 모달)
import { useEffect, useMemo, useRef, useState } from 'react';
import './orderProposal.css';
import type { DraftItem, IngredientOption, PageSize, Proposal, ProposalDetail, ProposalStatus, Store } from './orderProposalData.ts';
import {
  STATUSES,
  deadlineOf,
  fmtDate,
  fmtDateTime,
  fmtShortDateTime,
  itemsTotal,
  nextDay,
  PROPOSAL_REASON,
  toPageInfo,
  upcomingOrderDates,
  won,
} from './orderProposalData.ts';
import {
  addProposal,
  cancelProposal,
  errorMessage,
  getHqProposal,
  getHqProposals,
  getIngredients,
  getItem,
  getLastWeekItems,
  getMyStores,
} from './orderProposalApi.ts';
import { InfoGrid, ListFooter, Modal, PageSizeSelect, Pagination, ProposalItemsTable, ResultBadge, StatusBadge } from './components/OrderProposalParts.tsx';

type SearchType = '전체' | '제안번호' | '지점명';
interface Filter {
  searchType: SearchType;
  keyword: string;
  from: string;
  to: string;
  status: '전체' | ProposalStatus;
}
const EMPTY_FILTER: Filter = { searchType: '전체', keyword: '', from: '', to: '', status: '전체' };

function HqOrderProposalPage() {
  const [proposals, setProposals] = useState<Proposal[]>([]); // 담당 직영점의 제안 전체
  const [listMessage, setListMessage] = useState('불러오는 중입니다.'); // 표시할 제안이 없을 때 문구
  const [draft, setDraft] = useState<Filter>(EMPTY_FILTER); // 입력 중인 조건
  const [filter, setFilter] = useState<Filter>(EMPTY_FILTER); // 검색 버튼으로 적용된 조건
  const [page, setPage] = useState(1);
  const [size, setSize] = useState<PageSize>(5);
  const [isRegisterOpen, setRegisterOpen] = useState(false);
  // 응답일시는 상세 응답에 없어서 목록 값을 같이 넣는다
  const [detail, setDetail] = useState<(ProposalDetail & { respondedAt: string | null }) | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  // 목록 조회 (처음, 등록·취소 후)
  const load = () => {
    getHqProposals()
      .then((list) => {
        setProposals(list);
        setListMessage('조건에 맞는 발주 제안이 없습니다.');
      })
      .catch(() => {
        setProposals([]);
        setListMessage('목록을 불러오는 중 오류가 발생했습니다.');
      });
  };

  useEffect(() => {
    load();
  }, []);

  // 상태별 건수 (상단 카드)
  const counts = useMemo(() => {
    const c: Record<ProposalStatus, number> = { 대기: 0, 승인: 0, 만료: 0, 취소: 0 };
    proposals.forEach((p) => (c[p.status] += 1));
    return c;
  }, [proposals]);

  const filtered = useMemo(() => {
    const kw = filter.keyword.trim();
    return proposals
      .filter((p) => {
        if (kw) {
          const byNo = String(p.id) === kw; // 제안번호는 숫자 정확히 일치
          const byStore = p.storeName.includes(kw);
          if (filter.searchType === '제안번호' && !byNo) return false;
          if (filter.searchType === '지점명' && !byStore) return false;
          if (filter.searchType === '전체' && !byNo && !byStore) return false;
        }
        if (filter.from && p.orderDate < filter.from) return false;
        if (filter.to && p.orderDate > filter.to) return false;
        if (filter.status !== '전체' && p.status !== filter.status) return false;
        return true;
      })
      .sort((a, b) => b.id - a.id);
  }, [proposals, filter]);

  const pageInfo = toPageInfo(filtered, page, size);
  const rows = pageInfo.list;

  const search = () => {
    setFilter(draft);
    setPage(1);
  };
  const reset = () => {
    setDraft(EMPTY_FILTER);
    setFilter(EMPTY_FILTER);
    setPage(1);
  };
  // 몇 개씩 보기를 바꾸면 1페이지부터 다시
  const changeSize = (next: PageSize) => {
    setSize(next);
    setPage(1);
  };

  const openDetail = (p: Proposal) => {
    getHqProposal(p.id)
      .then((info) => setDetail({ ...info, respondedAt: p.respondedAt }))
      .catch((error) => alert(errorMessage(error, '발주 제안 상세를 불러오지 못했습니다.')));
  };

  const registered = (storeName: string) => {
    setRegisterOpen(false);
    setPage(1);
    setToast(`${storeName}에 발주 제안을 보냈습니다.`);
    load();
  };

  const cancel = (id: number) => {
    if (!confirm('해당 발주 제안을 취소하시겠습니까?')) return;

    cancelProposal(id)
      .then(() => setToast('발주 제안을 취소했습니다.'))
      .catch((error) => alert(errorMessage(error, '발주 제안 취소에 실패했습니다.')))
      .finally(() => {
        setDetail(null);
        load();
      });
  };

  return (
    <div className="op-page">
      <div className="op-title-row">
        <h4>발주 제안 (본사)</h4>
        <span className="op-role">본사</span>
      </div>

      {toast && <div className="op-toast">{toast}</div>}

      <div className="op-kpis">
        {STATUSES.map((s) => (
          <div className="op-card op-kpi" key={s}>
            <div className="op-kpi-label">{s}</div>
            <div className="op-kpi-value">{counts[s]}건</div>
          </div>
        ))}
      </div>

      <div className="op-card">
        <div className="op-card-title">조회 조건</div>
        <div className="op-fields">
          <label className="op-field">
            <span>검색 구분</span>
            <select
              className="op-control"
              value={draft.searchType}
              onChange={(e) => setDraft({ ...draft, searchType: e.target.value as SearchType })}
            >
              <option>전체</option>
              <option>제안번호</option>
              <option>지점명</option>
            </select>
          </label>
          <label className="op-field">
            <span>검색어</span>
            <input
              className="op-control"
              placeholder="제안번호(숫자) 또는 지점명"
              value={draft.keyword}
              onChange={(e) => setDraft({ ...draft, keyword: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && search()}
            />
          </label>
          <label className="op-field">
            <span>시작일 (발주일자 기준)</span>
            <input type="date" className="op-control" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} />
          </label>
          <label className="op-field">
            <span>종료일</span>
            <input type="date" className="op-control" value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} />
          </label>
          <label className="op-field">
            <span>제안상태</span>
            <select
              className="op-control"
              value={draft.status}
              onChange={(e) => setDraft({ ...draft, status: e.target.value as Filter['status'] })}
            >
              <option>전체</option>
              {STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="op-actions">
          <button type="button" className="op-btn op-btn--primary" onClick={search}>
            검색
          </button>
          <button type="button" className="op-btn op-btn--outline-secondary" onClick={reset}>
            초기화
          </button>
        </div>
      </div>

      <div className="op-card">
        <div className="op-card-title op-list-toolbar">
          <div className="op-list-heading">
            <span>발주 제안 목록</span>
            <span className="op-total-count">
              총 <strong>{pageInfo.total}</strong>건
            </span>
          </div>
          <div className="op-list-tools">
            <PageSizeSelect value={size} onChange={changeSize} />
            <button type="button" className="op-btn op-btn--primary" onClick={() => setRegisterOpen(true)}>
              발주 제안 등록
            </button>
          </div>
        </div>
        <div className="op-table-wrap">
          <table className="op-table">
            <thead>
              <tr>
                <th>순번</th>
                <th>제안번호</th>
                <th>발주일자</th>
                <th>직영점명</th>
                <th>제안요약</th>
                <th>총금액</th>
                <th>상태</th>
                <th>응답기한</th>
                <th>응답일시</th>
                <th>상세</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p, i) => (
                <tr key={p.id}>
                  <td>{pageInfo.startRow + i}</td>
                  <td>{p.id}</td>
                  <td>{fmtDate(p.orderDate)}</td>
                  <td>{p.storeName}</td>
                  <td>{p.summary}</td>
                  <td>{won(p.total)}</td>
                  <td>
                    <StatusBadge status={p.status} />
                  </td>
                  <td>{fmtDateTime(p.deadline)}</td>
                  <td>{fmtShortDateTime(p.respondedAt)}</td>
                  <td>
                    <button type="button" className="op-btn op-btn--outline-primary" onClick={() => openDetail(p)}>
                      상세
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={10} className="op-empty">
                    {listMessage}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={pageInfo.pageNum} pageCount={pageInfo.pages} onChange={setPage} />
        <ListFooter info={pageInfo} />
        <p className="op-note">발주수량은 입고단위(박스·팩 등), 재고 차감은 재고 기준단위(개/g/ml)를 사용합니다.</p>
      </div>

      {isRegisterOpen && <RegisterModal onClose={() => setRegisterOpen(false)} onRegistered={registered} />}

      {detail && (
        <Modal
          title="발주 제안 상세 조회 (본사)"
          size="xl"
          onClose={() => setDetail(null)}
          footer={
            <>
              <span className="op-hint">대기 중인 제안만 취소할 수 있습니다.</span>
              <span className="op-spacer" />
              {detail.status === '대기' && (
                <button type="button" className="op-btn op-btn--outline-danger" onClick={() => cancel(detail.id)}>
                  제안 취소
                </button>
              )}
              <button type="button" className="op-btn op-btn--outline-secondary" onClick={() => setDetail(null)}>
                닫기
              </button>
            </>
          }
        >
          <section className="op-section">
            <div className="op-section-title">제안 정보</div>
            <InfoGrid
              rows={[
                [['직영점명', detail.storeName], null, null, null],
                [
                  ['제안번호', detail.id],
                  ['발주일자', fmtDate(detail.orderDate)],
                  ['입고예정일', fmtDate(detail.storeDate)],
                  ['상태', <StatusBadge status={detail.status} />],
                ],
                [
                  ['제안일시', fmtDateTime(detail.proposedAt)],
                  ['응답기한', fmtDateTime(detail.deadline)],
                  ['담당자', detail.manager],
                  ['총 금액', won(detail.total)],
                ],
                [
                  ['응답일시', detail.respondedAt ? fmtDateTime(detail.respondedAt) : '-'],
                  ['제안 사유', detail.proposalReason],
                  null,
                  null,
                ],
              ]}
            />
          </section>
          <section className="op-section">
            <div className="op-section-title">제안 품목</div>
            <ProposalItemsTable items={detail.items} />
          </section>
        </Modal>
      )}
    </div>
  );
}

// ---------- 발주 제안 등록 (모달) ----------
interface RegisterModalProps {
  onClose: () => void;
  onRegistered: (storeName: string) => void;
}

function RegisterModal({ onClose, onRegistered }: RegisterModalProps) {
  const orderDates = useMemo(() => upcomingOrderDates(), []);
  const [stores, setStores] = useState<Store[]>([]);
  const [ingredients, setIngredients] = useState<IngredientOption[]>([]);
  const [storeId, setStoreId] = useState(0);
  const [orderDate, setOrderDate] = useState(orderDates[0]);
  const [items, setItems] = useState<DraftItem[]>([]);
  const [error, setError] = useState('');
  const [isBusy, setBusy] = useState(false); // 품목 조회 중이거나 등록 중
  const requestNo = useRef(0); // 직영점·발주일을 연달아 바꾸면 마지막 응답만 쓰기 위함

  const usedIds = items.map((i) => i.ingredientId);
  const total = itemsTotal(items);

  // 직영점, 식재료 선택 목록
  useEffect(() => {
    Promise.all([getMyStores(), getIngredients()])
      .then(([storeList, ingredientList]) => {
        setStores(storeList);
        setIngredients(ingredientList);
      })
      .catch((e) => setError(errorMessage(e, '직영점·식재료 목록을 불러오지 못했습니다.')));
  }, []);

  // 직영점이나 발주일을 고르면 지난주 같은 요일 발주로 품목을 채움
  const fillItems = (nextStoreId: number, nextOrderDate: string) => {
    const no = ++requestNo.current;
    setStoreId(nextStoreId);
    setOrderDate(nextOrderDate);
    setItems([]);
    setError('');
    if (!nextStoreId) return setBusy(false);

    setBusy(true);
    getLastWeekItems(nextStoreId, nextOrderDate)
      .then((list) => no === requestNo.current && setItems(list))
      .catch((e) => no === requestNo.current && setError(errorMessage(e, '지난주 발주를 불러오지 못했습니다.')))
      .finally(() => no === requestNo.current && setBusy(false));
  };

  // 식재료 하나의 현재 수량·지난주 결과·단가를 조회해서 넣음
  const loadItem = (ingredientId: number, apply: (list: DraftItem[], item: DraftItem) => DraftItem[]) => {
    const no = ++requestNo.current;
    setError('');
    setBusy(true);
    getItem(storeId, orderDate, ingredientId)
      .then((item) => no === requestNo.current && setItems((list) => apply(list, item)))
      .catch((e) => no === requestNo.current && setError(errorMessage(e, '품목 정보를 불러오지 못했습니다.')))
      .finally(() => no === requestNo.current && setBusy(false));
  };
  const changeIngredient = (index: number, ingredientId: number) => {
    loadItem(ingredientId, (list, item) => list.map((it, i) => (i === index ? item : it)));
  };
  const changeQty = (index: number, qty: number) => {
    setItems((list) => list.map((it, i) => (i === index ? { ...it, qty: Math.max(0, qty) } : it)));
  };
  const addItem = () => {
    const next = ingredients.find((ing) => !usedIds.includes(ing.id));
    if (next && storeId) loadItem(next.id, (list, item) => [...list, item]);
  };
  const removeItem = (index: number) => setItems((list) => list.filter((_, i) => i !== index));

  // 같은 발주일의 대기 제안 중복 여부는 서버가 검사
  const submit = () => {
    const store = stores.find((s) => s.id === storeId);
    if (!store) return setError('직영점을 선택하세요.');
    if (items.length === 0) return setError('제안 품목을 하나 이상 넣으세요.');
    if (items.some((i) => !Number.isInteger(i.qty) || i.qty < 1)) return setError('제안 수량은 1 이상의 정수여야 합니다.');

    setError('');
    setBusy(true);
    addProposal(storeId, orderDate, PROPOSAL_REASON, items) // 제안 사유는 입력받지 않고 고정값
      .then(() => onRegistered(store.name))
      .catch((e) => {
        setError(errorMessage(e, '발주 제안 등록에 실패했습니다.'));
        setBusy(false);
      });
  };

  return (
    <Modal
      title="발주 제안 등록 (본사)"
      size="xl"
      onClose={onClose}
      footer={
        <>
          {error && <span className="op-error">{error}</span>}
          <span className="op-spacer" />
          <button type="button" className="op-btn op-btn--outline-secondary" onClick={onClose}>
            닫기
          </button>
        </>
      }
    >
      <section className="op-section">
        <div className="op-section-title">제안 정보</div>
        <div className="op-fields">
          <label className="op-field">
            <span>직영점</span>
            <select className="op-control" value={storeId} onChange={(e) => fillItems(Number(e.target.value), orderDate)}>
              <option value={0}>직영점 선택</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="op-field">
            <span>발주일 (월·수·금)</span>
            <select className="op-control" value={orderDate} onChange={(e) => fillItems(storeId, e.target.value)}>
              {orderDates.map((d) => (
                <option key={d} value={d}>
                  {fmtDate(d)}
                </option>
              ))}
            </select>
          </label>
          <label className="op-field">
            <span>입고예정일자</span>
            <input className="op-control" value={fmtDate(nextDay(orderDate))} readOnly />
          </label>
          <label className="op-field">
            <span>응답기한</span>
            <input className="op-control" value={fmtDateTime(deadlineOf(orderDate))} readOnly />
          </label>
        </div>
      </section>

      <section className="op-section">
        <div className="op-section-title">
          <span>제안 품목</span>
          <span className="op-hint">제안 수량 = 지난주 발주량 − 통폐기 + 품절</span>
        </div>
        <div className="op-table-wrap">
          <table className="op-table op-table--head-bg">
            <thead>
              <tr>
                <th>품목 선택</th>
                <th>현재 수량</th>
                <th>지난주 발주량</th>
                <th>지난주 결과</th>
                <th>제안 수량</th>
                <th>공급가액(단가)</th>
                <th>제안금액</th>
                <th>삭제</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, i) => (
                <tr key={`${it.ingredientId}-${i}`}>
                  <td>
                    <select
                      className="op-control"
                      value={it.ingredientId}
                      disabled={isBusy}
                      onChange={(e) => changeIngredient(i, Number(e.target.value))}
                    >
                      {ingredients.map((ing) => (
                        <option key={ing.id} value={ing.id} disabled={ing.id !== it.ingredientId && usedIds.includes(ing.id)}>
                          {ing.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>{it.stock}</td>
                  <td>{it.result.kind === '신규' ? '-' : `${it.lastWeekQty}${it.unit}`}</td>
                  <td>
                    <ResultBadge result={it.result} unit={it.unit} />
                  </td>
                  <td>
                    <div className="op-qty">
                      <input
                        type="number"
                        min={0}
                        className="op-control"
                        value={it.qty}
                        onChange={(e) => changeQty(i, Number(e.target.value))}
                      />
                      <span>{it.unit}</span>
                    </div>
                  </td>
                  <td>{won(it.price)}</td>
                  <td className="op-strong">{won(it.qty * it.price)}</td>
                  <td>
                    <button type="button" className="op-btn op-btn--outline-danger" disabled={isBusy} onClick={() => removeItem(i)}>
                      삭제
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={8} className="op-empty">
                    {!storeId
                      ? '직영점을 선택하면 지난주 같은 요일 발주 품목을 불러옵니다.'
                      : isBusy
                        ? '불러오는 중입니다.'
                        : '지난주 같은 요일 발주가 없습니다. 품목을 직접 추가하세요.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <button
          type="button"
          className="op-btn op-btn--outline-primary op-add"
          onClick={addItem}
          disabled={!storeId || isBusy || usedIds.length >= ingredients.length}
        >
          + 품목 추가
        </button>
      </section>

      <div className="op-summary">
        <span>
          제안 품목: <b>{items.length}개</b>
        </span>
        <span>
          총 금액: <b className="op-total">{won(total)}</b>
        </span>
        <button type="button" className="op-btn op-btn--primary" disabled={isBusy} onClick={submit}>
          발주 제안 요청
        </button>
      </div>
    </Modal>
  );
}

export default HqOrderProposalPage;
