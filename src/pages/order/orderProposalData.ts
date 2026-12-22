// 발주 제안 화면용 타입 · 계산 · 표시 함수 (서버 호출은 orderProposalApi.ts)

export type ProposalStatus = '대기' | '승인' | '만료' | '취소';

// 지난주 같은 요일 발주의 결과
export type LastWeekResult =
  | { kind: '정상' }
  | { kind: '통폐기'; qty?: number } // 입고단위 수량 (저장된 제안에는 수량이 없음)
  | { kind: '품절' }
  | { kind: '신규' }; // 지난주 발주 없음 (본사가 직접 추가)

export interface Store {
  id: number;
  name: string;
}

// 품목 선택 목록
export interface IngredientOption {
  id: number;
  name: string;
}

export interface ProposalItem {
  name: string;
  unit: string; // 입고단위
  stock: string; // 현재 수량 (표시용)
  lastWeekQty: number; // 지난주 발주량 (입고단위)
  result: LastWeekResult;
  qty: number; // 제안 수량 (입고단위)
  price: number; // 공급가액(단가)
}

// 등록 화면에서 고르는 품목
export interface DraftItem extends ProposalItem {
  ingredientId: number;
}

// 목록 한 줄
export interface Proposal {
  id: number; // 제안번호 (proposal_id 숫자 그대로)
  storeName: string;
  orderDate: string; // YYYY-MM-DD
  summary: string; // 제안요약 (예: 계란 외 3건)
  total: number;
  status: ProposalStatus;
  deadline: string; // YYYY-MM-DD HH:mm
  respondedAt: string | null; // YYYY-MM-DD HH:mm
}

// 상세
export interface ProposalDetail {
  id: number;
  storeName: string;
  proposalReason: string;
  orderDate: string;
  storeDate: string; // 입고예정일
  status: ProposalStatus;
  proposedAt: string;
  deadline: string;
  manager: string; // 제안한 본사 직원
  total: number;
  items: ProposalItem[];
}

// 직영점 목록 조회 조건
export interface StoreFilter {
  from: string;
  to: string;
  status: '전체' | ProposalStatus;
  proposalId: string; // 제안번호 입력값 (숫자)
}

export const STATUSES: ProposalStatus[] = ['대기', '승인', '만료', '취소'];

// 제안 사유: 화면에서 고정값으로 보냄 (DB order_proposals.proposal_reason, VARCHAR 30)
export const PROPOSAL_REASON = '지난주 발주·폐기 기준';

// ---------- 계산 · 표시 ----------
export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
export const itemsTotal = (items: ProposalItem[]) => items.reduce((sum, i) => sum + i.qty * i.price, 0);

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

// ── 페이지네이션 ─────────────────────────────────────────────
// 백엔드(PageHelper)의 PageInfo 응답과 같은 모양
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

// 본사 목록은 전체를 받아 화면에서 필터하므로, 잘라서 PageInfo를 만듭니다.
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
