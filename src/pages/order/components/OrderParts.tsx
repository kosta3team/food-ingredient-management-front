// 발주 조회 · 발주 제안 화면이 같이 쓰는 작은 부품
import type { ReactNode } from 'react';
import { formatNumber } from '../../../utils/format';

// 발주 상태 배지 (기존 common.css의 .status-* 색)
const ORDER_STATUS_CLASS: Record<string, string> = {
  대기: 'pending',
  승인: 'approved',
  거절: 'rejected',
  부분: 'partial',
  완료: 'completed',
};

export function OrderStatusBadge({ status }: { status: string | null }) {
  const text = status ?? '-';
  return <span className={`op-status op-status--${ORDER_STATUS_CLASS[text] ?? 'default'}`}>{text}</span>;
}

// 목록 머리: 제목 · 총 N건 · 몇 개씩 보기
// 공통 ListHeader는 정렬 선택이 항상 붙는데, 서버가 정렬을 고정한 목록이라 같은 모양으로 정렬만 뺐음
interface OrderListHeaderProps {
  title: string;
  total?: number;
  size: string;
  onSizeChange: (size: string) => void;
  children?: ReactNode; // 오른쪽 버튼 (예: 발주 요청)
}

export function OrderListHeader({ title, total, size, onSizeChange, children }: OrderListHeaderProps) {
  return (
    <div className="list-header">
      <div>
        <h2>{title}</h2>
        <span>
          총 <strong>{formatNumber(total)}</strong>건
        </span>
      </div>
      <div className="op-list-actions">
        {children}
        <label>
          몇 개씩 보기
          <select value={size} onChange={(e) => onSizeChange(e.target.value)}>
            <option value="5">5개</option>
            <option value="10">10개</option>
            <option value="15">15개</option>
          </select>
        </label>
      </div>
    </div>
  );
}
