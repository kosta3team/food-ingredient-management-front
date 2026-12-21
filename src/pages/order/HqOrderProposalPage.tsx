// 본사 · 발주 제안 (목록 + 등록 모달 + 상세 조회 모달)
import { useEffect, useMemo, useState } from 'react';
import './orderProposal.css';
import type { PageSize, Proposal, ProposalItem, ProposalStatus } from './orderProposalData.ts';
import {
  INGREDIENTS,
  INITIAL_PROPOSALS,
  STATUSES,
  STORES,
  deadlineOf,
  fmtDate,
  fmtDateTime,
  fmtShortDateTime,
  itemsSummary,
  itemsTotal,
  lastWeekItems,
  makeItem,
  nextDay,
  nowText,
  PROPOSAL_REASON,
  toPageInfo,
  upcomingOrderDates,
  won,
} from './orderProposalData.ts';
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
  const [proposals, setProposals] = useState<Proposal[]>(INITIAL_PROPOSALS);
  const [draft, setDraft] = useState<Filter>(EMPTY_FILTER); // 입력 중인 조건
  const [filter, setFilter] = useState<Filter>(EMPTY_FILTER); // 검색 버튼으로 적용된 조건
  const [page, setPage] = useState(1); // 백엔드 @RequestParam page
  const [size, setSize] = useState<PageSize>(5); // 백엔드 @RequestParam size (기본 5)
  const [isRegisterOpen, setRegisterOpen] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  // 상태별 건수 (상단 카드)
  const counts = useMemo(() => {
    const c: Record<ProposalStatus, number> = { 대기: 0, 승인: 0, 만료: 0, 거절: 0 };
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

  // 서버 연동 시: axios.get('/api/v1/hq/orderProposals', { params: { ...filter, page, size } }) 응답을 그대로 사용
  const pageInfo = toPageInfo(filtered, page, size);
  const rows = pageInfo.list;
  const detail = proposals.find((p) => p.id === detailId) ?? null;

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

  const register = (p: Omit<Proposal, 'id'>) => {
    setProposals((list) => {
      const id = Math.max(0, ...list.map((x) => x.id)) + 1;
      return [{ ...p, id }, ...list];
    });
    setRegisterOpen(false);
    setPage(1);
    setToast(`${p.storeName}에 발주 제안을 보냈습니다.`);
  };

  const cancel = (id: number) => {
    setProposals((list) => list.map((p) => (p.id === id && p.status === '대기' ? { ...p, status: '거절' } : p)));
    setDetailId(null);
    setToast('발주 제안을 거절했습니다.');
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
                  <td>{itemsSummary(p.items)}</td>
                  <td>{won(itemsTotal(p.items))}</td>
                  <td>
                    <StatusBadge status={p.status} />
                  </td>
                  <td>{fmtDateTime(deadlineOf(p.orderDate))}</td>
                  <td>{fmtShortDateTime(p.respondedAt)}</td>
                  <td>
                    <button type="button" className="op-btn op-btn--outline-primary" onClick={() => setDetailId(p.id)}>
                      상세
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={10} className="op-empty">
                    조건에 맞는 발주 제안이 없습니다.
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

      {isRegisterOpen && <RegisterModal proposals={proposals} onClose={() => setRegisterOpen(false)} onSubmit={register} />}

      {detail && (
        <Modal
          title="발주 제안 상세 조회 (본사)"
          size="xl"
          onClose={() => setDetailId(null)}
          footer={
            <>
              <span className="op-hint">대기 중인 제안만 취소할 수 있습니다.</span>
              <span className="op-spacer" />
              {detail.status === '대기' && (
                <button type="button" className="op-btn op-btn--outline-danger" onClick={() => cancel(detail.id)}>
                  제안 취소
                </button>
              )}
              <button type="button" className="op-btn op-btn--outline-secondary" onClick={() => setDetailId(null)}>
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
                  ['입고예정일', fmtDate(nextDay(detail.orderDate))],
                  ['상태', <StatusBadge status={detail.status} />],
                ],
                [
                  ['제안일시', fmtDateTime(detail.proposedAt)],
                  ['응답기한', fmtDateTime(deadlineOf(detail.orderDate))],
                  ['담당자', detail.manager],
                  ['총 금액', won(itemsTotal(detail.items))],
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
  proposals: Proposal[];
  onClose: () => void;
  onSubmit: (p: Omit<Proposal, 'id'>) => void;
}

function RegisterModal({ proposals, onClose, onSubmit }: RegisterModalProps) {
  const orderDates = useMemo(() => upcomingOrderDates(), []);
  const [storeId, setStoreId] = useState(0);
  const [orderDate, setOrderDate] = useState(orderDates[0]);
  const [items, setItems] = useState<ProposalItem[]>([]);
  const [error, setError] = useState('');

  const usedIds = items.map((i) => i.ingredientId);
  const total = itemsTotal(items);

  // 직영점을 고르면 지난주 같은 요일 발주로 품목을 채움
  const changeStore = (id: number) => {
    setStoreId(id);
    setItems(id ? lastWeekItems(id) : []);
    setError('');
  };
  const changeIngredient = (index: number, ingredientId: number) => {
    setItems((list) => list.map((it, i) => (i === index ? makeItem(storeId, ingredientId) : it)));
  };
  const changeQty = (index: number, qty: number) => {
    setItems((list) => list.map((it, i) => (i === index ? { ...it, qty: Math.max(0, qty) } : it)));
  };
  const addItem = () => {
    const next = INGREDIENTS.find((ing) => !usedIds.includes(ing.id));
    if (next && storeId) setItems((list) => [...list, makeItem(storeId, next.id)]);
  };
  const removeItem = (index: number) => setItems((list) => list.filter((_, i) => i !== index));

  const submit = () => {
    const store = STORES.find((s) => s.id === storeId);
    if (!store) return setError('직영점을 선택하세요.');
    if (items.length === 0) return setError('제안 품목을 하나 이상 넣으세요.');
    if (items.some((i) => i.qty < 1)) return setError('제안 수량은 1 이상이어야 합니다.');
    const dup = proposals.some((p) => p.storeId === storeId && p.orderDate === orderDate && p.status === '대기');
    if (dup) return setError(`${store.name}에 ${fmtDate(orderDate)} 대기 중인 제안이 이미 있습니다.`);
    onSubmit({
      proposalReason: PROPOSAL_REASON, // 제안 사유는 입력받지 않고 고정값
      storeId,
      storeName: store.name,
      orderDate,
      proposedAt: nowText(),
      manager: '김본사',
      status: '대기',
      respondedAt: null,
      items,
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
            <select className="op-control" value={storeId} onChange={(e) => changeStore(Number(e.target.value))}>
              <option value={0}>직영점 선택</option>
              {STORES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="op-field">
            <span>발주일 (월·수·금)</span>
            <select className="op-control" value={orderDate} onChange={(e) => setOrderDate(e.target.value)}>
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
                    <select className="op-control" value={it.ingredientId} onChange={(e) => changeIngredient(i, Number(e.target.value))}>
                      {INGREDIENTS.map((ing) => (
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
                    <button type="button" className="op-btn op-btn--outline-danger" onClick={() => removeItem(i)}>
                      삭제
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={8} className="op-empty">
                    직영점을 선택하면 지난주 같은 요일 발주 품목을 불러옵니다.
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
          disabled={!storeId || usedIds.length >= INGREDIENTS.length}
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
        <button type="button" className="op-btn op-btn--primary" onClick={submit}>
          발주 제안 요청
        </button>
      </div>
    </Modal>
  );
}

export default HqOrderProposalPage;
