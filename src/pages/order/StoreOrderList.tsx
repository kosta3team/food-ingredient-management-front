// 직영점 · 발주 조회 — 목록 + 상세(제조일자 · 입고일자) 모달 + 발주 요청 모달 (기존 storeOrderList.html, storeOrderList.js)
import { useEffect, useState } from 'react';
import './orderProposal.css';
import type { PageResult } from '../../types/common';
import SearchFilter from '../../components/SearchFilter';
import ListHeader from '../../components/ListHeader';
import Table from '../../components/Table';
import Pagination from '../../components/Pagination';
import type { OrderRow, StoreOrderFilter } from './orderApi';
import { ORDER_STATUSES, fmtOrderDateTime, getStoreOrders, orderSummary, priceText } from './orderApi';
import { OrderStatusBadge } from './components/OrderParts';
import StoreOrderDetailModal from './components/StoreOrderDetailModal';
import StoreOrderRequestModal from './components/StoreOrderRequestModal';

const EMPTY_FILTER: StoreOrderFilter = { startDate: '', endDate: '', orderStatus: '', orderId: '' };

const COLUMNS = ['순번', '발주번호', '발주일시', '발주요약', '총금액', '상태', '입고일시', '상세'];

function StoreOrderList() {
  const [draft, setDraft] = useState<StoreOrderFilter>(EMPTY_FILTER); // 입력 중인 조건
  const [filter, setFilter] = useState<StoreOrderFilter>(EMPTY_FILTER); // 검색 버튼으로 적용한 조건
  const [page, setPage] = useState(1);
  const [sortType, setSortType] = useState('desc'); // 발주일시 순 (desc 최신순)
  const [size, setSize] = useState('10'); // 기존 화면과 같은 10개
  const [result, setResult] = useState<PageResult<OrderRow> | null>(null);
  const [listMessage, setListMessage] = useState('발주 내역을 불러오는 중입니다.');
  const [reloadKey, setReloadKey] = useState(0); // 저장 · 등록 후 다시 조회
  const [detailId, setDetailId] = useState<number | null>(null);
  const [isRequestOpen, setRequestOpen] = useState(false);
  const [toast, setToast] = useState('');

  // 알림은 3초 뒤 사라짐
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  // 목록 조회 (조건, 페이지, 표시 개수가 바뀌거나 저장 · 등록한 뒤)
  useEffect(() => {
    let ignore = false; // 연달아 바꾸면 마지막 응답만 사용
    getStoreOrders(filter, sortType, page, Number(size))
      .then((data) => {
        if (ignore) return;
        setResult(data);
        setListMessage('조회된 발주 내역이 없습니다.');
      })
      .catch(() => {
        if (ignore) return;
        setResult(null);
        setListMessage('발주 목록을 불러오지 못했습니다.');
      });
    return () => {
      ignore = true;
    };
  }, [filter, sortType, page, size, reloadKey]);

  const rows = result?.list ?? [];

  const search = () => {
    if (draft.startDate && draft.endDate && draft.startDate > draft.endDate) {
      alert('시작일이 종료일보다 늦습니다.');
      return;
    }
    setFilter({ ...draft }); // 같은 조건이어도 다시 조회
    setPage(1);
  };
  const reset = () => {
    setDraft(EMPTY_FILTER);
    setFilter({ ...EMPTY_FILTER });
    setPage(1);
  };
  // 정렬·몇 개씩 보기를 바꾸면 1페이지부터 다시 (ListHeader가 바뀐 select의 name, 값을 줌)
  const changeListOption = (name: string, value: string) => {
    if (name === 'sortType') setSortType(value);
    if (name === 'size') setSize(value);
    setPage(1);
  };

  // 날짜 저장 후: 보던 페이지 그대로 다시 조회
  const datesSaved = (message: string) => {
    setDetailId(null);
    setToast(message);
    setReloadKey((key) => key + 1);
  };

  // 발주 등록 후: 새 발주가 보이도록 조건을 풀고 1페이지로
  const requested = (orderId: number) => {
    setRequestOpen(false);
    setToast(`발주 등록이 완료되었습니다. (발주번호 ${orderId})`);
    setDraft(EMPTY_FILTER);
    setFilter({ ...EMPTY_FILTER });
    setSortType('desc');
    setPage(1);
    setReloadKey((key) => key + 1);
  };

  const renderRow = (order: OrderRow) => (
    <tr key={order.orderId}>
      <td>{(result?.startRow ?? 1) + rows.indexOf(order)}</td>
      <td>{order.orderId}</td>
      <td>{fmtOrderDateTime(order.orderAt)}</td>
      <td>{orderSummary(order)}</td>
      <td className="price">{priceText(order.totalPrice)}</td>
      <td>
        <OrderStatusBadge status={order.orderStatus} />
      </td>
      <td>{fmtOrderDateTime(order.storeAt)}</td>
      <td>
        <button type="button" onClick={() => setDetailId(order.orderId)}>
          상세
        </button>
      </td>
    </tr>
  );

  return (
    <div className="op-page op-page--tablet">
      <div className="op-title-row">
        <button type="button" className="op-btn op-btn--primary" onClick={() => setRequestOpen(true)}>
          발주 요청
        </button>
      </div>

      {toast && <div className="op-toast">{toast}</div>}

      {/* 검색 조건 */}
      <section className="box">
        <SearchFilter onReset={reset} onSearch={search}>
          <label className="period">
            발주일자
            <div>
              <input type="date" value={draft.startDate} onChange={(e) => setDraft({ ...draft, startDate: e.target.value })} />
              ~
              <input type="date" value={draft.endDate} onChange={(e) => setDraft({ ...draft, endDate: e.target.value })} />
            </div>
          </label>
          <label>
            발주상태
            <select value={draft.orderStatus} onChange={(e) => setDraft({ ...draft, orderStatus: e.target.value })}>
              <option value="">전체</option>
              {ORDER_STATUSES.map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </label>
          <label>
            발주번호
            <input
              placeholder="발주번호 입력"
              inputMode="numeric"
              value={draft.orderId}
              onChange={(e) => setDraft({ ...draft, orderId: e.target.value.replace(/[^0-9]/g, '') })}
              onKeyDown={(e) => e.key === 'Enter' && search()}
            />
          </label>
        </SearchFilter>
      </section>

      {/* 목록 */}
      <section className="box list">
        <ListHeader title="발주 목록" total={result?.total} sortType={sortType} sortLabel="발주일자" size={size} onChange={changeListOption} />
        <Table columns={COLUMNS} list={rows} message={rows.length === 0 ? listMessage : undefined} renderRow={renderRow} />
        <Pagination result={result} onChange={setPage} />
      </section>

      {detailId !== null && <StoreOrderDetailModal orderId={detailId} onClose={() => setDetailId(null)} onSaved={datesSaved} />}
      {isRequestOpen && <StoreOrderRequestModal onClose={() => setRequestOpen(false)} onDone={requested} />}
    </div>
  );
}

export default StoreOrderList;
