import type {Product, Size} from '../../../shared/catalog';

export type OrderInput = {
  name: string;
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  shipping: 'kirim' | 'ambil';
  payment: 'transfer' | 'cod';
  note?: string;
  items: {productId: string; size: Size; quantity: number}[];
};

export type OrderLine = {productId: string; name: string; size: Size; quantity: number; price: number; lineTotal: number};

export type Order = {
  id: string;
  createdAt: string;
  status: 'test';
  customer: {name: string; phone: string; email: string | null; address: string | null; city: string | null};
  shipping: OrderInput['shipping'];
  payment: OrderInput['payment'];
  note: string | null;
  items: OrderLine[];
  subtotal: number;
  shippingFee: number;
  total: number;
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
  listProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  createOrder(input: OrderInput): Promise<Order>;
  getOrder(id: string): Promise<Order | undefined>;
  saveChat(log: ChatLog): Promise<void>;
  ping(): Promise<boolean>;
  close(): Promise<void>;
}
