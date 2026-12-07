import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import request from 'supertest';
import {seedProducts} from '../../shared/catalog';
import type {AiClient} from '../src/ai';
import {createApp} from '../src/app';
import {createMemoryStore} from '../src/store/memory';

const validOrder = {
  name: 'Sari Wulandari', phone: '0812 3456 7890', email: '', shipping: 'kirim', payment: 'transfer',
  address: 'Jl. Slamet Riyadi No. 10, Kepatihan', city: 'Solo',
  items: [{productId: 'kemeja-parang-slim-fit', size: 'L', quantity: 2}],
};

const appWith = (ai?: AiClient, extra: Partial<Parameters<typeof createApp>[0]> = {}) =>
  createApp({store: createMemoryStore(), ai, aiTimeoutMs: 100, ...extra});

describe('products', () => {
  it('lists the whole catalog', async () => {
    const res = await request(appWith()).get('/api/products').expect(200);
    assert.equal(res.body.total, seedProducts.length);
  });

  it('filters by category, occasion, budget, size, colour and stock', async () => {
    const res = await request(appWith()).get('/api/products?category=men&occasion=kerja&budget=500-1000&size=L&inStock=1&sort=termurah').expect(200);
    assert.ok(res.body.total > 0);
    for (const p of res.body.items) {
      assert.equal(p.category, 'men');
      assert.ok(p.occasions.includes('kerja'));
      assert.ok(p.price >= 500_000 && p.price <= 1_000_000);
      assert.ok(p.stock.L > 0);
    }
    const prices = res.body.items.map((p: {price: number}) => p.price);
    assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
  });

  it('returns an empty list, not an error, when nothing matches', async () => {
    const res = await request(appWith()).get('/api/products?q=tidakadaprodukini').expect(200);
    assert.equal(res.body.total, 0);
  });

  it('rejects unknown filter values with field messages', async () => {
    const res = await request(appWith()).get('/api/products?category=sepatu&budget=murah').expect(400);
    assert.equal(res.body.error, 'validation');
    assert.deepEqual(res.body.details.map((d: {field: string}) => d.field).sort(), ['budget', 'category']);
  });

  it('shows one product and 404s on a missing one', async () => {
    const app = appWith();
    await request(app).get('/api/products/kemeja-parang-slim-fit').expect(200);
    const res = await request(app).get('/api/products/tidak-ada').expect(404);
    assert.equal(res.body.error, 'not_found');
    await request(app).get('/api/products/BAD%20ID').expect(400);
  });

  it('gives at most three in-stock alternatives for a sold-out product', async () => {
    const res = await request(appWith()).get('/api/products/outer-pria-truntum-hitam/similar').expect(200);
    assert.ok(res.body.items.length > 0 && res.body.items.length <= 3);
    for (const p of res.body.items) assert.ok(Object.values(p.stock as Record<string, number>).some(n => n > 0));
  });
});

describe('orders', () => {
  it('creates a test order, prices it on the server and lowers stock', async () => {
    const app = appWith();
    const res = await request(app).post('/api/orders').send({...validOrder, items: [{...validOrder.items[0], price: 1}]}).expect(201);
    assert.match(res.body.id, /^BRK-[A-F0-9]{8}$/);
    assert.equal(res.body.items[0].price, 925_000);
    assert.equal(res.body.subtotal, 1_850_000);
    assert.equal(res.body.shippingFee, 0);
    assert.equal(res.body.customer.phone, '081234567890');
    const product = await request(app).get('/api/products/kemeja-parang-slim-fit');
    assert.equal(product.body.stock.L, 4);
    const fetched = await request(app).get(`/api/orders/${res.body.id}`).expect(200);
    assert.equal(fetched.body.total, res.body.total);
  });

  it('charges shipping under the free-shipping minimum and not for pickup', async () => {
    const app = appWith();
    const one = {...validOrder, items: [{productId: 'kemeja-parang-slim-fit', size: 'M', quantity: 1}]};
    const kirim = await request(app).post('/api/orders').send(one).expect(201);
    assert.equal(kirim.body.shippingFee, 25_000);
    const ambil = await request(app).post('/api/orders').send({...one, shipping: 'ambil', address: '', city: ''}).expect(201);
    assert.equal(ambil.body.shippingFee, 0);
    assert.equal(ambil.body.customer.address, null);
  });

  it('rejects an incomplete form with a message per field', async () => {
    const res = await request(appWith()).post('/api/orders')
      .send({name: '', phone: '12345', shipping: 'kirim', payment: 'kartu', items: []}).expect(400);
    const fields = res.body.details.map((d: {field: string}) => d.field).sort();
    assert.deepEqual(fields, ['address', 'city', 'items', 'name', 'payment', 'phone']);
    assert.ok(res.body.details.find((d: {field: string; message: string}) => d.field === 'phone').message.includes('08'));
  });

  it('answers 409 when the cart asks for more than the stock', async () => {
    const res = await request(appWith()).post('/api/orders')
      .send({...validOrder, items: [{productId: 'kebaya-kutubaru-sido-mukti', size: 'S', quantity: 1}, {productId: 'kebaya-kutubaru-sido-mukti', size: 'S', quantity: 1}]})
      .expect(409);
    assert.deepEqual(res.body.problems, [{productId: 'kebaya-kutubaru-sido-mukti', size: 'S', requested: 2, available: 1}]);
  });

  it('answers 422 for a product that no longer exists', async () => {
    const res = await request(appWith()).post('/api/orders')
      .send({...validOrder, items: [{productId: 'sudah-dihapus', size: 'M', quantity: 1}]}).expect(422);
    assert.deepEqual(res.body.productIds, ['sudah-dihapus']);
  });

  it('answers 400 for broken JSON and 404 for an unknown order', async () => {
    const app = appWith();
    const bad = await request(app).post('/api/orders').set('content-type', 'application/json').send('{"name":').expect(400);
    assert.equal(bad.body.error, 'bad_json');
    await request(app).get('/api/orders/BRK-00000000').expect(404);
  });
});

describe('chat', () => {
  const ask = (app: ReturnType<typeof appWith>, body: object) => request(app).post('/api/chat').send(body);

  it('uses template answers when no AI service is set', async () => {
    const res = await ask(appWith(), {message: 'cari kemeja buat kondangan'}).expect(200);
    assert.equal(res.body.source, 'fallback');
    assert.equal(res.body.reason, 'not_configured');
    assert.ok(res.body.products.length > 0);
    assert.ok(res.body.products.every((p: {category: string}) => p.category === 'men'));
  });

  it('answers about the open product when productId is sent', async () => {
    const res = await ask(appWith(), {message: 'bahannya apa?', productId: 'kemeja-parang-slim-fit'}).expect(200);
    assert.match(res.body.text, /Katun primisima/);
  });

  it('offers pre-order and alternatives for a sold-out product', async () => {
    const res = await ask(appWith(), {message: 'stoknya ada?', productId: 'outer-pria-truntum-hitam'}).expect(200);
    assert.match(res.body.text, /pre-order/);
    assert.ok(res.body.products.length > 0 && res.body.products.length <= 3);
  });

  it('passes the AI answer through and keeps only real product ids', async () => {
    let sent: unknown;
    const ai: AiClient = async body => {
      sent = body;
      return {answer: 'Kemeja Parang harganya Rp 925.000.', intent: 'harga', product_ids: ['kemeja-parang-slim-fit', 'palsu'], follow_ups: ['Ukuran?']};
    };
    const res = await ask(appWith(ai), {message: 'harga kemeja parang', productId: 'kemeja-parang-slim-fit'}).expect(200);
    assert.equal(res.body.source, 'ai');
    assert.equal(res.body.intent, 'harga');
    assert.deepEqual(res.body.products.map((p: {id: string}) => p.id), ['kemeja-parang-slim-fit']);
    assert.deepEqual(sent, {message: 'harga kemeja parang', product_id: 'kemeja-parang-slim-fit', lang: 'id'});
  });

  it('falls back when the AI makes up a price', async () => {
    const ai: AiClient = async () => ({answer: 'Harganya cuma Rp 99.000 kok.'});
    const res = await ask(appWith(ai), {message: 'harga kemeja parang', productId: 'kemeja-parang-slim-fit'}).expect(200);
    assert.equal(res.body.source, 'fallback');
    assert.equal(res.body.reason, 'unverified');
    assert.match(res.body.text, /Rp 925\.000/);
  });

  it('falls back on timeout, on an error status, and when the service is down', async () => {
    const slow: AiClient = (_b, signal) => new Promise((_r, reject) => signal.addEventListener('abort', () => reject(new Error('aborted'))));
    const quota: AiClient = async () => { throw Object.assign(new Error('429'), {status: 429}); };
    const down: AiClient = async () => { throw new TypeError('fetch failed'); };
    for (const [ai, reason] of [[slow, 'timeout'], [quota, 'error'], [down, 'unreachable']] as const) {
      const res = await ask(appWith(ai), {message: 'ongkir berapa?'}).expect(200);
      assert.equal(res.body.source, 'fallback');
      assert.equal(res.body.reason, reason);
      assert.match(res.body.text, /ongkir/i);
    }
  });

  it('rejects an empty or too long question', async () => {
    const app = appWith();
    await ask(app, {message: '   '}).expect(400);
    await ask(app, {message: 'a'.repeat(501)}).expect(400);
  });

  it('limits how many questions one address can send per minute', async () => {
    const app = appWith(undefined, {chatLimitPerMinute: 2});
    await ask(app, {message: 'ongkir'}).expect(200);
    await ask(app, {message: 'ongkir'}).expect(200);
    const res = await ask(app, {message: 'ongkir'}).expect(429);
    assert.equal(res.body.error, 'rate_limited');
  });
});

describe('health', () => {
  it('reports the store and AI setup', async () => {
    const res = await request(appWith()).get('/api/health').expect(200);
    assert.deepEqual(res.body, {status: 'ok', store: 'memory', database: 'not_used', ai: 'not_configured'});
  });
});
