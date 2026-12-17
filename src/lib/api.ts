import axios, {isAxiosError} from 'axios';
import type {AssistantAnswer, Handoff} from '@shared/assistant';
import {answerFromCatalog} from '@shared/assistant';
import {priceFor, type Product, type Size} from '@shared/catalog';
import {loyaltySummary, type LoyaltySummary} from '@shared/loyalty';
import {shippingFor} from '@shared/pricing';
import type {PickupLocationId} from '@shared/showrooms';
import type {Locale} from '@/lib/i18n/locale';
import {saveOrder, savedOrdersFor} from '@/lib/orders';

// Express + Joi API (server/). In development Vite forwards /api to port 3000.
// TODO-UPDATE-COMMENT: the API base path is now /api/v1
// ---
// For a deployed site set VITE_API_URL, e.g. https://brk-api.onrender.com/api.
export const api = axios.create({baseURL: import.meta.env.VITE_API_URL ?? '/api/v1', timeout: 12_000});

export type CheckoutPayload = {
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  shipping: 'kirim' | 'ambil';
  payment: 'transfer' | 'cod';
  pickupLocation?: PickupLocationId;
  items: {productId: string; size: Size; quantity: number}[];
};

export type OrderLine = {productId: string; name: string; size: Size; quantity: number; price: number; lineTotal: number};
export type Order = {
  id: string;
  createdAt: string;
  status: 'test' | 'paid' | 'void';
  shipping: CheckoutPayload['shipping'];
  payment: CheckoutPayload['payment'];
  pickupLocation: PickupLocationId | null;
  items: OrderLine[];
  subtotal: number;
  shippingFee: number;
  total: number;
  // True when the API was down and the order exists only in this browser.
  local?: boolean;
};

// An answer from the API that the shopper should see, such as a field error or stock change.
export class ApiError extends Error {
  status: number;
  details: {field: string; message: string}[];
  constructor(message: string, status: number, details: {field: string; message: string}[] = []) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

// The request never got an HTTP answer: no network, server down, or timeout.
const unreachable = (err: unknown) => isAxiosError(err) && !err.response;

export function toApiError(err: unknown): ApiError {
  if (isAxiosError(err) && err.response) {
    const data = err.response.data as {message?: string; details?: {field: string; message: string}[]} | undefined;
    return new ApiError(data?.message ?? 'Server sedang bermasalah. Coba lagi sebentar.', err.response.status, data?.details ?? []);
  }
  return new ApiError('Tidak bisa terhubung ke server.', 0);
}

// Test checkout: the prototype has no real payment. When the API cannot be reached
// the order is priced in the browser so the demo still finishes, and marked local.
export async function placeTestOrder(payload: CheckoutPayload, lookup: (id: string) => Product | undefined): Promise<Order> {
  try {
    const res = await api.post<Order>('/orders', payload);
    saveOrder(res.data, payload.phone);
    return res.data;
  } catch (err) {
    if (!unreachable(err)) throw toApiError(err);
    const items = payload.items.flatMap(i => {
      const p = lookup(i.productId);
      return p ? [{productId: p.id, name: p.name, size: i.size, quantity: i.quantity, price: priceFor(p, i.size), lineTotal: priceFor(p, i.size) * i.quantity}] : [];
    });
    const subtotal = items.reduce((n, i) => n + i.lineTotal, 0);
    const shippingFee = shippingFor(subtotal, payload.shipping === 'ambil');
    const order: Order = {
      id: `BRK-${Date.now().toString(36).toUpperCase()}`, createdAt: new Date().toISOString(), status: 'test',
      shipping: payload.shipping, payment: payload.payment,
      pickupLocation: payload.shipping === 'ambil' ? payload.pickupLocation ?? null : null,
      items, subtotal, shippingFee, total: subtotal + shippingFee, local: true,
    };
    saveOrder(order, payload.phone);
    return order;
  }
}

export async function lookupOrder(id: string, phone: string): Promise<Order | null> {
  try {
    const res = await api.get<Order>(`/orders/${encodeURIComponent(id)}`, {params: {phone}});
    return res.data;
  } catch (err) {
    if (isAxiosError(err) && err.response?.status === 404) return null;
    if (!unreachable(err)) throw toApiError(err);
    const order = savedOrdersFor(phone).find(o => o.id === id);
    return order ? {...order, local: true} : null;
  }
}

export async function fetchLoyalty(phone: string): Promise<LoyaltySummary & {local?: boolean}> {
  try {
    const res = await api.get<LoyaltySummary>('/loyalty', {params: {phone}});
    return res.data;
  } catch (err) {
    if (!unreachable(err)) throw toApiError(err);
    return {...loyaltySummary(phone, savedOrdersFor(phone).filter(o => o.status !== 'void').map(o => o.total)), local: true};
  }
}

export type ChatReply = {
  text: string;
  products: Product[];
  followUps: string[];
  // 'ai': the AI service answered. 'fallback': the API used template answers.
  // 'offline': the API itself was down, so the browser answered from the catalog.
  source: 'ai' | 'fallback' | 'offline';
  reason?: string;
  slots?: Record<string, unknown>;
  handoff?: Handoff;
};

export function wakeAssistant() {
  api.get('/health').catch(() => {});
}

export async function askAssistant(message: string, opts: {productId?: string; slots: Record<string, unknown>; products: Product[]; lang: Locale; signal?: AbortSignal}): Promise<ChatReply> {
  try {
    const res = await api.post<ChatReply>('/chat', {message, lang: opts.lang, slots: opts.slots, ...(opts.productId ? {productId: opts.productId} : {})}, {signal: opts.signal});    return res.data;
  } catch (err) {
    if (opts.signal?.aborted) throw err;
    if (!unreachable(err)) throw toApiError(err);
    const product = opts.productId ? opts.products.find(p => p.id === opts.productId) : undefined;
    const a: AssistantAnswer = answerFromCatalog(message, opts.products, product, opts.slots);
    return {
      text: a.text,
      products: a.productIds.flatMap(id => opts.products.find(p => p.id === id) ?? []),
      followUps: a.followUps,
      slots: a.slots ?? {},
      source: 'offline',
      ...(a.handoff ? {handoff: a.handoff} : {}),
    };
  }
}
