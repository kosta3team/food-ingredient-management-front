// 발주 조회 · 발주 제안 화면이 같이 쓰는 작은 부품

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
