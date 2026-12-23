// 발주 조회 · 처리 · 요청 (본사 / 직영점) — 서버 호출과 화면 표시 함수
// 기존 타임리프 화면의 hqOrderList.js, hqOrderDetail.js, storeOrderList.js, storeOrderDetail.js, storeOrderRequest.js 에서 옮김
import { isAxiosError } from 'axios';
import api from '../../utils/api';
import type { PageResult } from '../../types/common';
import { won } from './orderProposalData';

// ---------- 서버 응답 모양 (백엔드 DTO / VO) ----------

// 목록 한 줄 (OrderRequestDTO)
export interface OrderRow {
  orderId: number;
  orderAt: string | null;
  storeName?: string | null; // 본사 목록만
  firstIngredientName: string | null;
  ingredientCount: number | null;
  totalPrice: number | null;
  orderStatus: string | null;
  storeAt: string | null;
}

// 본사 상태별 건수
export interface OrderStatusCount {
  waitingCount: number;
  approvedCount: number;
  rejectedCount: number;
}

// 본사 상세: 기본 정보 (OrderInfoVO)
export interface HqOrderInfo {
  orderId: number;
  orderAt: string | null;
  storeName: string | null;
  orderStatus: string | null;
  appAt: string | null;
  storeAt: string | null;
  totalPrice: number | null;
  userName: string | null;
}

// 본사 상세: 품목 (OrderDetailListVO)
export interface HqOrderItem {
  orderDetailId: number;
  ingredientName: string | null;
  orderQuantity: number | null;
  orderUnit: string | null;
  supplyPrice: number | null;
  orderPrice: number | null;
  orderStatus: string | null;
  rejectReason: string | null;
}

// 본사 품목 처리 결과 저장 요청 (OrderStatusDTO)
export interface OrderStatusUpdate {
  orderDetailId: number;
  orderStatus: '승인' | '거절';
  rejectReason: string | null;
}

// 직영점 상세: 기본 정보 (OrderProgressVO)
export interface StoreOrderInfo {
  orderId: number;
  orderAt: string | null;
  totalPrice: number | null;
  orderStatus: string | null;
  appAt: string | null;
  storeAt: string | null;
}

// 직영점 상세: 품목
export interface StoreOrderItem {
  orderDetailId: number;
  ingredientName: string | null;
  orderQuantity: number | null;
  orderUnit: string | null;
  supplyPrice: number | null;
  orderPrice: number | null;
  userName: string | null;
  orderStatus: string | null;
  manufactureAt: string | null;
  storeAt: string | null;
}

// 발주 요청용 식재료 (OrderIngredientVO)
export interface OrderIngredient {
  ingredientId: number;
  ingredientName: string;
  supplyPrice: number | null;
  currentQuantity?: number | null;
  supplyQuantity?: number | null;
}

// 발주 요청 품목 (OrderDetailRequestDTO)
export interface NewOrderItem {
  ingredientId: number;
  orderQuantity: number;
  supplyPrice: number;
  orderPrice: number;
}

// ---------- 검색 조건 ----------

export type HqSearchType = 'all' | 'orderId' | 'storeName';

export interface HqOrderFilter {
  searchType: HqSearchType;
  searchKeyword: string;
  startDate: string;
  endDate: string;
  orderStatus: string; // '' = 전체
}

export interface StoreOrderFilter {
  startDate: string;
  endDate: string;
  orderStatus: string; // '' = 전체
  orderId: string;
}

// 검색 화면의 발주상태 선택지 (기존 화면과 같음)
export const ORDER_STATUSES = ['대기', '승인', '거절', '부분'] as const;

// ---------- 서버 호출 ----------

// 빈 값은 보내지 않음
const compact = (params: Record<string, string | number>) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== ''));

// 본사
export const getHqOrders = (filter: HqOrderFilter, sortType: string, page: number, size: number) =>
  api
    .get<PageResult<OrderRow>>('/api/v1/hq/orders', { params: compact({ ...filter, sortType, page, size }) })
    .then((res) => res.data);

export const getHqOrderStatusCount = () =>
  api.get<OrderStatusCount>('/api/v1/hq/orders/status').then((res) => res.data);

export const getHqOrder = (orderId: number) =>
  api
    .get<{ info: HqOrderInfo | null; items: HqOrderItem[] | null }>(`/api/v1/hq/orders/${orderId}`)
    .then((res) => res.data);

export const saveHqOrderStatus = (orderId: number, items: OrderStatusUpdate[]) =>
  api
    .put<{ orderId: number; orderStatus: string; message?: string }>(`/api/v1/hq/orders/${orderId}/status`, items)
    .then((res) => res.data);

// 직영점
export const getStoreOrders = (filter: StoreOrderFilter, sortType: string, page: number, size: number) =>
  api
    .get<PageResult<OrderRow>>('/api/v1/store/orders', { params: compact({ ...filter, sortType, page, size }) })
    .then((res) => res.data);

// 상세 기본 정보: 매장 발주 진행 현황에서 해당 발주를 찾음 (기존 storeOrderDetail.js 방식)
export const getStoreOrderInfo = (orderId: number) =>
  api
    .get<StoreOrderInfo[]>('/api/v1/store/orders/progress')
    .then((res) => res.data.find((order) => String(order.orderId) === String(orderId)) ?? null);

export const getStoreOrderItems = (orderId: number) =>
  api.get<StoreOrderItem[]>(`/api/v1/store/orders/${orderId}/items`).then((res) => res.data ?? []);

// 품목별 제조일자 · 입고일자 저장 (한 품목씩)
export const saveOrderDates = (orderDetailId: number, manufactureAt: string, storeAt: string) =>
  api
    .put<{ success: boolean; message?: string }>('/api/v1/store/orders/dates', {
      orderDetailId,
      manufactureAt: toKstDateTime(manufactureAt),
      storeAt: toKstDateTime(storeAt),
    })
    .then((res) => {
      if (!res.data?.success) throw new Error(res.data?.message || '날짜 수정에 실패했습니다.');
      return res.data;
    });

export const getOrderIngredients = () =>
  api.get<OrderIngredient[]>('/api/v1/store/ingredients').then((res) => res.data ?? []);

// 매장 · 등록자는 서버가 로그인 정보로 채움
export const addStoreOrder = (items: NewOrderItem[]) =>
  api.post<{ orderId: number; message?: string }>('/api/v1/store/orders', { items }).then((res) => res.data);

// ---------- 표시 ----------

// 서버가 보낸 안내 문구({ message } 또는 짧은 글자)가 있으면 그대로, 없으면 기본 문구
export function orderErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosError(error)) {
    const data: unknown = error.response?.data;
    if (typeof data === 'string' && data.trim() && data.length < 200 && !data.trimStart().startsWith('<')) return data;
    if (data && typeof data === 'object' && 'message' in data && typeof data.message === 'string' && data.message) {
      return data.message;
    }
    return fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

// 시간대가 붙은 값(2026-12-19T22:00:00.000Z, +09:00 등)은 한국 시각으로 바꿈
// 목록 · 진행 현황은 2026-12-21T07:00:00 처럼 한국 시각 그대로 오지만, 품목(Map) 조회는 UTC(Z)로 옴
const KST = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
}); // → 2026-12-20 07:00
const toKstLocal = (text: string) => {
  if (!/(Z|[+-]\d{2}:?\d{2})$/.test(text)) return text;
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? text : KST.format(date);
};

// 2026-12-22T14:30:00 → 2026. 12. 22. 14:30 (날짜만 오면 2026. 12. 22.)
export function fmtOrderDateTime(value: string | null | undefined): string {
  if (!value) return '-';
  const text = toKstLocal(String(value));
  const dateTime = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(text);
  if (dateTime) return `${dateTime[1]}. ${dateTime[2]}. ${dateTime[3]}. ${dateTime[4]}:${dateTime[5]}`;
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (dateOnly) return `${dateOnly[1]}. ${dateOnly[2]}. ${dateOnly[3]}.`;

  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

// 날짜 입력칸 값 (YYYY-MM-DD, 한국 날짜)
export const toDateInput = (value: string | null | undefined) => (value ? toKstLocal(String(value)).substring(0, 10) : '');

// 날짜 입력칸 값 → 서버 저장 형식
// 서버 필드가 LocalDateTime 이라 시간대(+09:00)를 붙이면 읽지 못함 (400 → /error 차단으로 403)
const toKstDateTime = (ymd: string) => (ymd ? `${ymd}T00:00:00` : null);

export const priceText = (value: number | null | undefined) => (value == null ? '-' : won(Number(value)));

// 발주요약: 첫 품목 외 N종
export const orderSummary = (row: Pick<OrderRow, 'firstIngredientName' | 'ingredientCount'>) =>
  `${row.firstIngredientName ?? '-'}${row.ingredientCount != null && row.ingredientCount > 1 ? ` 외 ${row.ingredientCount - 1}종` : ''}`;

// 발주 요청 시 고를 수 있는 최대 수량 (기존: currentQuantity, 없으면 supplyQuantity)
export const availableQuantity = (ingredient: OrderIngredient) =>
  Number(ingredient.currentQuantity ?? ingredient.supplyQuantity ?? 0);
