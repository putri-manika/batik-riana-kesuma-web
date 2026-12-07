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
    await store.pool.query('DROP TABLE IF EXISTS order_items, orders, product_stock, products');
    await setupDatabase(store.pool, await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8'), seedProducts);
  });
  after(() => store.close());

  it('reads the seeded catalog in the same order and shape', async () => {
    const res = await request(app).get('/api/products').expect(200);
    assert.deepEqual(res.body.items, seedProducts);
  });

  it('saves an order with its lines and lowers stock', async () => {
    const res = await request(app).post('/api/orders').send({
      name: 'Budi', phone: '+6281234567890', shipping: 'ambil', payment: 'cod',
      items: [{productId: 'kemeja-parang-slim-fit', size: 'XL', quantity: 2}],
    }).expect(201);
    const saved = await request(app).get(`/api/orders/${res.body.id}`).expect(200);
    assert.deepEqual(saved.body, res.body);
    const p = await request(app).get('/api/products/kemeja-parang-slim-fit');
    assert.equal(p.body.stock.XL, 1);
  });

  it('sells the last piece only once when two checkouts race', async () => {
    const body = {
      name: 'Race', phone: '081200000000', shipping: 'ambil', payment: 'cod',
      items: [{productId: 'kebaya-kutubaru-sido-mukti', size: 'L', quantity: 1}],
    };
    const results = await Promise.all([request(app).post('/api/orders').send(body), request(app).post('/api/orders').send(body)]);
    assert.deepEqual(results.map(r => r.status).sort(), [201, 409]);
    const p = await request(app).get('/api/products/kebaya-kutubaru-sido-mukti');
    assert.equal(p.body.stock.L, 0);
  });

  it('reports the database in health', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.equal(res.body.database, 'up');
  });
});
