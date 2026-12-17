import {seedProducts, type Product} from '../../../shared/catalog';
import {normalizePhone} from '../../../shared/loyalty';
import type {PosSale, StockAdjustment} from '../../../shared/pos';
import {createDemoAdjustments, createDemoSales} from './demo-seed';
import {buildOrder, buildPosSale, computeSummaryFromSales, filterPosSales, newAdjustmentId, orderToPosSale} from './order';
import {ConflictError, type ChatLog, type Order, type Store} from './types';

function toPublicOrder(s: PosSale, pickupLocation: Order['pickupLocation']): Order {
  return {
    id: s.id,
    createdAt: s.createdAt,
    status: s.status,
    customer: {
      name: s.customer.name,
      phone: s.customer.phone ?? '',
      email: s.customer.email,
      address: s.customer.address,
      city: s.customer.city,
    },
    shipping: s.shipping,
    payment: s.payment as Order['payment'],
    pickupLocation,
    note: s.note,
    items: s.items,
    subtotal: s.subtotal,
    shippingFee: s.shippingFee,
    total: s.total,
  };
}

// In-memory store for local runs and tests. Data resets when the server restarts.
export function createMemoryStore(seed: Product[] = seedProducts, opts: {seedDemo?: boolean} = {}): Store {
  const products = new Map<string, Product>();
  const sales = new Map<string, PosSale>();
  const pickups = new Map<string, Order['pickupLocation']>();
  const adjustments: StockAdjustment[] = [];
  const chats: ChatLog[] = [];

  const populate = () => {
    products.clear();
    sales.clear();
    pickups.clear();
    adjustments.length = 0;
    for (const p of seed) {
      products.set(p.id, structuredClone(p));
    }
    if (opts.seedDemo) {
      for (const s of createDemoSales(seed)) {
        sales.set(s.id, s);
      }
      pickups.set('BRK-DEMO0001', 'solo');
      adjustments.push(...createDemoAdjustments(seed));
    }
  };

  populate();

  return {
    kind: 'memory',
    async listProducts() { return [...products.values()].map(p => structuredClone(p)); },
    async getProduct(id) { const p = products.get(id); return p && structuredClone(p); },
    async createOrder(input) {
      const order = buildOrder(input, id => products.get(id));
      for (const item of order.items) {
        const p = products.get(item.productId)!;
        p.stock[item.size] = (p.stock[item.size] ?? 0) - item.quantity;
      }
      sales.set(order.id, orderToPosSale(order));
      pickups.set(order.id, order.pickupLocation);
      return structuredClone(order);
    },
    async getOrder(id) {
      const s = sales.get(id);
      return s && structuredClone(toPublicOrder(s, pickups.get(id) ?? null));
    },
    async listOrderTotalsByPhone(phone) {
      const wanted = normalizePhone(phone);
      return [...sales.values()]
        .filter(s => s.status !== 'void' && s.customer.phone && normalizePhone(s.customer.phone) === wanted)
        .map(s => s.total);
    },
    async createPosSale(input, actor) {
      const sale = buildPosSale(input, actor, id => products.get(id));
      for (const item of sale.items) {
        const p = products.get(item.productId)!;
        p.stock[item.size] = (p.stock[item.size] ?? 0) - item.quantity;
      }
      sales.set(sale.id, sale);
      return structuredClone(sale);
    },
    async listPosSales(filter) {
      const list = filterPosSales([...sales.values()], filter);
      return list.map(s => structuredClone(s));
    },
    async getPosSale(id) {
      const s = sales.get(id);
      return s && structuredClone(s);
    },
    async voidPosSale(id, reason, actor) {
      const s = sales.get(id);
      if (!s) return undefined;
      if (s.status === 'void') throw new ConflictError('Transaksi ini sudah dibatalkan.');
      for (const item of s.items) {
        const p = products.get(item.productId);
        if (p) p.stock[item.size] = (p.stock[item.size] ?? 0) + item.quantity;
      }
      s.status = 'void';
      s.voidedAt = new Date().toISOString();
      s.voidReason = reason.trim();
      s.voidedBy = actor.name;
      return structuredClone(s);
    },
    async completeOnlineOrder(id, paymentRef, actor) {
      const s = sales.get(id);
      if (!s) return undefined;
      if (s.status !== 'test') throw new ConflictError('Pesanan ini sudah diproses.');
      s.status = 'paid';
      if (paymentRef?.trim()) s.paymentRef = paymentRef.trim();
      s.cashierId = actor.id;
      s.cashierName = actor.name;
      return structuredClone(s);
    },
    async adjustProductStock(productId, size, quantity, reason, actor) {
      const p = products.get(productId);
      if (!p) return undefined;
      const previous = p.stock[size] ?? 0;
      p.stock[size] = quantity;
      const adjustment: StockAdjustment = {
        id: newAdjustmentId(),
        createdAt: new Date().toISOString(),
        productId: p.id,
        productName: p.name,
        size,
        previous,
        quantity,
        delta: quantity - previous,
        reason: reason.trim(),
        actorId: actor.id,
        actorName: actor.name,
      };
      adjustments.unshift(adjustment);
      return {product: structuredClone(p), adjustment: structuredClone(adjustment)};
    },
    async listStockAdjustments(limit = 100) {
      return adjustments.slice(0, limit).map(a => structuredClone(a));
    },
    async getPosSummary({range, showroom}) {
      return computeSummaryFromSales([...sales.values()], [...products.values()], range, showroom ?? 'all');
    },
    async saveChat(log) { chats.push(structuredClone(log)); },
    async resetDemo() {
      populate();
    },
    async ping() { return true; },
    async close() {},
  };
}
