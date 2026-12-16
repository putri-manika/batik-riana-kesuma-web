import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {after, before, describe, it} from 'node:test';
import request from 'supertest';
import {seedProducts} from '../../shared/catalog';
import {createApp} from '../src/app';
import {createPostgresStore, setupDatabase} from '../src/store/postgres';

// Runs against a real database only when TEST_DATABASE_URL is set, for example a
// local Postgres or a Neon branch made for tests. The data is reset to the seed.
const url = process.env.TEST_DATABASE_URL;

describe('postgres store', {skip: !url && 'TEST_DATABASE_URL not set'}, () => {
  const store = createPostgresStore(url ?? '');
  const app = createApp({store});

  before(async () => {
    await store.pool.query('DROP TABLE IF EXISTS stock_adjustments, chat_messages, order_items, orders, product_stock, products, "verification", "account", "session", "user"');
    await setupDatabase(store.pool, await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8'), seedProducts);
  });
  after(() => store.close());

  it('reads the seeded catalog in the same order and shape', async () => {
    const res = await request(app).get('/api/v1/products').expect(200);
    assert.deepEqual(res.body.items, seedProducts);
  });

  it('saves an order with its lines and lowers stock', async () => {
    const res = await request(app).post('/api/v1/orders').send({
      name: 'Budi', phone: '+6281234567890', shipping: 'ambil', payment: 'cod',
      items: [{productId: 'BRK-021', size: 'XL', quantity: 1}],
    }).expect(201);
    const saved = await request(app).get(`/api/v1/orders/${res.body.id}`).query({phone: '081234567890'}).expect(200);
    assert.deepEqual(saved.body, res.body);
    await request(app).get(`/api/v1/orders/${res.body.id}`).query({phone: '081200000000'}).expect(404);
    const p = await request(app).get('/api/v1/products/BRK-021');
    assert.equal(p.body.stock.XL, 0);
  });

  it('sells the last piece only once when two checkouts race', async () => {
    const body = {
      name: 'Race', phone: '081200000000', shipping: 'ambil', payment: 'cod',
      items: [{productId: 'BRK-030', size: 'L', quantity: 1}],
    };
    const results = await Promise.all([request(app).post('/api/v1/orders').send(body), request(app).post('/api/v1/orders').send(body)]);
    assert.deepEqual(results.map(r => r.status).sort(), [201, 409]);
    const p = await request(app).get('/api/v1/products/BRK-030');
    assert.equal(p.body.stock.L, 0);
  });

  it('stores the pickup location and adds orders to the phone loyalty summary', async () => {
    const phone = '0856 1111 2222';
    const before = await request(app).get('/api/v1/loyalty').query({phone}).expect(200);
    assert.equal(before.body.orders, 0);
    const res = await request(app).post('/api/v1/orders').send({
      name: 'Rina', phone, shipping: 'ambil', payment: 'transfer', pickupLocation: 'bintaro',
      items: [{productId: 'BRK-021', size: 'L', quantity: 1}],
    }).expect(201);
    const saved = await request(app).get(`/api/v1/orders/${res.body.id}`).query({phone: '+6285611112222'}).expect(200);
    assert.equal(saved.body.pickupLocation, 'bintaro');
    const after = await request(app).get('/api/v1/loyalty').query({phone: '+6285611112222'}).expect(200);
    assert.deepEqual(after.body, {phone: '0856*****222', orders: 1, totalSpent: res.body.total, points: Math.floor(res.body.total / 10_000), tier: 'Sahabat', nextTier: 'Keluarga', pointsToNext: 300 - Math.floor(res.body.total / 10_000)});
  });

  it('saves the chat question and answer', async () => {
    await request(app).post('/api/v1/chat').send({message: 'bahannya apa?', productId: 'BRK-005'}).expect(200);
    const {rows} = await store.pool.query('SELECT message, product_id, lang, source, reason FROM chat_messages');
    assert.deepEqual(rows, [{message: 'bahannya apa?', product_id: 'BRK-005', lang: 'id', source: 'fallback', reason: 'not_configured'}]);
  });

  it('reports the database in health', async () => {
    const res = await request(app).get('/api/v1/health').expect(200);
    assert.equal(res.body.database, 'up');
  });
});
