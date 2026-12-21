// 직영점 · 발주 제안 확인 (태블릿 가로 1180 기준) — 목록 + 상세(승인) 모달
import { useEffect, useMemo, useState } from 'react';
import './orderProposal.css';
import type { PageSize, Proposal, ProposalStatus } from './orderProposalData';
import {
  INITIAL_PROPOSALS,
  STATUSES,
  deadlineOf,
  fmtDate,
  fmtDateTime,
  fmtShortDateTime,
  itemsSummary,
  itemsTotal,
  nextDay,
  nowText,
  toPageInfo,
  won,
} from './orderProposalData';
import { InfoGrid, ListFooter, Modal, PageSizeSelect, Pagination, ProposalItemsTable, StatusBadge } from './components/OrderProposalParts';

const MY_STORE_ID = 1; // 로그인한 직영점 (수원직영점)

interface Filter {
  from: string;
  to: string;
  status: '전체' | ProposalStatus;
  proposalId: string; // 제안번호 입력값 (숫자)
}
const EMPTY_FILTER: Filter = { from: '', to: '', status: '전체', proposalId: '' };

function StoreOrderProposalPage() {
  const [proposals, setProposals] = useState<Proposal[]>(() => INITIAL_PROPOSALS.filter((p) => p.storeId === MY_STORE_ID));
  const [draft, setDraft] = useState<Filter>(EMPTY_FILTER);
  const [filter, setFilter] = useState<Filter>(EMPTY_FILTER);
  const [page, setPage] = useState(1); // 백엔드 @RequestParam page
  const [size, setSize] = useState<PageSize>(5); // 백엔드 @RequestParam size (기본 5)
  const [detailId, setDetailId] = useState<number | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const pendingCount = proposals.filter((p) => p.status === '대기').length;

  const filtered = useMemo(
    () =>
      proposals
        .filter((p) => {
          if (filter.from && p.orderDate < filter.from) return false;
          if (filter.to && p.orderDate > filter.to) return false;
          if (filter.status !== '전체' && p.status !== filter.status) return false;
          if (filter.proposalId.trim() && String(p.id) !== filter.proposalId.trim()) return false; // 정확히 일치
          return true;
        })
        .sort((a, b) => b.id - a.id),
    [proposals, filter],
  );
  // 서버 연동 시: axios.get('/api/v1/store/orderProposals', { params: { ...filter, page, size } }) 응답을 그대로 사용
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

  // 승인: 제안 수량 그대로 발주 요청 등록 (응답기한 검사·발주 등록은 서버에서 한 트랜잭션으로)
  const approve = (id: number) => {
    setProposals((list) => list.map((p) => (p.id === id && p.status === '대기' ? { ...p, status: '승인', respondedAt: nowText() } : p)));
    setDetailId(null);
    setToast('승인했습니다. 발주 요청이 등록되었습니다.');
  };

  return (
    <div className="op-page op-page--tablet">
      <div className="op-title-row">
        <h4>발주 제안 확인 (직영점)</h4>
        <span className="op-role">직영점</span>
      </div>

      {toast && <div className="op-toast">{toast}</div>}

      <div className="op-card">
        <div className="op-card-title">조회 조건</div>
        <div className="op-fields">
          <label className="op-field">
            <span>시작일</span>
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
          <label className="op-field">
            <span>제안번호</span>
            <input
              className="op-control"
              placeholder="제안번호(숫자)"
              inputMode="numeric"
              value={draft.proposalId}
              onChange={(e) => setDraft({ ...draft, proposalId: e.target.value.replace(/[^0-9]/g, '') })}
              onKeyDown={(e) => e.key === 'Enter' && search()}
            />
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

      {pendingCount > 0 && (
        <div className="op-alert">
          응답 대기 중인 발주 제안이 {pendingCount}건 있습니다. 기한까지 응답하지 않으면 자동 만료되어 발주가 들어가지 않습니다.
        </div>
      )}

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
          </div>
        </div>
        <div className="op-table-wrap">
          <table className="op-table">
            <thead>
              <tr>
                <th>제안번호</th>
                <th>발주일자</th>
                <th>제안요약</th>
                <th>총금액</th>
                <th>상태</th>
                <th>응답기한</th>
                <th>응답일시</th>
                <th>상세</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>{fmtDate(p.orderDate)}</td>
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
                  <td colSpan={8} className="op-empty">
                    조건에 맞는 발주 제안이 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={pageInfo.pageNum} pageCount={pageInfo.pages} onChange={setPage} />
        <ListFooter info={pageInfo} />
      </div>

      {detail && (
        <Modal
          title="발주 제안 상세 (직영점)"
          size="lg"
          onClose={() => setDetailId(null)}
          footer={
            <>
              {detail.status === '대기' && <span className="op-hint">승인하면 제안 수량 그대로 발주 요청이 등록됩니다.</span>}
              <span className="op-spacer" />
              <button type="button" className="op-btn op-btn--md op-btn--outline-secondary" onClick={() => setDetailId(null)}>
                닫기
              </button>
              {detail.status === '대기' && (
                <button type="button" className="op-btn op-btn--md op-btn--primary" onClick={() => approve(detail.id)}>
                  승인
                </button>
              )}
            </>
          }
        >
          <section className="op-section">
            <div className="op-section-title">제안 정보</div>
            <InfoGrid
              rows={[
                [
                  ['제안번호', detail.id],
                  ['발주일자', fmtDate(detail.orderDate)],
                  ['입고예정일', fmtDate(nextDay(detail.orderDate))],
                  ['상태', <StatusBadge status={detail.status} />],
                ],
                [
                  ['제안일시', fmtDateTime(detail.proposedAt)],
                  ['담당자', detail.manager],
                  null,
                  ['총 금액', won(itemsTotal(detail.items))],
                ],
              ]}
            />
          </section>
          <section className="op-section">
            <div className="op-section-title">
              <span>제안 품목</span>
              <span className="op-hint">기준: 지난주 같은 요일 발주량</span>
            </div>
            <ProposalItemsTable items={detail.items} />
          </section>
        </Modal>
      )}
    </div>
  );
}

export default StoreOrderProposalPage;
