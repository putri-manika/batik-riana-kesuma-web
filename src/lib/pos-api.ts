import axios from 'axios';
import type {Product, Size} from '@shared/catalog';
import type {PosRange, PosSale, PosSaleInput, PosSummary, PosUser, ShowroomName, StaffMember, StaffRole, StockAdjustment} from '@shared/pos';
import {toApiError} from './api';

export const posApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api/v1',
  timeout: 12_000,
  withCredentials: true,
});

export type PosConfig = {
  needsSetup: boolean;
  demoAvailable: boolean;
  showrooms: readonly ShowroomName[];
};

export type PosSalesQuery = {
  channel?: 'all' | 'pos' | 'online';
  status?: 'all' | 'paid' | 'test' | 'void';
  showroom?: string;
  q?: string;
  range?: PosRange;
  limit?: number;
};

async function run<T>(fn: () => Promise<{data: T}>): Promise<T> {
  try {
    const res = await fn();
    return res.data;
  } catch (err) {
    throw toApiError(err);
  }
}

export const getPosConfig = () => run(() => posApi.get<PosConfig>('/pos/config'));

export const bootstrapPosOwner = (payload: {name: string; email: string; password: string; showroom: ShowroomName}) =>
  run(() => posApi.post<{user: StaffMember}>('/pos/bootstrap', payload));

export const getPosMe = () => run(() => posApi.get<{user: PosUser}>('/pos/me'));

export const createPosSale = (payload: PosSaleInput) =>
  run(() => posApi.post<PosSale>('/pos/sales', payload));

export const listPosSales = (params: PosSalesQuery = {}) =>
  run(() => posApi.get<{total: number; items: PosSale[]}>('/pos/sales', {params}));

export const getPosSale = (id: string) =>
  run(() => posApi.get<PosSale>(`/pos/sales/${encodeURIComponent(id)}`));

export const voidPosSale = (id: string, reason: string) =>
  run(() => posApi.post<PosSale>(`/pos/sales/${encodeURIComponent(id)}/void`, {reason}));

export const completeOnlineOrder = (id: string, paymentRef?: string) =>
  run(() => posApi.post<PosSale>(`/pos/sales/${encodeURIComponent(id)}/complete`, {paymentRef: paymentRef ?? ''}));

export const adjustProductStock = (productId: string, payload: {size: Size; quantity: number; reason: string}) =>
  run(() => posApi.patch<{product: Product; adjustment: StockAdjustment}>(`/pos/products/${encodeURIComponent(productId)}/stock`, payload));

export const listStockAdjustments = () =>
  run(() => posApi.get<{items: StockAdjustment[]}>('/pos/stock-adjustments'));

export const getPosSummary = (params: {range: PosRange; showroom?: string}) =>
  run(() => posApi.get<PosSummary>('/pos/summary', {params}));

export const listStaff = () =>
  run(() => posApi.get<{items: StaffMember[]}>('/pos/staff'));

export const createStaff = (payload: {name: string; email: string; password: string; role: StaffRole; showroom: ShowroomName}) =>
  run(() => posApi.post<{user: StaffMember}>('/pos/staff', payload));

export const updateStaff = (id: string, payload: {role?: StaffRole; showroom?: ShowroomName}) =>
  run(() => posApi.patch<{user: StaffMember}>(`/pos/staff/${encodeURIComponent(id)}`, payload));

export const deleteStaff = (id: string) =>
  run(() => posApi.delete<{deleted: boolean}>(`/pos/staff/${encodeURIComponent(id)}`));

export const resetPosDemo = () =>
  run(() => posApi.post<{reset: boolean}>('/pos/demo/reset'));
