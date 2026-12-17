import pg from 'pg';
import {seedProducts, type Product, type Size} from '../../../shared/catalog';
import {normalizePhone} from '../../../shared/loyalty';
import type {OrderChannel, OrderPaymentMethod, OrderStatus, PosSale, StockAdjustment} from '../../../shared/pos';
import {createDemoAdjustments, createDemoSales} from './demo-seed';
import {buildOrder, buildPosSale, computeSummaryFromSales, newAdjustmentId, rangeStartDate} from './order';
import {ConflictError, type Order, type Store} from './types';

type ProductRow = {
  id: string; name: string; category: Product['category']; technique: Product['technique'] | null;
  colours: string[]; occasions: Product['occasions']; price: number; material: string | null;
  size_chart: Product['sizeChart'] | null; preorder: boolean;
  stock: Record<string, number> | null;
};

type OrderRow = {
  id: string;
  created_at: Date | string;
  channel: OrderChannel | null;
  status: OrderStatus;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  shipping: 'kirim' | 'ambil';
  payment: OrderPaymentMethod;
  payment_ref: string | null;
  note: string | null;
  subtotal: number;
  discount: number | null;
  discount_reason: string | null;
  shipping_fee: number;
  total: number;
  amount_tendered: number | null;
  change_due: number | null;
  showroom: string | null;
  cashier_id: string | null;
  cashier_name: string | null;
  voided_at: Date | string | null;
  void_reason: string | null;
  voided_by: string | null;
  pickup_location: Order['pickupLocation'];
};

type OrderItemRow = {
  order_id: string;
  product_id: string;
  name: string;
  size: string;
  quantity: number;
  price: number;
  line_total: number;
};

type AdjustmentRow = {
  id: string;
  created_at: Date | string;
  product_id: string;
  product_name: string;
  size: string;
  previous: number;
  quantity: number;
  delta: number;
  reason: string;
  actor_id: string;
  actor_name: string;
};

const PRODUCT_SQL = `
  SELECT p.*, (SELECT json_object_agg(s.size, s.quantity) FROM product_stock s WHERE s.product_id = p.id) AS stock
  FROM products p`;

const seedById = new Map(seedProducts.map(p => [p.id, p]));

function toProduct(r: ProductRow): Product {
  return {
    ...seedById.get(r.id), id: r.id, name: r.name, category: r.category, ...(r.technique ? {technique: r.technique} : {}),
    colours: r.colours, occasions: r.occasions, price: r.price,
    stock: (r.stock ?? {}) as Product['stock'],
    ...(r.material ? {material: r.material} : {}), ...(r.size_chart ? {sizeChart: r.size_chart} : {}), preorder: r.preorder,
  };
}

function toPosSale(o: OrderRow, itemRows: OrderItemRow[]): PosSale {
  return {
    id: o.id,
    createdAt: new Date(o.created_at).toISOString(),
    channel: o.channel ?? 'online',
    status: o.status,
    customer: {
      name: o.name,
      phone: o.phone || null,
      email: o.email,
      address: o.address,
      city: o.city,
    },
    shipping: o.shipping,
    payment: o.payment,
    paymentRef: o.payment_ref,
    note: o.note,
    items: itemRows.map(i => ({
      productId: i.product_id,
      name: i.name,
      size: i.size as Size,
      quantity: i.quantity,
      price: i.price,
      lineTotal: i.line_total,
    })),
    subtotal: o.subtotal,
    discount: o.discount ?? 0,
    discountReason: o.discount_reason,
    shippingFee: o.shipping_fee,
    total: o.total,
    amountTendered: o.amount_tendered,
    changeDue: o.change_due,
    showroom: o.showroom,
    cashierId: o.cashier_id,
    cashierName: o.cashier_name,
    voidedAt: o.voided_at ? new Date(o.voided_at).toISOString() : null,
    voidReason: o.void_reason,
    voidedBy: o.voided_by,
  };
}

// Postgres store. Point DATABASE_URL at Neon (with ?sslmode=require) or a local server.
export function createPostgresStore(connectionString: string): Store & {pool: pg.Pool} {
  const pool = new pg.Pool({connectionString, max: 5, connectionTimeoutMillis: 5_000});

  const getProduct = async (id: string, client: pg.Pool | pg.PoolClient = pool) => {
    const {rows} = await client.query<ProductRow>(`${PRODUCT_SQL} WHERE p.id = $1`, [id]);
    return rows[0] && toProduct(rows[0]);
  };

  const loadSalesWithItems = async (orders: OrderRow[], client: pg.Pool | pg.PoolClient = pool): Promise<PosSale[]> => {
    if (!orders.length) return [];
    const ids = orders.map(o => o.id);
    const {rows: itemRows} = await client.query<OrderItemRow>(
      'SELECT * FROM order_items WHERE order_id = ANY($1) ORDER BY name, size',
      [ids],
    );
    const byOrder = new Map<string, OrderItemRow[]>();
    for (const row of itemRows) {
      const arr = byOrder.get(row.order_id);
      if (arr) arr.push(row);
      else byOrder.set(row.order_id, [row]);
    }
    return orders.map(o => toPosSale(o, byOrder.get(o.id) ?? []));
  };

  return {
    kind: 'postgres',
    pool,
    async listProducts() {
      const {rows} = await pool.query<ProductRow>(`${PRODUCT_SQL} ORDER BY p.sort_order`);
      return rows.map(toProduct);
    },
    getProduct: id => getProduct(id),
    async createOrder(input) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const ids = [...new Set(input.items.map(i => i.productId))];
        // Lock the stock rows so two checkouts cannot sell the same last piece.
        await client.query('SELECT 1 FROM product_stock WHERE product_id = ANY($1) FOR UPDATE', [ids]);
        const {rows} = await client.query<ProductRow>(`${PRODUCT_SQL} WHERE p.id = ANY($1)`, [ids]);
        const byId = new Map(rows.map(r => [r.id, toProduct(r)]));
        const order = buildOrder(input, id => byId.get(id));
        const c = order.customer;
        await client.query(
          `INSERT INTO orders (id, created_at, channel, status, name, phone, email, address, city, shipping, payment, note, subtotal, discount, shipping_fee, total, pickup_location)
           VALUES ($1,$2,'online',$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,0,$13,$14,$15)`,
          [order.id, order.createdAt, order.status, c.name, c.phone, c.email, c.address, c.city, order.shipping, order.payment, order.note, order.subtotal, order.shippingFee, order.total, order.pickupLocation],
        );
        for (const i of order.items) {
          await client.query(
            'INSERT INTO order_items (order_id, product_id, name, size, quantity, price, line_total) VALUES ($1,$2,$3,$4,$5,$6,$7)',
            [order.id, i.productId, i.name, i.size, i.quantity, i.price, i.lineTotal],
          );
          await client.query('UPDATE product_stock SET quantity = quantity - $3 WHERE product_id = $1 AND size = $2', [i.productId, i.size, i.quantity]);
        }
        await client.query('COMMIT');
        return order;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
    async getOrder(id) {
      const {rows} = await pool.query<OrderRow>('SELECT * FROM orders WHERE id = $1', [id]);
      const o = rows[0];
      if (!o) return undefined;
      const items = await pool.query<OrderItemRow>('SELECT * FROM order_items WHERE order_id = $1 ORDER BY name, size', [id]);
      const order: Order = {
        id: o.id, createdAt: new Date(o.created_at).toISOString(), status: o.status,
        customer: {name: o.name, phone: o.phone ?? '', email: o.email, address: o.address, city: o.city},
        shipping: o.shipping, payment: o.payment as Order['payment'], pickupLocation: o.pickup_location, note: o.note,
        items: items.rows.map(i => ({productId: i.product_id, name: i.name, size: i.size as Size, quantity: i.quantity, price: i.price, lineTotal: i.line_total})),
        subtotal: o.subtotal, shippingFee: o.shipping_fee, total: o.total,
      };
      return order;
    },
    async listOrderTotalsByPhone(phone) {
      const {rows} = await pool.query<{total: number}>(
        `SELECT total FROM orders WHERE status <> 'void' AND regexp_replace(phone, '^\\+62', '0') = $1`,
        [normalizePhone(phone)],
      );
      return rows.map(r => r.total);
    },
    async createPosSale(input, actor) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const ids = [...new Set(input.items.map(i => i.productId))];
        await client.query('SELECT 1 FROM product_stock WHERE product_id = ANY($1) FOR UPDATE', [ids]);
        const {rows} = await client.query<ProductRow>(`${PRODUCT_SQL} WHERE p.id = ANY($1)`, [ids]);
        const byId = new Map(rows.map(r => [r.id, toProduct(r)]));
        const sale = buildPosSale(input, actor, id => byId.get(id));
        const c = sale.customer;
        await client.query(
          `INSERT INTO orders (
             id, created_at, channel, status, name, phone, email, address, city,
             shipping, payment, payment_ref, note, subtotal, discount, discount_reason,
             shipping_fee, total, amount_tendered, change_due, showroom, cashier_id, cashier_name
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23)`,
          [
            sale.id, sale.createdAt, sale.channel, sale.status, c.name, c.phone, c.email, c.address, c.city,
            sale.shipping, sale.payment, sale.paymentRef, sale.note, sale.subtotal, sale.discount, sale.discountReason,
            sale.shippingFee, sale.total, sale.amountTendered, sale.changeDue, sale.showroom, sale.cashierId, sale.cashierName,
          ],
        );
        for (const i of sale.items) {
          await client.query(
            'INSERT INTO order_items (order_id, product_id, name, size, quantity, price, line_total) VALUES ($1,$2,$3,$4,$5,$6,$7)',
            [sale.id, i.productId, i.name, i.size, i.quantity, i.price, i.lineTotal],
          );
          await client.query(
            'UPDATE product_stock SET quantity = quantity - $3 WHERE product_id = $1 AND size = $2',
            [i.productId, i.size, i.quantity],
          );
        }
        await client.query('COMMIT');
        return sale;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
    async listPosSales(filter = {}) {
      const conditions: string[] = [];
      const params: unknown[] = [];
      if (filter.channel && filter.channel !== 'all') {
        params.push(filter.channel);
        conditions.push(`o.channel = $${params.length}`);
      }
      if (filter.status && filter.status !== 'all') {
        params.push(filter.status);
        conditions.push(`o.status = $${params.length}`);
      }
      if (filter.showroom && filter.showroom !== 'all') {
        params.push(filter.showroom);
        conditions.push(`o.showroom = $${params.length}`);
      }
      const start = rangeStartDate(filter.range ?? 'all');
      if (start) {
        params.push(start.toISOString());
        conditions.push(`o.created_at >= $${params.length}`);
      }
      if (filter.q?.trim()) {
        params.push(`%${filter.q.trim()}%`);
        const n = params.length;
        conditions.push(`(
          o.id ILIKE $${n}
          OR o.name ILIKE $${n}
          OR COALESCE(o.phone, '') ILIKE $${n}
          OR COALESCE(o.cashier_name, '') ILIKE $${n}
          OR COALESCE(o.showroom, '') ILIKE $${n}
          OR EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND (oi.product_id ILIKE $${n} OR oi.name ILIKE $${n}))
        )`);
      }
      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
      const limit = filter.limit ?? 100;
      params.push(limit);
      const {rows} = await pool.query<OrderRow>(
        `SELECT o.* FROM orders o ${where} ORDER BY o.created_at DESC LIMIT $${params.length}`,
        params,
      );
      return loadSalesWithItems(rows);
    },
    async getPosSale(id) {
      const {rows} = await pool.query<OrderRow>('SELECT * FROM orders WHERE id = $1', [id]);
      if (!rows[0]) return undefined;
      const list = await loadSalesWithItems(rows);
      return list[0];
    },
    async voidPosSale(id, reason, actor) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const {rows} = await client.query<OrderRow>('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [id]);
        const o = rows[0];
        if (!o) {
          await client.query('ROLLBACK');
          return undefined;
        }
        if (o.status === 'void') {
          throw new ConflictError('Transaksi ini sudah dibatalkan.');
        }
        const {rows: items} = await client.query<OrderItemRow>('SELECT * FROM order_items WHERE order_id = $1 ORDER BY name, size', [id]);
        const ids = [...new Set(items.map(i => i.product_id))];
        if (ids.length) {
          await client.query('SELECT 1 FROM product_stock WHERE product_id = ANY($1) FOR UPDATE', [ids]);
        }
        for (const item of items) {
          await client.query(
            `INSERT INTO product_stock (product_id, size, quantity)
             VALUES ($1, $2, $3)
             ON CONFLICT (product_id, size) DO UPDATE SET quantity = product_stock.quantity + EXCLUDED.quantity`,
            [item.product_id, item.size, item.quantity],
          );
        }
        const {rows: updated} = await client.query<OrderRow>(
          `UPDATE orders
           SET status = 'void', voided_at = now(), void_reason = $2, voided_by = $3
           WHERE id = $1
           RETURNING *`,
          [id, reason.trim(), actor.name],
        );
        await client.query('COMMIT');
        return toPosSale(updated[0], items);
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
    async completeOnlineOrder(id, paymentRef, actor) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const {rows} = await client.query<OrderRow>('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [id]);
        const o = rows[0];
        if (!o) {
          await client.query('ROLLBACK');
          return undefined;
        }
        if (o.status !== 'test') {
          throw new ConflictError('Pesanan ini sudah diproses.');
        }
        const {rows: updated} = await client.query<OrderRow>(
          `UPDATE orders
           SET status = 'paid',
               payment_ref = COALESCE(NULLIF($2, ''), payment_ref),
               cashier_id = $3,
               cashier_name = $4
           WHERE id = $1
           RETURNING *`,
          [id, paymentRef?.trim() ?? '', actor.id, actor.name],
        );
        const {rows: items} = await client.query<OrderItemRow>('SELECT * FROM order_items WHERE order_id = $1 ORDER BY name, size', [id]);
        await client.query('COMMIT');
        return toPosSale(updated[0], items);
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
    async adjustProductStock(productId, size, quantity, reason, actor) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const {rows: prodRows} = await client.query<{id: string; name: string}>('SELECT id, name FROM products WHERE id = $1', [productId]);
        const prod = prodRows[0];
        if (!prod) {
          await client.query('ROLLBACK');
          return undefined;
        }
        const {rows: stockRows} = await client.query<{quantity: number}>(
          'SELECT quantity FROM product_stock WHERE product_id = $1 AND size = $2 FOR UPDATE',
          [productId, size],
        );
        const previous = stockRows[0]?.quantity ?? 0;
        const delta = quantity - previous;
        await client.query(
          `INSERT INTO product_stock (product_id, size, quantity)
           VALUES ($1, $2, $3)
           ON CONFLICT (product_id, size) DO UPDATE SET quantity = EXCLUDED.quantity`,
          [productId, size, quantity],
        );
        const adjId = newAdjustmentId();
        const {rows: adjRows} = await client.query<AdjustmentRow>(
          `INSERT INTO stock_adjustments (id, product_id, size, previous, quantity, delta, reason, actor_id, actor_name)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           RETURNING *, $10::text AS product_name`,
          [adjId, productId, size, previous, quantity, delta, reason.trim(), actor.id, actor.name, prod.name],
        );
        const updatedProduct = await getProduct(productId, client);
        await client.query('COMMIT');
        const a = adjRows[0];
        const adjustment: StockAdjustment = {
          id: a.id,
          createdAt: new Date(a.created_at).toISOString(),
          productId: a.product_id,
          productName: prod.name,
          size: a.size as Size,
          previous: a.previous,
          quantity: a.quantity,
          delta: a.delta,
          reason: a.reason,
          actorId: a.actor_id,
          actorName: a.actor_name,
        };
        return updatedProduct ? {product: updatedProduct, adjustment} : undefined;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
    async listStockAdjustments(limit = 100) {
      const {rows} = await pool.query<AdjustmentRow>(
        `SELECT a.*, p.name AS product_name
         FROM stock_adjustments a
         JOIN products p ON p.id = a.product_id
         ORDER BY a.created_at DESC
         LIMIT $1`,
        [limit],
      );
      return rows.map(a => ({
        id: a.id,
        createdAt: new Date(a.created_at).toISOString(),
        productId: a.product_id,
        productName: a.product_name,
        size: a.size as Size,
        previous: a.previous,
        quantity: a.quantity,
        delta: a.delta,
        reason: a.reason,
        actorId: a.actor_id,
        actorName: a.actor_name,
      }));
    },
    async getPosSummary({range, showroom}) {
      const start = rangeStartDate(range);
      const conditions: string[] = [];
      const params: unknown[] = [];
      if (start) {
        params.push(start.toISOString());
        conditions.push(`o.created_at >= $${params.length}`);
      }
      if (showroom && showroom !== 'all') {
        params.push(showroom);
        conditions.push(`o.showroom = $${params.length}`);
      }
      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
      const [{rows: orderRows}, products] = await Promise.all([
        pool.query<OrderRow>(`SELECT o.* FROM orders o ${where}`, params),
        this.listProducts(),
      ]);
      const sales = await loadSalesWithItems(orderRows);
      return computeSummaryFromSales(sales, products, range, showroom ?? 'all');
    },
    async saveChat(l) {
      await pool.query(
        'INSERT INTO chat_messages (message, product_id, lang, reply, product_ids, source, reason, intent) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
        [l.message, l.productId, l.lang, l.reply, l.productIds, l.source, l.reason, l.intent],
      );
    },
    async resetDemo() {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('DELETE FROM stock_adjustments');
        await client.query('DELETE FROM orders');
        for (const p of seedProducts) {
          await client.query('DELETE FROM product_stock WHERE product_id = $1', [p.id]);
          for (const [size, qty] of Object.entries(p.stock)) {
            await client.query(
              'INSERT INTO product_stock (product_id, size, quantity) VALUES ($1,$2,$3)',
              [p.id, size, qty],
            );
          }
        }
        const demoSales = createDemoSales(seedProducts);
        for (const s of demoSales) {
          const c = s.customer;
          await client.query(
            `INSERT INTO orders (
               id, created_at, channel, status, name, phone, email, address, city,
               shipping, payment, payment_ref, note, subtotal, discount, discount_reason,
               shipping_fee, total, amount_tendered, change_due, showroom, cashier_id, cashier_name,
               voided_at, void_reason, voided_by, pickup_location
             ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27)`,
            [
              s.id, s.createdAt, s.channel, s.status, c.name, c.phone, c.email, c.address, c.city,
              s.shipping, s.payment, s.paymentRef, s.note, s.subtotal, s.discount, s.discountReason,
              s.shippingFee, s.total, s.amountTendered, s.changeDue, s.showroom, s.cashierId, s.cashierName,
              s.voidedAt, s.voidReason, s.voidedBy, s.id === 'BRK-DEMO0001' ? 'solo' : null,
            ],
          );
          for (const i of s.items) {
            await client.query(
              'INSERT INTO order_items (order_id, product_id, name, size, quantity, price, line_total) VALUES ($1,$2,$3,$4,$5,$6,$7)',
              [s.id, i.productId, i.name, i.size, i.quantity, i.price, i.lineTotal],
            );
          }
        }
        for (const a of createDemoAdjustments(seedProducts)) {
          await client.query(
            `INSERT INTO stock_adjustments (id, created_at, product_id, size, previous, quantity, delta, reason, actor_id, actor_name)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
            [a.id, a.createdAt, a.productId, a.size, a.previous, a.quantity, a.delta, a.reason, a.actorId, a.actorName],
          );
        }
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
    async ping() {
      try { await pool.query('SELECT 1'); return true; } catch { return false; }
    },
    close: () => pool.end(),
  };
}

// Creates the tables and loads the sample catalog. Safe to run again: it resets
// product data and stock to the seed but keeps test orders.
export async function setupDatabase(pool: pg.Pool, schemaSql: string, products: Product[]) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(schemaSql);
    for (const [i, p] of products.entries()) {
      await client.query(
        `INSERT INTO products (id, name, category, technique, colours, occasions, price, material, size_chart, preorder, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, technique = EXCLUDED.technique,
           colours = EXCLUDED.colours, occasions = EXCLUDED.occasions, price = EXCLUDED.price, material = EXCLUDED.material,
           size_chart = EXCLUDED.size_chart, preorder = EXCLUDED.preorder, sort_order = EXCLUDED.sort_order`,
        [p.id, p.name, p.category, p.technique ?? null, p.colours, p.occasions, p.price, p.material ?? null, p.sizeChart ?? null, p.preorder, i],
      );
      await client.query('DELETE FROM product_stock WHERE product_id = $1', [p.id]);
      for (const [size, qty] of Object.entries(p.stock)) {
        await client.query('INSERT INTO product_stock (product_id, size, quantity) VALUES ($1,$2,$3)', [p.id, size, qty]);
      }
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
