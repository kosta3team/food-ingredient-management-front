// 본사 · 발주 조회 — 목록 + 상세(품목별 승인 / 거절) 모달 (기존 hqOrderList.html, hqOrderList.js)
import { useEffect, useState } from 'react';
import './orderProposal.css';
import type { PageResult } from '../../types/common';
import SummaryCard from '../../components/SummaryCard';
import SearchFilter from '../../components/SearchFilter';
import ListHeader from '../../components/ListHeader';
import Table from '../../components/Table';
import Pagination from '../../components/Pagination';
import type { HqOrderFilter, HqSearchType, OrderRow, OrderStatusCount } from './orderApi';
import { ORDER_STATUSES, fmtOrderDateTime, getHqOrders, getHqOrderStatusCount, orderSummary, priceText } from './orderApi';
import { OrderStatusBadge } from './components/OrderParts';
import HqOrderDetailModal from './components/HqOrderDetailModal';

const EMPTY_FILTER: HqOrderFilter = { searchType: 'all', searchKeyword: '', startDate: '', endDate: '', orderStatus: '' };

const COLUMNS = ['순번', '발주번호', '발주일시', '직영점명', '발주요약', '총금액', '상태', '입고일시', '상세'];

function HqOrderList() {
  const [draft, setDraft] = useState<HqOrderFilter>(EMPTY_FILTER); // 입력 중인 조건
  const [filter, setFilter] = useState<HqOrderFilter>(EMPTY_FILTER); // 검색 버튼으로 적용한 조건
  const [page, setPage] = useState(1);
  const [sortType, setSortType] = useState('desc'); // 발주일시 순 (desc 최신순)
  const [size, setSize] = useState('10'); // 기존 화면과 같은 10개
  const [result, setResult] = useState<PageResult<OrderRow> | null>(null);
  const [listMessage, setListMessage] = useState('발주 내역을 불러오는 중입니다.');
  const [counts, setCounts] = useState<OrderStatusCount | null>(null);
  const [reloadKey, setReloadKey] = useState(0); // 처리 결과 저장 후 다시 조회
  const [detailId, setDetailId] = useState<number | null>(null);
  const [toast, setToast] = useState('');

  // 알림은 3초 뒤 사라짐
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  // 목록 조회 (조건, 페이지, 표시 개수가 바뀌거나 저장한 뒤)
  useEffect(() => {
    let ignore = false; // 연달아 바꾸면 마지막 응답만 사용
    getHqOrders(filter, sortType, page, Number(size))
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

  // 상태별 건수
  useEffect(() => {
    getHqOrderStatusCount()
      .then(setCounts)
      .catch((error) => console.error('[본사] 상태별 건수 조회 실패:', error));
  }, [reloadKey]);

  const rows = result?.list ?? [];

  const search = () => {
    const keyword = draft.searchKeyword.trim();
    if (draft.searchType === 'orderId' && keyword && !/^\d+$/.test(keyword)) {
      alert('발주번호는 숫자로 입력해 주세요.');
      return;
    }
    if (draft.startDate && draft.endDate && draft.startDate > draft.endDate) {
      alert('시작일이 종료일보다 늦습니다.');
      return;
    }
    setFilter({ ...draft, searchKeyword: keyword }); // 같은 조건이어도 다시 조회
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

  const saved = (message: string) => {
    setDetailId(null);
    setToast(message);
    setReloadKey((key) => key + 1);
  };

  const renderRow = (order: OrderRow) => (
    <tr key={order.orderId}>
      <td>{(result?.startRow ?? 1) + rows.indexOf(order)}</td>
      <td>{order.orderId}</td>
      <td>{fmtOrderDateTime(order.orderAt)}</td>
      <td>{order.storeName ?? '-'}</td>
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
    <div className="op-page">
      {toast && <div className="op-toast">{toast}</div>}

      {/* 상태별 건수 */}
      <section className="summary">
        <SummaryCard title="대기" value={counts?.waitingCount} unit="건" />
        <SummaryCard title="승인" value={counts?.approvedCount} unit="건" />
        <SummaryCard title="거절" value={counts?.rejectedCount} unit="건" />
      </section>

      {/* 검색 조건 */}
      <section className="box">
        <SearchFilter onReset={reset} onSearch={search}>
          <label>
            검색 구분
            <select value={draft.searchType} onChange={(e) => setDraft({ ...draft, searchType: e.target.value as HqSearchType })}>
              <option value="all">전체</option>
              <option value="orderId">발주번호</option>
              <option value="storeName">지점명</option>
            </select>
          </label>
          <label>
            검색어
            <input
              placeholder="발주번호 또는 지점명"
              value={draft.searchKeyword}
              onChange={(e) => setDraft({ ...draft, searchKeyword: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && search()}
            />
          </label>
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
        </SearchFilter>
      </section>

      {/* 목록 */}
      <section className="box list">
        <ListHeader title="발주 목록" total={result?.total} sortType={sortType} sortLabel="발주일자" size={size} onChange={changeListOption} />
        <Table columns={COLUMNS} list={rows} message={rows.length === 0 ? listMessage : undefined} renderRow={renderRow} />
        <Pagination result={result} onChange={setPage} />
        <p className="op-note">발주수량은 입고단위(박스·팩 등), 재고 차감은 재고 기준단위(개/g/ml)를 사용합니다.</p>
      </section>

      {detailId !== null && <HqOrderDetailModal orderId={detailId} onClose={() => setDetailId(null)} onSaved={saved} />}
    </div>
  );
}

export default HqOrderList;
