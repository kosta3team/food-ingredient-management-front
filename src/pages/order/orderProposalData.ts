// 발주 제안 화면용 타입 · 목업 데이터 · 계산 함수
// 실제 API(axios) 연결 전까지 화면 확인용으로 씁니다.

export type ProposalStatus = '대기' | '승인' | '만료' | '거절';

// 지난주 같은 요일 발주의 결과
export type LastWeekResult =
  | { kind: '정상' }
  | { kind: '통폐기'; qty: number } // 입고단위 수량
  | { kind: '품절'; qty: number } // 2주 전 사용량 − 지난주 사용량 (입고단위 올림)
  | { kind: '신규' }; // 지난주 발주 없음 (본사가 직접 추가)

export interface Store {
  id: number;
  name: string;
}

export interface Ingredient {
  id: number;
  name: string;
  unit: string; // 입고단위
  price: number; // 공급가액(단가)
}

export interface ProposalItem {
  ingredientId: number;
  name: string;
  unit: string;
  stock: string; // 현재 수량 (재고 기준단위, 표시용)
  lastWeekQty: number; // 지난주 발주량 (입고단위)
  result: LastWeekResult;
  qty: number; // 제안 수량 (입고단위)
  price: number;
}

export interface Proposal {
  id: number; // 제안번호 (proposal_id 숫자 그대로)
  proposalReason: string; // 제안 사유 (등록할 때 PROPOSAL_REASON 고정값)
  storeId: number;
  storeName: string;
  orderDate: string; // YYYY-MM-DD
  proposedAt: string; // YYYY-MM-DD HH:mm
  manager: string; // 제안한 본사 직원
  status: ProposalStatus;
  respondedAt: string | null; // YYYY-MM-DD HH:mm
  items: ProposalItem[];
}

export const STATUSES: ProposalStatus[] = ['대기', '승인', '만료', '거절'];

// 제안 사유: 화면에서 고정값으로 보냄 (DB order_proposals.proposal_reason, VARCHAR 30)
export const PROPOSAL_REASON = '지난주 발주·폐기 기준';

// 서버 응답 → 지난주 결과 배지
// (order_proposal_details.last_week_stock_status, last_week_disposal_quantity)
export function toLastWeekResult(status: string, disposalQty: number): LastWeekResult {
  if (status === '통폐기') return { kind: '통폐기', qty: disposalQty };
  if (status === '품절') return { kind: '품절', qty: 0 }; // 품절분은 저장하지 않음 (배지는 '품절'만 표시)
  if (status === '신규') return { kind: '신규' };
  return { kind: '정상' };
}

export const STORES: Store[] = [
  { id: 1, name: '수원직영점' },
  { id: 2, name: '강남직영점' },
  { id: 3, name: '홍대직영점' },
  { id: 4, name: '잠실직영점' },
];

export const INGREDIENTS: Ingredient[] = [
  { id: 1, name: '계란', unit: '판', price: 7980 },
  { id: 2, name: '양상추', unit: '통', price: 5900 },
  { id: 3, name: '토마토', unit: '박스', price: 15600 },
  { id: 4, name: '식빵', unit: '봉', price: 4000 },
  { id: 5, name: '슬라이스 햄', unit: '팩', price: 6500 },
  { id: 6, name: '체다 치즈', unit: '팩', price: 8200 },
  { id: 7, name: '양파', unit: '망', price: 4500 },
];

// 직영점별 현재 재고 (재고 기준단위)
const STOCK: Record<number, Record<number, string>> = {
  1: { 1: '12개', 2: '400g', 3: '0g', 4: '5개', 5: '300g', 6: '20장', 7: '1.2kg' },
  2: { 1: '30개', 2: '0g', 3: '2.4kg', 4: '0개', 5: '150g', 6: '8장', 7: '2kg' },
  3: { 1: '6개', 2: '1.1kg', 3: '1.8kg', 4: '9개', 5: '500g', 6: '0장', 7: '0.5kg' },
  4: { 1: '18개', 2: '600g', 3: '0g', 4: '7개', 5: '250g', 6: '12장', 7: '0kg' },
};

// 직영점별 지난주 같은 요일 발주 (본사 등록 화면 자동 채우기 기준)
const LAST_WEEK: Record<number, { ingredientId: number; qty: number; result: LastWeekResult }[]> = {
  1: [
    { ingredientId: 1, qty: 3, result: { kind: '통폐기', qty: 1 } },
    { ingredientId: 2, qty: 1, result: { kind: '정상' } },
    { ingredientId: 3, qty: 1, result: { kind: '품절', qty: 1 } },
    { ingredientId: 4, qty: 2, result: { kind: '정상' } },
  ],
  2: [
    { ingredientId: 2, qty: 2, result: { kind: '품절', qty: 1 } },
    { ingredientId: 5, qty: 2, result: { kind: '통폐기', qty: 1 } },
    { ingredientId: 6, qty: 1, result: { kind: '정상' } },
    { ingredientId: 4, qty: 3, result: { kind: '품절', qty: 1 } },
    { ingredientId: 1, qty: 2, result: { kind: '정상' } },
  ],
  3: [
    { ingredientId: 4, qty: 3, result: { kind: '정상' } },
    { ingredientId: 6, qty: 1, result: { kind: '품절', qty: 1 } },
    { ingredientId: 1, qty: 2, result: { kind: '통폐기', qty: 1 } },
  ],
  4: [
    { ingredientId: 3, qty: 2, result: { kind: '품절', qty: 1 } },
    { ingredientId: 7, qty: 1, result: { kind: '정상' } },
    { ingredientId: 2, qty: 1, result: { kind: '정상' } },
  ],
};

// 제안 수량 = 지난주 발주량 − 통폐기분 + 품절분 (부분폐기는 정상으로 봄)
export function suggestQty(lastWeekQty: number, result: LastWeekResult): number {
  if (result.kind === '통폐기') return Math.max(0, lastWeekQty - result.qty);
  if (result.kind === '품절') return lastWeekQty + result.qty;
  if (result.kind === '신규') return 1;
  return lastWeekQty;
}

export function stockOf(storeId: number, ingredientId: number): string {
  return STOCK[storeId]?.[ingredientId] ?? '-';
}

// 품목 하나를 만든다 (지난주 발주가 있으면 그 기준, 없으면 신규)
export function makeItem(storeId: number, ingredientId: number): ProposalItem {
  const ing = INGREDIENTS.find((i) => i.id === ingredientId) ?? INGREDIENTS[0];
  const last = LAST_WEEK[storeId]?.find((l) => l.ingredientId === ing.id);
  const result: LastWeekResult = last ? last.result : { kind: '신규' };
  const lastWeekQty = last ? last.qty : 0;
  return {
    ingredientId: ing.id,
    name: ing.name,
    unit: ing.unit,
    stock: stockOf(storeId, ing.id),
    lastWeekQty,
    result,
    qty: suggestQty(lastWeekQty, result),
    price: ing.price,
  };
}

// 직영점의 지난주 같은 요일 발주로 제안 품목 자동 채우기
export function lastWeekItems(storeId: number): ProposalItem[] {
  return (LAST_WEEK[storeId] ?? []).map((l) => makeItem(storeId, l.ingredientId));
}

// ---------- 계산 · 표시 ----------
export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
export const itemsTotal = (items: ProposalItem[]) => items.reduce((sum, i) => sum + i.qty * i.price, 0);
export function itemsSummary(items: ProposalItem[]): string {
  if (items.length === 0) return '-';
  return items.length === 1 ? items[0].name : `${items[0].name} 외 ${items.length - 1}종`;
}

const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
const pad = (n: number) => String(n).padStart(2, '0');
const toDate = (ymd: string) => new Date(`${ymd}T00:00:00`);
export const toYmd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const nowText = () => {
  const d = new Date();
  return `${toYmd(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// 2026-12-16 → 2026. 12. 16. (수)
export function fmtDate(ymd: string): string {
  const d = toDate(ymd);
  return `${d.getFullYear()}. ${pad(d.getMonth() + 1)}. ${pad(d.getDate())}. (${DAYS[d.getDay()]})`;
}
// 2026-12-16 10:00 → 2026. 12. 16. 10:00
export function fmtDateTime(text: string): string {
  const [ymd, hm] = text.split(' ');
  const [y, m, d] = ymd.split('-');
  return `${y}. ${m}. ${d}. ${hm}`;
}
// 2026-12-16 09:12 → 12. 16. 09:12
export function fmtShortDateTime(text: string | null): string {
  if (!text) return '-';
  const [ymd, hm] = text.split(' ');
  const [, m, d] = ymd.split('-');
  return `${m}. ${d}. ${hm}`;
}
export function nextDay(ymd: string): string {
  const d = toDate(ymd);
  d.setDate(d.getDate() + 1);
  return toYmd(d);
}
// 응답기한 = 발주일 10:00
export const deadlineOf = (orderDate: string) => `${orderDate} 10:00`;

// 앞으로의 발주일 (월·수·금)
export function upcomingOrderDates(count = 6): string[] {
  const out: string[] = [];
  const d = new Date();
  while (out.length < count) {
    d.setDate(d.getDate() + 1);
    if ([1, 3, 5].includes(d.getDay())) out.push(toYmd(d));
  }
  return out;
}

// ---------- 목업 제안 목록 ----------
function seed(
  id: number,
  storeId: number,
  orderDate: string,
  status: ProposalStatus,
  respondedAt: string | null,
): Proposal {
  const store = STORES.find((s) => s.id === storeId) ?? STORES[0];
  const proposed = toDate(orderDate);
  proposed.setDate(proposed.getDate() - 1);
  return {
    id,
    proposalReason: PROPOSAL_REASON,
    storeId,
    storeName: store.name,
    orderDate,
    proposedAt: `${toYmd(proposed)} 17:30`,
    manager: '홍길동',
    status,
    respondedAt,
    items: lastWeekItems(storeId),
  };
}

export const INITIAL_PROPOSALS: Proposal[] = [
  seed(12, 1, '2026-12-16', '대기', null),
  seed(11, 2, '2026-12-16', '대기', null),
  seed(10, 3, '2026-12-16', '승인', '2026-12-15 19:12'),
  seed(9, 1, '2026-12-14', '승인', '2026-12-14 08:41'),
  seed(8, 4, '2026-12-14', '거절', null),
  seed(7, 1, '2026-12-11', '만료', null),
  seed(6, 2, '2026-12-11', '승인', '2026-12-11 08:55'),
  seed(5, 3, '2026-12-11', '만료', null),
  seed(4, 4, '2026-12-09', '승인', '2026-12-09 09:20'),
  seed(3, 1, '2026-12-09', '승인', '2026-12-09 08:12'),
  seed(2, 2, '2026-12-07', '승인', '2026-12-07 09:30'),
  seed(1, 1, '2026-12-07', '만료', null),
];

// ── 페이지네이션 ─────────────────────────────────────────────
// 백엔드(PageHelper)의 PageInfo 응답과 같은 모양. 나중에 axios로 바꾸면
// GET ...?page=1&size=5 응답(data)을 그대로 이 타입으로 받으면 됩니다.
export const PAGE_SIZE_OPTIONS = [5, 10, 15] as const;
export type PageSize = (typeof PAGE_SIZE_OPTIONS)[number];

export interface PageInfo<T> {
  list: T[];
  total: number; // 전체 건수 (count 쿼리 결과)
  pageNum: number; // 현재 페이지 (1부터)
  pageSize: number; // 한 페이지 건수
  pages: number; // 전체 페이지 수
  startRow: number; // 화면에 보이는 첫 행 번호 (1부터, 0건이면 0)
  endRow: number; // 화면에 보이는 마지막 행 번호
}

// 지금은 목업이라 화면에서 잘라서 PageInfo를 만듭니다.
// reasonable: true 처럼 범위를 벗어난 page는 1 ~ 마지막 페이지로 맞춥니다.
export function toPageInfo<T>(all: T[], page: number, size: number): PageInfo<T> {
  const total = all.length;
  const pages = Math.ceil(total / size);
  const pageNum = Math.min(Math.max(1, page), Math.max(1, pages));
  const offset = (pageNum - 1) * size;
  const list = all.slice(offset, offset + size);
  return {
    list,
    total,
    pageNum,
    pageSize: size,
    pages,
    startRow: list.length ? offset + 1 : 0,
    endRow: offset + list.length,
  };
}
