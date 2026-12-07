import pg from 'pg';
import type {Product, Size} from '../../../shared/catalog';
import {buildOrder} from './order';
import type {Order, Store} from './types';

type ProductRow = {
  id: string; name: string; category: Product['category']; technique: Product['technique']; motif: string; origin: string;
  colours: string[]; occasions: Product['occasions']; price: number; original_price: number | null; rating: string;
  reviews: number; is_new: boolean; description: string; material: string; care: string;
  stock: Record<string, number> | null;
};

const PRODUCT_SQL = `
  SELECT p.*, (SELECT json_object_agg(s.size, s.quantity) FROM product_stock s WHERE s.product_id = p.id) AS stock
  FROM products p`;

function toProduct(r: ProductRow): Product {
  return {
    id: r.id, name: r.name, category: r.category, technique: r.technique, motif: r.motif, origin: r.origin,
    colours: r.colours, occasions: r.occasions, price: r.price,
    ...(r.original_price ? {originalPrice: r.original_price} : {}),
    rating: Number(r.rating), reviews: r.reviews, ...(r.is_new ? {isNew: true} : {}),
    stock: (r.stock ?? {}) as Product['stock'],
    description: r.description, material: r.material, care: r.care,
  };
}

// Postgres store. Point DATABASE_URL at Neon (with ?sslmode=require) or a local server.
export function createPostgresStore(connectionString: string): Store & {pool: pg.Pool} {
  const pool = new pg.Pool({connectionString, max: 5, connectionTimeoutMillis: 5_000});

  const getProduct = async (id: string, client: pg.Pool | pg.PoolClient = pool) => {
    const {rows} = await client.query<ProductRow>(`${PRODUCT_SQL} WHERE p.id = $1`, [id]);
    return rows[0] && toProduct(rows[0]);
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
          `INSERT INTO orders (id, created_at, status, name, phone, email, address, city, shipping, payment, note, subtotal, shipping_fee, total)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
          [order.id, order.createdAt, order.status, c.name, c.phone, c.email, c.address, c.city, order.shipping, order.payment, order.note, order.subtotal, order.shippingFee, order.total],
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
      const {rows} = await pool.query('SELECT * FROM orders WHERE id = $1', [id]);
      const o = rows[0];
      if (!o) return undefined;
      const items = await pool.query('SELECT * FROM order_items WHERE order_id = $1 ORDER BY name, size', [id]);
      const order: Order = {
        id: o.id, createdAt: new Date(o.created_at).toISOString(), status: 'test',
        customer: {name: o.name, phone: o.phone, email: o.email, address: o.address, city: o.city},
        shipping: o.shipping, payment: o.payment, note: o.note,
        items: items.rows.map(i => ({productId: i.product_id, name: i.name, size: i.size as Size, quantity: i.quantity, price: i.price, lineTotal: i.line_total})),
        subtotal: o.subtotal, shippingFee: o.shipping_fee, total: o.total,
      };
      return order;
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
        `INSERT INTO products (id, name, category, technique, motif, origin, colours, occasions, price, original_price, rating, reviews, is_new, description, material, care, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, technique = EXCLUDED.technique,
           motif = EXCLUDED.motif, origin = EXCLUDED.origin, colours = EXCLUDED.colours, occasions = EXCLUDED.occasions,
           price = EXCLUDED.price, original_price = EXCLUDED.original_price, rating = EXCLUDED.rating, reviews = EXCLUDED.reviews,
           is_new = EXCLUDED.is_new, description = EXCLUDED.description, material = EXCLUDED.material, care = EXCLUDED.care,
           sort_order = EXCLUDED.sort_order`,
        [p.id, p.name, p.category, p.technique, p.motif, p.origin, p.colours, p.occasions, p.price, p.originalPrice ?? null,
          p.rating, p.reviews, Boolean(p.isNew), p.description, p.material, p.care, i],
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
