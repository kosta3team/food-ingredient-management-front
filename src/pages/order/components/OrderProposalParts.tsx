// 본사 · 직영점 화면이 같이 쓰는 작은 부품들
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import type { LastWeekResult, PageInfo, PageSize, ProposalItem, ProposalStatus } from '../orderProposalData';
import { PAGE_SIZE_OPTIONS, won } from '../orderProposalData';

const STATUS_CLASS: Record<ProposalStatus, string> = {
  대기: 'pending',
  승인: 'approved',
  만료: 'expired',
  취소: 'canceled',
};

export function StatusBadge({ status }: { status: ProposalStatus }) {
  return <span className={`op-status op-status--${STATUS_CLASS[status]}`}>{status}</span>;
}

export function ResultBadge({ result, unit }: { result: LastWeekResult; unit: string }) {
  if (result.kind === '통폐기') return <span className="op-result op-result--waste">통폐기{result.qty ? ` ${result.qty}${unit}` : ''}</span>;
  if (result.kind === '품절') return <span className="op-result op-result--soldout">품절</span>;
  if (result.kind === '신규') return <span className="op-result op-result--new">신규</span>;
  return <span className="op-result">정상</span>;
}

interface ModalProps {
  title: string;
  size: 'xl' | 'lg'; // xl 1140 (PC) · lg 800 (태블릿)
  onClose: () => void;
  footer: ReactNode;
  children: ReactNode;
}

export function Modal({ title, size, onClose, footer, children }: ModalProps) {
  // Esc 로 닫기
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="op-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`op-modal op-modal--${size}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="op-modal-header">
          <h5>{title}</h5>
          <button type="button" className="op-modal-close" aria-label="닫기" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="op-modal-body">{children}</div>
        <div className="op-modal-footer">{footer}</div>
      </div>
    </div>
  );
}

// 제안 정보: 한 줄에 4칸, 빈 칸은 null
export function InfoGrid({ rows }: { rows: ([string, ReactNode] | null)[][] }) {
  return (
    <div className="op-info">
      {rows.map((row, r) => (
        <div className="op-info-row" key={r}>
          {row.map((cell, c) =>
            cell ? (
              <div className="op-info-cell" key={c}>
                <div className="op-info-label">{cell[0]}</div>
                <div className="op-info-value">{cell[1]}</div>
              </div>
            ) : (
              <div key={c} />
            ),
          )}
        </div>
      ))}
    </div>
  );
}

// 제안 품목 (상세용): 5컬럼 + 품목 아래 '지난주 ~ 발주 · [결과]' 한 줄
export function ProposalItemsTable({ items }: { items: ProposalItem[] }) {
  return (
    <table className="op-table op-table--head-bg op-items">
      <thead>
        <tr>
          <th>식재료명</th>
          <th>현재 수량</th>
          <th>제안 수량</th>
          <th>공급가액(단가)</th>
          <th>주문금액</th>
        </tr>
      </thead>
      {items.map((it) => (
        <tbody key={it.name}>
          <tr className="op-items-main">
            <td>{it.name}</td>
            <td>{it.stock}</td>
            <td>
              {it.qty}
              {it.unit}
            </td>
            <td>{won(it.price)}</td>
            <td className="op-strong">{won(it.qty * it.price)}</td>
          </tr>
          <tr className="op-items-sub">
            <td colSpan={5}>
              {it.result.kind === '신규' ? (
                <span>지난주 발주 없음 · </span>
              ) : (
                <span>
                  지난주 {it.lastWeekQty}
                  {it.unit} 발주 ·{' '}
                </span>
              )}
              <ResultBadge result={it.result} unit={it.unit} />
            </td>
          </tr>
        </tbody>
      ))}
    </table>
  );
}

// 페이지 번호: 기존 pagination.js 와 같은 방식 (번호 5개씩 한 묶음,
// 이전/다음은 앞·뒤 묶음의 첫 페이지로 이동)
const BLOCK_SIZE = 5;

interface PaginationProps {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, pageCount, onChange }: PaginationProps) {
  const startPage = Math.floor((Math.max(1, page) - 1) / BLOCK_SIZE) * BLOCK_SIZE + 1;
  const endPage = Math.min(startPage + BLOCK_SIZE - 1, pageCount);
  const numbers = Array.from({ length: Math.max(0, endPage - startPage + 1) }, (_, i) => startPage + i);

  return (
    <nav className="op-pagination" aria-label="목록 페이지">
      <button
        type="button"
        className="op-btn op-btn--outline-primary"
        disabled={startPage === 1 || pageCount === 0}
        onClick={() => onChange(Math.max(1, startPage - BLOCK_SIZE))}
      >
        이전
      </button>
      {numbers.map((n) => (
        <button
          key={n}
          type="button"
          className={`op-btn ${n === page ? 'op-btn--primary' : 'op-btn--outline-primary'}`}
          aria-current={n === page ? 'page' : undefined}
          onClick={() => onChange(n)}
        >
          {n}
        </button>
      ))}
      <button
        type="button"
        className="op-btn op-btn--outline-primary"
        disabled={endPage >= pageCount}
        onClick={() => onChange(endPage + 1)}
      >
        다음
      </button>
    </nav>
  );
}

// 목록 카드 머리글 오른쪽: "몇 개씩 보기 [5개 ▾]"
interface PageSizeSelectProps {
  value: PageSize;
  onChange: (size: PageSize) => void;
}

export function PageSizeSelect({ value, onChange }: PageSizeSelectProps) {
  return (
    <label className="op-page-size">
      <span>몇 개씩 보기</span>
      <select
        className="op-control op-control--sm"
        aria-label="페이지당 표시 건수"
        value={value}
        onChange={(e) => onChange(Number(e.target.value) as PageSize)}
      >
        {PAGE_SIZE_OPTIONS.map((n) => (
          <option key={n} value={n}>
            {n}개
          </option>
        ))}
      </select>
    </label>
  );
}

// 목록 아래 조회 범위: "1–5 / 총 12건"
export function ListFooter({ info }: { info: PageInfo<unknown> }) {
  return (
    <p className="op-list-footer">
      {info.total === 0 ? '총 0건' : `${info.startRow}–${info.endRow} / 총 ${info.total}건`}
    </p>
  );
}
