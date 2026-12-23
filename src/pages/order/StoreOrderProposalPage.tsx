// 직영점 · 발주 제안 확인 (태블릿 가로 1180 기준) — 목록 + 상세(승인) 모달
import { useEffect, useState } from 'react';
import './orderProposal.css';
import type { PageResult } from '../../types/common';
import type { Proposal, ProposalDetail, StoreFilter } from './orderProposalData';
import { STATUSES, fmtDate, fmtDateTime, fmtShortDateTime, nowText, won } from './orderProposalData';
import { approveProposal, errorMessage, getPendingCount, getStoreProposal, getStoreProposals } from './orderProposalApi';
import { InfoGrid, Modal, ProposalItemsTable, StatusBadge } from './components/OrderProposalParts';
import SummaryCard from '../../components/SummaryCard';
import SearchFilter from '../../components/SearchFilter';
import ListHeader from '../../components/ListHeader';
import Table from '../../components/Table';
import Pagination from '../../components/Pagination';

const EMPTY_FILTER: StoreFilter = { from: '', to: '', status: '전체', proposalId: '' };

const STORE_COLUMNS = ['제안번호', '발주일자', '제안요약', '총금액', '상태', '응답기한', '응답일시', '상세'];

function StoreOrderProposalPage() {
  const [result, setResult] = useState<PageResult<Proposal> | null>(null);
  const [listMessage, setListMessage] = useState('불러오는 중입니다.'); // 표시할 제안이 없을 때 문구
  const [pendingCount, setPendingCount] = useState(0); // 응답 대기 건수
  const [reloadKey, setReloadKey] = useState(0); // 승인 후 다시 조회
  const [draft, setDraft] = useState<StoreFilter>(EMPTY_FILTER);
  const [filter, setFilter] = useState<StoreFilter>(EMPTY_FILTER);
  const [page, setPage] = useState(1); // 백엔드 @RequestParam page
  const [sortType, setSortType] = useState('desc'); // 발주일자 순 (desc 최신순)
  const [size, setSize] = useState('5'); // 백엔드 @RequestParam size (기본 5)
  const [detail, setDetail] = useState<ProposalDetail | null>(null);
  const [isConfirming, setConfirming] = useState(false); // 상세 모달에서 한 번 더 묻는 중
  const [isSaving, setSaving] = useState(false); // 처리 요청 중
  const [actionError, setActionError] = useState(''); // 처리 실패 (모달 아래)
  const [loadError, setLoadError] = useState(''); // 상세 조회 실패 (목록 위)
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  // 목록 조회 (조건, 페이지, 표시 개수가 바뀌거나 승인한 뒤)
  useEffect(() => {
    let ignore = false; // 연달아 바꾸면 마지막 응답만 사용
    getStoreProposals(filter, sortType, page, Number(size))
      .then((info) => {
        if (ignore) return;
        setResult(info);
        setListMessage('조건에 맞는 발주 제안이 없습니다.');
      })
      .catch(() => {
        if (ignore) return;
        setResult(null);
        setListMessage('목록을 불러오는 중 오류가 발생했습니다.');
      });
    return () => {
      ignore = true;
    };
  }, [filter, sortType, page, size, reloadKey]);

  useEffect(() => {
    getPendingCount()
      .then(setPendingCount)
      .catch((error) => console.error('응답 대기 건수 조회 실패:', error));
  }, [reloadKey]);

  const rows = result?.list ?? [];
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
  // 정렬·몇 개씩 보기를 바꾸면 1페이지부터 다시 (ListHeader가 바뀐 select의 name, 값을 줌)
  const changeListOption = (name: string, value: string) => {
    if (name === 'sortType') setSortType(value);
    if (name === 'size') setSize(value);
    setPage(1);
  };

  const closeDetail = () => {
    if (isSaving) return; // 처리 중에는 닫지 않음
    setDetail(null);
    setConfirming(false);
    setActionError('');
  };

  const openDetail = (id: number) => {
    setLoadError('');
    getStoreProposal(id)
      .then(setDetail)
      .catch((error) => setLoadError(errorMessage(error, '발주 제안 상세를 불러오지 못했습니다.')));
  };

  // 승인: 제안 수량 그대로 발주 요청 등록 (응답기한 검사·발주 등록은 서버에서 한 트랜잭션으로)
  const approve = (id: number) => {
    setActionError('');
    setSaving(true);
    approveProposal(id)
      .then(() => {
        setDetail(null);
        setToast('승인했습니다. 발주 요청이 등록되었습니다.');
      })
      .catch((error) => setActionError(errorMessage(error, '발주 제안 승인에 실패했습니다.')))
      .finally(() => {
        setSaving(false);
        setConfirming(false);
        setReloadKey((key) => key + 1);
      });
  };

  const renderRow = (p: Proposal) => (
    <tr key={p.id}>
      <td>{p.id}</td>
      <td>{fmtDate(p.orderDate)}</td>
      <td>{p.summary}</td>
      <td className="price">{won(p.total)}</td>
      <td>
        <StatusBadge status={p.status} />
      </td>
      <td>{fmtDateTime(p.deadline)}</td>
      <td>{fmtShortDateTime(p.respondedAt)}</td>
      <td>
        <button type="button" onClick={() => openDetail(p.id)}>
          상세
        </button>
      </td>
    </tr>
  );

  return (
    <div className="op-page op-page--tablet">
      {toast && <div className="op-toast">{toast}</div>}
      {loadError && <div className="op-toast op-toast--error">{loadError}</div>}

      {/* 응답 대기 건수 */}
      <section className="summary">
        <SummaryCard title="응답 대기 발주 제안" value={pendingCount} unit="건" />
      </section>
      {pendingCount > 0 && (
        <div className="op-alert">응답기한(발주일 10:00)까지 응답하지 않으면 자동 만료되어 발주가 들어가지 않습니다.</div>
      )}

      {/* 검색 조건 */}
      <section className="box">
        <SearchFilter onReset={reset} onSearch={search}>
          <label className="period">
            발주일자
            <div>
              <input type="date" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} />
              ~
              <input type="date" value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} />
            </div>
          </label>
          <label>
            제안상태
            <select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as StoreFilter['status'] })}>
              <option>전체</option>
              {STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            제안번호
            <input
              placeholder="제안번호(숫자)"
              inputMode="numeric"
              value={draft.proposalId}
              onChange={(e) => setDraft({ ...draft, proposalId: e.target.value.replace(/[^0-9]/g, '') })}
              onKeyDown={(e) => e.key === 'Enter' && search()}
            />
          </label>
        </SearchFilter>
      </section>

      {/* 목록 */}
      <section className="box list">
        <ListHeader title="발주 제안 목록" total={result?.total} sortType={sortType} sortLabel="발주일자" size={size} onChange={changeListOption} />
        <Table columns={STORE_COLUMNS} list={rows} message={rows.length === 0 ? listMessage : undefined} renderRow={renderRow} />
        <Pagination result={result} onChange={setPage} />
      </section>

      {detail && (
        <Modal
          title="발주 제안 상세"
          size="lg"
          onClose={closeDetail}
          footer={
            isConfirming ? (
              <>
                <b>총 {won(detail.total)}을 발주할까요?</b>
                <span className="op-spacer" />
                {/* 승인을 두 번 눌러도 바로 발주되지 않게, 승인 버튼이 있던 자리에 '아니요'를 둠 */}
                <button type="button" className="op-btn op-btn--md op-btn--primary" disabled={isSaving} onClick={() => approve(detail.id)}>
                  {isSaving ? '발주하는 중' : '발주하기'}
                </button>
                <button type="button" className="op-btn op-btn--md op-btn--outline-secondary" disabled={isSaving} onClick={() => setConfirming(false)}>
                  아니요
                </button>
              </>
            ) : (
              <>
                {actionError && <span className="op-error">{actionError}</span>}
                {!actionError && canApprove && <span className="op-hint">승인하면 제안 수량 그대로 발주 요청이 등록됩니다.</span>}
                {!actionError && detail.status === '대기' && !canApprove && (
                  <span className="op-hint">응답기한이 지나 승인할 수 없습니다.</span>
                )}
                <span className="op-spacer" />
                <button type="button" className="op-btn op-btn--md op-btn--outline-secondary" onClick={closeDetail}>
                  닫기
                </button>
                {canApprove && (
                  <button type="button" className="op-btn op-btn--md op-btn--primary" onClick={() => setConfirming(true)}>
                    승인
                  </button>
                )}
              </>
            )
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
                  ['제안 사유', detail.proposalReason],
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
