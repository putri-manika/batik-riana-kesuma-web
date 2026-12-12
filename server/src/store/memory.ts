import {seedProducts, type Product} from '../../../shared/catalog';
import {buildOrder} from './order';
import type {ChatLog, Order, Store} from './types';

// In-memory store for local runs and tests. Data resets when the server restarts.
export function createMemoryStore(seed: Product[] = seedProducts): Store {
  const products = new Map(seed.map(p => [p.id, structuredClone(p)]));
  const orders = new Map<string, Order>();
  const chats: ChatLog[] = [];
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
      orders.set(order.id, order);
      return structuredClone(order);
    },
    async getOrder(id) { const o = orders.get(id); return o && structuredClone(o); },
    async saveChat(log) { chats.push(structuredClone(log)); },
    async ping() { return true; },
    async close() {},
  };
}
