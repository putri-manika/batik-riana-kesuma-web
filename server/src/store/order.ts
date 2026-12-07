import {randomBytes} from 'node:crypto';
import type {Product} from '../../../shared/catalog';
import {shippingFor} from '../../../shared/pricing';
import {StockError, UnknownProductError, type Order, type OrderInput} from './types';

export const newOrderId = () => `BRK-${randomBytes(4).toString('hex').toUpperCase()}`;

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
    return {productId: p.id, name: p.name, size: l.size, quantity: l.quantity, price: p.price, lineTotal: p.price * l.quantity};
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
    note: input.note || null,
    items, subtotal, shippingFee, total: subtotal + shippingFee,
  };
}
