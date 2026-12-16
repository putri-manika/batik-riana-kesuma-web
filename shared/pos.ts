import type {Size} from './catalog';
import {formatRupiah} from './format';

export const SHOWROOMS = [
  'Solo - Kepatihan',
  'Jakarta - Plaza Indonesia',
  'Surabaya - Tunjungan Plaza',
  'Tangerang - Bintaro Jaya',
] as const;

export type ShowroomName = (typeof SHOWROOMS)[number];

export const POS_PAYMENT_METHODS = ['cash', 'qris', 'card', 'transfer'] as const;
export type PosPaymentMethod = (typeof POS_PAYMENT_METHODS)[number];
export type OrderPaymentMethod = PosPaymentMethod | 'cod';

export type StaffRole = 'owner' | 'cashier';
export type OrderChannel = 'online' | 'pos';
export type OrderStatus = 'test' | 'paid' | 'void';
export type DiscountType = 'none' | 'amount' | 'percent';
export type PosRange = 'today' | '7d' | '30d' | 'all';

export type PosUser = {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  showroom: string;
};

export type StaffMember = PosUser & {
  createdAt: string;
};

export type PosLineItem = {
  productId: string;
  name: string;
  size: Size;
  quantity: number;
  price: number;
  lineTotal: number;
};

export type PosSale = {
  id: string;
  createdAt: string;
  channel: OrderChannel;
  status: OrderStatus;
  customer: {
    name: string;
    phone: string | null;
    email: string | null;
    address: string | null;
    city: string | null;
  };
  shipping: 'kirim' | 'ambil';
  payment: OrderPaymentMethod;
  paymentRef: string | null;
  note: string | null;
  items: PosLineItem[];
  subtotal: number;
  discount: number;
  discountReason: string | null;
  shippingFee: number;
  total: number;
  amountTendered: number | null;
  changeDue: number | null;
  showroom: string | null;
  cashierId: string | null;
  cashierName: string | null;
  voidedAt: string | null;
  voidReason: string | null;
  voidedBy: string | null;
};

export type PosSaleInput = {
  items: {productId: string; size: Size; quantity: number}[];
  payment: PosPaymentMethod;
  discountType: DiscountType;
  discountValue: number;
  discountReason?: string;
  amountTendered?: number;
  paymentRef?: string;
  customerName?: string;
  customerPhone?: string;
  showroom: ShowroomName;
  note?: string;
};

export type StockAdjustment = {
  id: string;
  createdAt: string;
  productId: string;
  productName: string;
  size: Size;
  previous: number;
  quantity: number;
  delta: number;
  reason: string;
  actorId: string;
  actorName: string;
};

export type PosPaymentBreakdown = {
  payment: OrderPaymentMethod;
  count: number;
  total: number;
};

export type PosTopProduct = {
  productId: string;
  name: string;
  quantity: number;
  revenue: number;
};

export type PosLowStockItem = {
  productId: string;
  name: string;
  totalStock: number;
  sizes: Partial<Record<Size, number>>;
};

export type PosSummary = {
  range: PosRange;
  showroom: string;
  grossRevenue: number;
  discountTotal: number;
  netRevenue: number;
  paidCount: number;
  pendingOnlineCount: number;
  voidCount: number;
  piecesSold: number;
  averageTicket: number;
  cashDrawerTotal: number;
  byPayment: PosPaymentBreakdown[];
  byChannel: {
    pos: {count: number; total: number};
    online: {count: number; total: number};
  };
  topProducts: PosTopProduct[];
  lowStock: PosLowStockItem[];
};

export type HeldOrder = {
  id: string;
  createdAt: string;
  label: string;
  showroom: string;
  items: {productId: string; size: Size; quantity: number}[];
  discountType: DiscountType;
  discountValue: number;
  discountReason: string;
  customerName: string;
  customerPhone: string;
  note: string;
};

export function computeDiscount(subtotal: number, type: DiscountType, value: number): number {
  if (subtotal <= 0 || type === 'none' || !Number.isFinite(value) || value <= 0) return 0;
  if (type === 'percent') {
    const pct = Math.min(100, Math.max(0, value));
    return Math.min(subtotal, Math.max(0, Math.round((subtotal * pct) / 100)));
  }
  return Math.min(subtotal, Math.max(0, Math.round(value)));
}

export function suggestedCashAmounts(total: number): number[] {
  if (!Number.isFinite(total) || total <= 0) return [0];
  const rounded = Math.ceil(total);
  const steps = rounded < 100_000
    ? [10_000, 20_000, 50_000, 100_000]
    : [50_000, 100_000, 500_000, 1_000_000];
  const seen = new Set<number>([rounded]);
  for (const step of steps) {
    const next = Math.ceil(rounded / step) * step;
    if (next >= rounded) seen.add(next);
    if (seen.size >= 4) break;
  }
  return [...seen].sort((a, b) => a - b).slice(0, 4);
}

const paymentLabels: Record<OrderPaymentMethod, string> = {
  cash: 'Tunai',
  qris: 'QRIS',
  card: 'Kartu / EDC',
  transfer: 'Transfer bank',
  cod: 'Bayar di tempat',
};

export function formatPosReceiptText(sale: PosSale): string {
  const date = new Date(sale.createdAt).toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const lines = [
    'Batik Riana Kesuma',
    sale.showroom ?? 'Showroom',
    `Struk: ${sale.id}`,
    `Tanggal: ${date}`,
  ];
  if (sale.customer.name && sale.customer.name !== 'Tamu showroom') {
    lines.push(`Pelanggan: ${sale.customer.name}`);
  }
  lines.push('---');
  for (const item of sale.items) {
    lines.push(`- ${item.quantity}x ${item.name} (${item.size}): ${formatRupiah(item.lineTotal)}`);
  }
  lines.push('---');
  if (sale.discount > 0 || sale.shippingFee > 0) {
    lines.push(`Subtotal: ${formatRupiah(sale.subtotal)}`);
  }
  if (sale.discount > 0) {
    lines.push(`Diskon: -${formatRupiah(sale.discount)}`);
  }
  if (sale.shippingFee > 0) {
    lines.push(`Ongkir: ${formatRupiah(sale.shippingFee)}`);
  }
  lines.push(`Total: ${formatRupiah(sale.total)}`);
  lines.push(`Pembayaran: ${paymentLabels[sale.payment]}`);
  if (sale.payment === 'cash' && sale.amountTendered !== null && sale.changeDue !== null) {
    lines.push(`Diterima: ${formatRupiah(sale.amountTendered)}`);
    lines.push(`Kembalian: ${formatRupiah(sale.changeDue)}`);
  }
  lines.push('Terima kasih telah berbelanja di Batik Riana Kesuma.');
  return lines.join('\n');
}
