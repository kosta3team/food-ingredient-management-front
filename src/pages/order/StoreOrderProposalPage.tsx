// 직영점 · 발주 제안 확인 (태블릿 가로 1180 기준) — 목록 + 상세(승인) 모달
import { useEffect, useState } from 'react';
import './orderProposal.css';
import type { PageInfo, PageSize, Proposal, ProposalDetail, StoreFilter } from './orderProposalData';
import { STATUSES, fmtDate, fmtDateTime, fmtShortDateTime, nowText, toPageInfo, won } from './orderProposalData';
import { approveProposal, errorMessage, getPendingCount, getStoreProposal, getStoreProposals } from './orderProposalApi';
import { InfoGrid, ListFooter, Modal, PageSizeSelect, Pagination, ProposalItemsTable, StatusBadge } from './components/OrderProposalParts';

const EMPTY_FILTER: StoreFilter = { from: '', to: '', status: '전체', proposalId: '' };

function StoreOrderProposalPage() {
  const [pageInfo, setPageInfo] = useState<PageInfo<Proposal>>(() => toPageInfo<Proposal>([], 1, 5));
  const [listMessage, setListMessage] = useState('불러오는 중입니다.'); // 표시할 제안이 없을 때 문구
  const [pendingCount, setPendingCount] = useState(0); // 응답 대기 건수
  const [reloadKey, setReloadKey] = useState(0); // 승인 후 다시 조회
  const [draft, setDraft] = useState<StoreFilter>(EMPTY_FILTER);
  const [filter, setFilter] = useState<StoreFilter>(EMPTY_FILTER);
  const [page, setPage] = useState(1); // 백엔드 @RequestParam page
  const [size, setSize] = useState<PageSize>(5); // 백엔드 @RequestParam size (기본 5)
  const [detail, setDetail] = useState<ProposalDetail | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  // 목록 조회 (조건, 페이지, 표시 개수가 바뀌거나 승인한 뒤)
  useEffect(() => {
    let ignore = false; // 연달아 바꾸면 마지막 응답만 사용
    getStoreProposals(filter, page, size)
      .then((info) => {
        if (ignore) return;
        setPageInfo(info);
        setListMessage('조건에 맞는 발주 제안이 없습니다.');
      })
      .catch(() => {
        if (ignore) return;
        setPageInfo(toPageInfo<Proposal>([], 1, size));
        setListMessage('목록을 불러오는 중 오류가 발생했습니다.');
      });
    return () => {
      ignore = true;
    };
  }, [filter, page, size, reloadKey]);

  useEffect(() => {
    getPendingCount()
      .then(setPendingCount)
      .catch((error) => console.error('응답 대기 건수 조회 실패:', error));
  }, [reloadKey]);

  const rows = pageInfo.list;
  // 응답기한이 지난 제안은 자동 만료 전이라도 승인할 수 없음
  const canApprove = detail !== null && detail.status === '대기' && detail.deadline > nowText();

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

  const openDetail = (id: number) => {
    getStoreProposal(id)
      .then(setDetail)
      .catch((error) => alert(errorMessage(error, '발주 제안 상세를 불러오지 못했습니다.')));
  };

  // 승인: 제안 수량 그대로 발주 요청 등록 (응답기한 검사·발주 등록은 서버에서 한 트랜잭션으로)
  const approve = (id: number) => {
    if (!confirm('해당 발주 제안을 승인하시겠습니까? 제안 수량 그대로 발주가 등록됩니다.')) return;

    approveProposal(id)
      .then(() => setToast('승인했습니다. 발주 요청이 등록되었습니다.'))
      .catch((error) => alert(errorMessage(error, '발주 제안 승인에 실패했습니다.')))
      .finally(() => {
        setDetail(null);
        setReloadKey((key) => key + 1);
      });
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
              onChange={(e) => setDraft({ ...draft, status: e.target.value as StoreFilter['status'] })}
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
                  <td>{p.summary}</td>
                  <td>{won(p.total)}</td>
                  <td>
                    <StatusBadge status={p.status} />
                  </td>
                  <td>{fmtDateTime(p.deadline)}</td>
                  <td>{fmtShortDateTime(p.respondedAt)}</td>
                  <td>
                    <button type="button" className="op-btn op-btn--outline-primary" onClick={() => openDetail(p.id)}>
                      상세
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="op-empty">
                    {listMessage}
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
          onClose={() => setDetail(null)}
          footer={
            <>
              {canApprove && <span className="op-hint">승인하면 제안 수량 그대로 발주 요청이 등록됩니다.</span>}
              {detail.status === '대기' && !canApprove && <span className="op-hint">응답기한이 지나 승인할 수 없습니다.</span>}
              <span className="op-spacer" />
              <button type="button" className="op-btn op-btn--md op-btn--outline-secondary" onClick={() => setDetail(null)}>
                닫기
              </button>
              {canApprove && (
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
                  ['입고예정일', fmtDate(detail.storeDate)],
                  ['상태', <StatusBadge status={detail.status} />],
                ],
                [
                  ['제안일시', fmtDateTime(detail.proposedAt)],
                  ['담당자', detail.manager],
                  null,
                  ['총 금액', won(detail.total)],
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
