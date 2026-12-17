import {randomBytes} from 'node:crypto';
import {priceFor, totalStock, type Product} from '../../../shared/catalog';
import {computeDiscount, POS_PAYMENT_METHODS, type OrderPaymentMethod, type PosLowStockItem, type PosPaymentBreakdown, type PosRange, type PosSale, type PosSaleInput, type PosSummary, type PosTopProduct} from '../../../shared/pos';
import {shippingFor} from '../../../shared/pricing';
import {InsufficientTenderError, StockError, UnknownProductError, type Order, type OrderInput, type PosActor, type PosSalesFilter} from './types';

export const newOrderId = () => `BRK-${randomBytes(4).toString('hex').toUpperCase()}`;

export function newPosReceiptId() {
  const now = new Date();
  const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  return `POS-${ymd}-${randomBytes(2).toString('hex').toUpperCase()}`;
}

export const newAdjustmentId = () => `ADJ-${randomBytes(4).toString('hex').toUpperCase()}`;

// Merges repeated lines, checks stock, and prices the order from catalog data, so
// the shopper's own numbers are never trusted.
export function buildOrder(input: OrderInput, lookup: (id: string) => Product | undefined): Order {
  const merged = new Map<string, OrderInput['items'][number]>();
  for (const item of input.items) {
    const key = `${item.productId}|${item.size}`;
    const prev = merged.get(key);
    merged.set(key, prev ? {...prev, quantity: prev.quantity + item.quantity} : {...item});
  }
  const lines = [...merged.values()];

  const missing = lines.filter(l => !lookup(l.productId)).map(l => l.productId);
  if (missing.length) throw new UnknownProductError([...new Set(missing)]);

  const problems = lines.flatMap(l => {
    const available = lookup(l.productId)!.stock[l.size] ?? 0;
    return l.quantity > available ? [{productId: l.productId, size: l.size, requested: l.quantity, available}] : [];
  });
  if (problems.length) throw new StockError(problems);

  const items = lines.map(l => {
    const p = lookup(l.productId)!;
    const price = priceFor(p, l.size);
    return {productId: p.id, name: p.name, size: l.size, quantity: l.quantity, price, lineTotal: price * l.quantity};
  });
  const subtotal = items.reduce((n, i) => n + i.lineTotal, 0);
  const shippingFee = shippingFor(subtotal, input.shipping === 'ambil');
  return {
    id: newOrderId(),
    createdAt: new Date().toISOString(),
    status: 'test',
    customer: {
      name: input.name, phone: input.phone, email: input.email || null,
      address: input.shipping === 'kirim' ? input.address ?? null : null,
      city: input.shipping === 'kirim' ? input.city ?? null : null,
    },
    shipping: input.shipping,
    payment: input.payment,
    pickupLocation: input.shipping === 'ambil' ? input.pickupLocation || null : null,
    note: input.note || null,
    items, subtotal, shippingFee, total: subtotal + shippingFee,
  };
}

export function buildPosSale(input: PosSaleInput, actor: PosActor, lookup: (id: string) => Product | undefined): PosSale {
  const merged = new Map<string, PosSaleInput['items'][number]>();
  for (const item of input.items) {
    const key = `${item.productId}|${item.size}`;
    const prev = merged.get(key);
    merged.set(key, prev ? {...prev, quantity: prev.quantity + item.quantity} : {...item});
  }
  const lines = [...merged.values()];

  const missing = lines.filter(l => !lookup(l.productId)).map(l => l.productId);
  if (missing.length) throw new UnknownProductError([...new Set(missing)]);

  const problems = lines.flatMap(l => {
    const available = lookup(l.productId)!.stock[l.size] ?? 0;
    return l.quantity > available ? [{productId: l.productId, size: l.size, requested: l.quantity, available}] : [];
  });
  if (problems.length) throw new StockError(problems);

  const items = lines.map(l => {
    const p = lookup(l.productId)!;
    const price = priceFor(p, l.size);
    return {productId: p.id, name: p.name, size: l.size, quantity: l.quantity, price, lineTotal: price * l.quantity};
  });
  const subtotal = items.reduce((n, i) => n + i.lineTotal, 0);
  const discount = computeDiscount(subtotal, input.discountType, input.discountValue);
  const total = subtotal - discount;

  let amountTendered: number | null = null;
  let changeDue: number | null = null;
  if (input.payment === 'cash') {
    const tendered = input.amountTendered ?? 0;
    if (!Number.isInteger(tendered) || tendered < total) {
      throw new InsufficientTenderError(total, tendered);
    }
    amountTendered = tendered;
    changeDue = tendered - total;
  }

  return {
    id: newPosReceiptId(),
    createdAt: new Date().toISOString(),
    channel: 'pos',
    status: 'paid',
    customer: {
      name: input.customerName?.trim() || 'Tamu showroom',
      phone: input.customerPhone?.trim() || null,
      email: null,
      address: null,
      city: null,
    },
    shipping: 'ambil',
    payment: input.payment,
    paymentRef: input.paymentRef?.trim() || null,
    note: input.note?.trim() || null,
    items,
    subtotal,
    discount,
    discountReason: discount > 0 ? (input.discountReason?.trim() || null) : null,
    shippingFee: 0,
    total,
    amountTendered,
    changeDue,
    showroom: input.showroom,
    cashierId: actor.id,
    cashierName: actor.name,
    voidedAt: null,
    voidReason: null,
    voidedBy: null,
  };
}

export function orderToPosSale(order: Order): PosSale {
  return {
    id: order.id,
    createdAt: order.createdAt,
    channel: 'online',
    status: order.status,
    customer: {
      name: order.customer.name,
      phone: order.customer.phone || null,
      email: order.customer.email,
      address: order.customer.address,
      city: order.customer.city,
    },
    shipping: order.shipping,
    payment: order.payment,
    paymentRef: null,
    note: order.note,
    items: order.items,
    subtotal: order.subtotal,
    discount: 0,
    discountReason: null,
    shippingFee: order.shippingFee,
    total: order.total,
    amountTendered: null,
    changeDue: null,
    showroom: null,
    cashierId: null,
    cashierName: null,
    voidedAt: null,
    voidReason: null,
    voidedBy: null,
  };
}

export function rangeStartDate(range: PosRange = 'all'): Date | null {
  if (range === 'all') return null;
  if (range === 'today') {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return start;
  }
  const days = range === '7d' ? 7 : 30;
  return new Date(Date.now() - days * 86_400_000);
}

export function filterPosSales(sales: PosSale[], filter: PosSalesFilter = {}): PosSale[] {
  const start = rangeStartDate(filter.range ?? 'all');
  const q = filter.q?.trim().toLowerCase() ?? '';
  const filtered = sales.filter(s => {
    if (filter.channel && filter.channel !== 'all' && s.channel !== filter.channel) return false;
    if (filter.status && filter.status !== 'all' && s.status !== filter.status) return false;
    if (filter.showroom && filter.showroom !== 'all' && s.showroom !== filter.showroom) return false;
    if (start && new Date(s.createdAt) < start) return false;
    if (q) {
      const hay = [
        s.id,
        s.customer.name,
        s.customer.phone ?? '',
        s.cashierName ?? '',
        s.showroom ?? '',
        ...s.items.map(i => `${i.productId} ${i.name}`),
      ].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return filter.limit ? filtered.slice(0, filter.limit) : filtered;
}

export function computeSummaryFromSales(allSales: PosSale[], products: Product[], range: PosRange, showroom = 'all'): PosSummary {
  const start = rangeStartDate(range);
  const scoped = allSales.filter(s => {
    if (start && new Date(s.createdAt) < start) return false;
    if (showroom && showroom !== 'all' && s.showroom !== showroom) return false;
    return true;
  });

  let grossRevenue = 0;
  let discountTotal = 0;
  let netRevenue = 0;
  let paidCount = 0;
  let pendingOnlineCount = 0;
  let voidCount = 0;
  let piecesSold = 0;
  let cashDrawerTotal = 0;

  const payMap = new Map<OrderPaymentMethod, {count: number; total: number}>(
    POS_PAYMENT_METHODS.map(m => [m, {count: 0, total: 0}]),
  );
  const channelTotals = {
    pos: {count: 0, total: 0},
    online: {count: 0, total: 0},
  };
  const productMap = new Map<string, PosTopProduct>();

  for (const s of scoped) {
    if (s.status === 'void') {
      voidCount++;
      continue;
    }
    if (s.status === 'test') {
      pendingOnlineCount++;
      continue;
    }
    paidCount++;
    grossRevenue += s.total + s.discount;
    discountTotal += s.discount;
    netRevenue += s.total;
    if (s.payment === 'cash') cashDrawerTotal += s.total;

    const payEntry = payMap.get(s.payment) ?? {count: 0, total: 0};
    payEntry.count++;
    payEntry.total += s.total;
    payMap.set(s.payment, payEntry);

    channelTotals[s.channel].count++;
    channelTotals[s.channel].total += s.total;

    for (const item of s.items) {
      piecesSold += item.quantity;
      const prev = productMap.get(item.productId) ?? {productId: item.productId, name: item.name, quantity: 0, revenue: 0};
      prev.quantity += item.quantity;
      prev.revenue += item.lineTotal;
      productMap.set(item.productId, prev);
    }
  }

  const byPayment: PosPaymentBreakdown[] = [...payMap.entries()]
    .filter(([method, data]) => POS_PAYMENT_METHODS.includes(method as (typeof POS_PAYMENT_METHODS)[number]) || data.count > 0)
    .map(([payment, data]) => ({payment, count: data.count, total: data.total}));

  const topProducts = [...productMap.values()]
    .sort((a, b) => b.revenue - a.revenue || b.quantity - a.quantity)
    .slice(0, 8);

  const lowStock: PosLowStockItem[] = products
    .map(p => ({productId: p.id, name: p.name, totalStock: totalStock(p), sizes: p.stock}))
    .filter(p => p.totalStock <= 3 || Object.values(p.sizes).some(q => (q ?? 0) <= 1))
    .sort((a, b) => a.totalStock - b.totalStock || a.productId.localeCompare(b.productId))
    .slice(0, 12);

  return {
    range,
    showroom,
    grossRevenue,
    discountTotal,
    netRevenue,
    paidCount,
    pendingOnlineCount,
    voidCount,
    piecesSold,
    averageTicket: paidCount > 0 ? Math.round(netRevenue / paidCount) : 0,
    cashDrawerTotal,
    byPayment,
    byChannel: channelTotals,
    topProducts,
    lowStock,
  };
}
