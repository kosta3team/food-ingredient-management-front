// 발주 제안 API 호출. 서버 응답을 화면 타입(orderProposalData.ts)으로 바꿔서 돌려준다.
import { isAxiosError } from 'axios';
import api from '../../utils/api';
import type { PageResult } from '../../types/common';
import type {
  DraftItem,
  IngredientOption,
  LastWeekResult,
  Proposal,
  ProposalDetail,
  ProposalStatus,
  Store,
  StoreFilter,
} from './orderProposalData';

// ---------- 서버 응답 형태 ----------
interface ProposalListDTO {
  proposalId: number;
  orderDate: string;
  storeName: string;
  proposalSummary: string;
  totalPrice: number;
  proposalStatus: ProposalStatus;
  responseDeadline: string;
  respondedAt: string | null;
}

interface ProposalPageDTO {
  items: ProposalListDTO[];
  page: number;
  size: number;
  totalCount: number;
  totalPages: number;
}

interface ProposalInfoDTO {
  proposalId: number;
  storeName: string;
  proposalReason: string;
  orderDate: string;
  expectedStoreDate: string;
  proposalStatus: ProposalStatus;
  proposalAt: string;
  responseDeadline: string;
  managerName: string;
  totalPrice: number;
  items: {
    ingredientName: string;
    orderUnit: string;
    currentQuantity: number;
    proposalQuantity: number;
    supplyPrice: number;
    lastWeekOrderQuantity: number;
    lastWeekStockStatus: string | null;
  }[];
}

interface ItemOptionDTO {
  ingredientId: number;
  ingredientName: string;
  orderUnit: string;
  supplyPrice: number;
  currentQuantity: number;
  lastWeekOrderQuantity: number;
  lastWeekDisposalQuantity: number;
  lastWeekStockStatus: string | null;
  proposalQuantity: number;
}

// ---------- 변환 ----------
// 2026-12-16T10:00:00 → 2026-12-16 10:00
const toText = (dateTime: string) => dateTime.slice(0, 16).replace('T', ' ');

// 현재 수량 표시. DB의 잔여수량이 입고단위(판·박스)로 저장되어 있어 입고단위를 붙인다.
const toStock = (quantity: number, orderUnit: string) => `${quantity}${orderUnit}`;

// 지난주 발주가 없던 품목은 상태가 null
const toResult = (status: string | null, disposalQty?: number): LastWeekResult => {
  if (status === null) return { kind: '신규' };
  if (status === '통폐기') return { kind: '통폐기', qty: disposalQty };
  if (status === '품절') return { kind: '품절' };
  return { kind: '정상' };
};

const toProposal = (dto: ProposalListDTO): Proposal => ({
  id: dto.proposalId,
  storeName: dto.storeName,
  orderDate: dto.orderDate,
  summary: dto.proposalSummary,
  total: dto.totalPrice,
  status: dto.proposalStatus,
  deadline: toText(dto.responseDeadline),
  respondedAt: dto.respondedAt && toText(dto.respondedAt),
});

const toDetail = (dto: ProposalInfoDTO): ProposalDetail => ({
  id: dto.proposalId,
  storeName: dto.storeName,
  proposalReason: dto.proposalReason,
  orderDate: dto.orderDate,
  storeDate: dto.expectedStoreDate,
  status: dto.proposalStatus,
  proposedAt: toText(dto.proposalAt),
  deadline: toText(dto.responseDeadline),
  manager: dto.managerName,
  total: dto.totalPrice,
  items: dto.items.map((item) => ({
    name: item.ingredientName,
    unit: item.orderUnit,
    stock: toStock(item.currentQuantity, item.orderUnit),
    lastWeekQty: item.lastWeekOrderQuantity,
    result: toResult(item.lastWeekStockStatus),
    qty: item.proposalQuantity,
    price: item.supplyPrice,
  })),
});

const toDraftItem = (dto: ItemOptionDTO): DraftItem => ({
  ingredientId: dto.ingredientId,
  name: dto.ingredientName,
  unit: dto.orderUnit,
  stock: toStock(dto.currentQuantity, dto.orderUnit),
  lastWeekQty: dto.lastWeekOrderQuantity,
  result: toResult(dto.lastWeekStockStatus, dto.lastWeekDisposalQuantity),
  qty: dto.lastWeekStockStatus === null ? 1 : dto.proposalQuantity, // 신규 품목은 1부터
  price: dto.supplyPrice,
});

// 서버가 보낸 안내 문구({ message })가 있으면 그대로, 없으면 기본 문구
export const errorMessage = (error: unknown, fallback: string): string =>
  (isAxiosError(error) && error.response?.data?.message) || fallback;

// ---------- 본사 ----------
export const getHqProposals = (): Promise<Proposal[]> =>
  api.get<ProposalListDTO[]>('/api/v1/hq/orderProposalList').then((res) => res.data.map(toProposal));

export const getHqProposal = (proposalId: number): Promise<ProposalDetail> =>
  api.get<ProposalInfoDTO>(`/api/v1/hq/orderProposal/${proposalId}`).then((res) => toDetail(res.data));

export const cancelProposal = (proposalId: number) => api.patch(`/api/v1/hq/orderProposal/cancel/${proposalId}`);

// 등록 화면: 담당 직영점
export const getMyStores = (): Promise<Store[]> =>
  api
    .get<{ storeId: number; storeName: string }[]>('/api/v1/hq/orderProposal/stores')
    .then((res) => res.data.map((s) => ({ id: s.storeId, name: s.storeName })));

// 등록 화면: 품목 선택용 식재료
export const getIngredients = (): Promise<IngredientOption[]> =>
  api
    .get<{ ingredientId: number; ingredientName: string }[]>('/api/v1/hq/orderProposal/ingredients')
    .then((res) => res.data.map((i) => ({ id: i.ingredientId, name: i.ingredientName })));

// 등록 화면: 지난주 같은 요일 발주로 품목 채우기
export const getLastWeekItems = (storeId: number, orderDate: string): Promise<DraftItem[]> =>
  api
    .get<ItemOptionDTO[]>('/api/v1/hq/orderProposal/lastWeekItems', { params: { storeId, orderDate } })
    .then((res) => res.data.map(toDraftItem));

// 등록 화면: 품목 하나 선택
export const getItem = (storeId: number, orderDate: string, ingredientId: number): Promise<DraftItem> =>
  api
    .get<ItemOptionDTO>(`/api/v1/hq/orderProposal/items/${ingredientId}`, { params: { storeId, orderDate } })
    .then((res) => toDraftItem(res.data));

export const addProposal = (storeId: number, orderDate: string, proposalReason: string, items: DraftItem[]) =>
  api.post('/api/v1/hq/orderProposal', {
    storeId,
    orderDate,
    proposalReason,
    items: items.map((i) => ({ ingredientId: i.ingredientId, proposalQuantity: i.qty })),
  });

// ---------- 직영점 ----------
export const getStoreProposals = (
  filter: StoreFilter,
  sortType: string,
  page: number,
  size: number,
): Promise<PageResult<Proposal>> =>
  api
    .get<ProposalPageDTO>('/api/v1/store/orderProposalList', {
      // 값이 없는 조건(undefined)은 보내지 않는다
      params: {
        startDate: filter.from || undefined,
        endDate: filter.to || undefined,
        proposalStatus: filter.status === '전체' ? undefined : filter.status,
        proposalId: filter.proposalId || undefined,
        sortType,
        page,
        size,
      },
    })
    .then(({ data }) => {
      const offset = (data.page - 1) * data.size;
      return {
        list: data.items.map(toProposal),
        total: data.totalCount,
        pageNum: data.page,
        pages: data.totalPages,
        startRow: data.items.length ? offset + 1 : 0,
        endRow: offset + data.items.length,
      };
    });

export const getPendingCount = (): Promise<number> =>
  api.get<number>('/api/v1/store/orderProposalPendingCount').then((res) => res.data);

export const getStoreProposal = (proposalId: number): Promise<ProposalDetail> =>
  api.get<ProposalInfoDTO>(`/api/v1/store/orderProposal/${proposalId}`).then((res) => toDetail(res.data));

export const approveProposal = (proposalId: number) => api.patch(`/api/v1/store/orderProposal/approve/${proposalId}`);
