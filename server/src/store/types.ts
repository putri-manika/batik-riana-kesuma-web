import type pg from 'pg';
import type {Product, Size} from '../../../shared/catalog';
import type {OrderStatus, PosRange, PosSale, PosSaleInput, PosSummary, StockAdjustment} from '../../../shared/pos';
import type {PickupLocationId} from '../../../shared/showrooms';

export type OrderInput = {
  name: string;
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  shipping: 'kirim' | 'ambil';
  payment: 'transfer' | 'cod';
  pickupLocation?: PickupLocationId | '' | null;
  note?: string;
  items: {productId: string; size: Size; quantity: number}[];
};

export type OrderLine = {productId: string; name: string; size: Size; quantity: number; price: number; lineTotal: number};

export type Order = {
  id: string;
  createdAt: string;
  status: OrderStatus;
  customer: {name: string; phone: string; email: string | null; address: string | null; city: string | null};
  shipping: OrderInput['shipping'];
  payment: OrderInput['payment'];
  pickupLocation: PickupLocationId | null;
  note: string | null;
  items: OrderLine[];
  subtotal: number;
  shippingFee: number;
  total: number;
};

export type PosActor = {
  id: string;
  name: string;
};

export type PosSalesFilter = {
  channel?: 'all' | 'pos' | 'online';
  status?: 'all' | 'paid' | 'test' | 'void';
  showroom?: string;
  q?: string;
  range?: PosRange;
  limit?: number;
};

// Thrown when a line asks for more than the stock left. The API answers 409.
export class StockError extends Error {
  constructor(public problems: {productId: string; size: Size; requested: number; available: number}[]) {
    super('Stok tidak cukup');
  }
}

export class UnknownProductError extends Error {
  constructor(public productIds: string[]) {
    super('Produk tidak ditemukan');
  }
}

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
  }
}

export class InsufficientTenderError extends Error {
  constructor(public total: number, public tendered: number) {
    super('Jumlah uang tunai kurang dari total transaksi.');
  }
}

export type ChatLog = {
  message: string;
  productId: string | null;
  lang: string;
  reply: string;
  productIds: string[];
  source: 'ai' | 'fallback';
  reason: string | null;
  intent: string | null;
};

export interface Store {
  kind: 'memory' | 'postgres';
  pool?: pg.Pool;
  listProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  createOrder(input: OrderInput): Promise<Order>;
  getOrder(id: string): Promise<Order | undefined>;
  listOrderTotalsByPhone(phone: string): Promise<number[]>;
  createPosSale(input: PosSaleInput, actor: PosActor): Promise<PosSale>;
  listPosSales(filter?: PosSalesFilter): Promise<PosSale[]>;
  getPosSale(id: string): Promise<PosSale | undefined>;
  voidPosSale(id: string, reason: string, actor: PosActor): Promise<PosSale | undefined>;
  completeOnlineOrder(id: string, paymentRef: string | undefined, actor: PosActor): Promise<PosSale | undefined>;
  adjustProductStock(productId: string, size: Size, quantity: number, reason: string, actor: PosActor): Promise<{product: Product; adjustment: StockAdjustment} | undefined>;
  listStockAdjustments(limit?: number): Promise<StockAdjustment[]>;
  getPosSummary(opts: {range: PosRange; showroom?: string}): Promise<PosSummary>;
  saveChat(log: ChatLog): Promise<void>;
  resetDemo?(): Promise<void>;
  ping(): Promise<boolean>;
  close(): Promise<void>;
}
