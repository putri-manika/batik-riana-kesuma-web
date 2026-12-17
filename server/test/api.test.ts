import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import request from 'supertest';
import {seedProducts} from '../../shared/catalog';
import {httpAiClient, probeAi, type AiClient} from '../src/ai';
import {createApp} from '../src/app';
import {createMemoryStore} from '../src/store/memory';

const validOrder = {
  name: 'Sari Wulandari', phone: '0812 3456 7890', email: '', shipping: 'kirim', payment: 'transfer',
  address: 'Jl. Slamet Riyadi No. 10, Kepatihan', city: 'Solo',
  items: [{productId: 'BRK-021', size: 'M', quantity: 1}],
};

const appWith = (ai?: AiClient, extra: Partial<Parameters<typeof createApp>[0]> = {}) =>
  createApp({store: createMemoryStore(), ai, aiTimeoutMs: 100, ...extra});

describe('products', () => {
  it('lists the whole catalog', async () => {
    const res = await request(appWith()).get('/api/v1/products').expect(200);
    assert.equal(res.body.total, seedProducts.length);
  });

  it('filters by category, occasion, budget, size, colour and stock', async () => {
    const res = await request(appWith()).get('/api/v1/products?category=kemeja-pria&occasion=formal&budget=lt-1000&size=XL&inStock=1&sort=termurah').expect(200);
    assert.ok(res.body.total > 0);
    for (const p of res.body.items) {
      assert.equal(p.category, 'kemeja-pria');
      assert.ok(p.occasions.includes('formal'));
      assert.ok(p.price < 1_000_000);
      assert.ok(p.stock.XL > 0);
    }
    const prices = res.body.items.map((p: {price: number}) => p.price);
    assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
  });

  it('returns an empty list, not an error, when nothing matches', async () => {
    const res = await request(appWith()).get('/api/v1/products?q=tidakadaprodukini').expect(200);
    assert.equal(res.body.total, 0);
  });

  it('rejects unknown filter values with field messages', async () => {
    const res = await request(appWith()).get('/api/v1/products?category=sepatu&budget=murah').expect(400);
    assert.equal(res.body.error, 'validation');
    assert.deepEqual(res.body.details.map((d: {field: string}) => d.field).sort(), ['budget', 'category']);
  });

  it('shows one product and 404s on a missing one', async () => {
    const app = appWith();
    await request(app).get('/api/v1/products/BRK-021').expect(200);
    const res = await request(app).get('/api/v1/products/tidak-ada').expect(404);
    assert.equal(res.body.error, 'not_found');
    await request(app).get('/api/v1/products/BAD%20ID').expect(400);
  });

  it('gives at most three in-stock alternatives for a sold-out product', async () => {
    const res = await request(appWith()).get('/api/v1/products/BRK-007/similar').expect(200);
    assert.ok(res.body.items.length > 0 && res.body.items.length <= 3);
    for (const p of res.body.items) assert.ok(Object.values(p.stock as Record<string, number>).some(n => n > 0));
  });
});

describe('orders', () => {
  it('creates a test order, prices it on the server and lowers stock', async () => {
    const app = appWith();
    const res = await request(app).post('/api/v1/orders').send({...validOrder, items: [{...validOrder.items[0], price: 1}]}).expect(201);
    assert.match(res.body.id, /^BRK-[A-F0-9]{8}$/);
    assert.equal(res.body.items[0].price, 1_275_000);
    assert.equal(res.body.subtotal, 1_275_000);
    assert.equal(res.body.shippingFee, 0);
    assert.equal(res.body.customer.phone, '081234567890');
    const product = await request(app).get('/api/v1/products/BRK-021');
    assert.equal(product.body.stock.M, 0);
    const fetched = await request(app).get(`/api/v1/orders/${res.body.id}`).query({phone: '+62 812-3456-7890'}).expect(200);
    assert.equal(fetched.body.total, res.body.total);
    assert.equal(fetched.body.status, 'test');
    assert.equal(fetched.body.pickupLocation, null);
  });

  it('shows an order only to the phone number that placed it', async () => {
    const app = appWith();
    const res = await request(app).post('/api/v1/orders').send(validOrder).expect(201);
    await request(app).get(`/api/v1/orders/${res.body.id}`).query({phone: '081200000000'}).expect(404);
    const missing = await request(app).get(`/api/v1/orders/${res.body.id}`).expect(400);
    assert.deepEqual(missing.body.details.map((d: {field: string}) => d.field), ['phone']);
  });

  it('keeps the pickup location for pickup orders only', async () => {
    const app = appWith();
    const pickup = {...validOrder, shipping: 'ambil', address: '', city: '', pickupLocation: 'solo', items: [{productId: 'BRK-030', size: 'S', quantity: 1}]};
    const ambil = await request(app).post('/api/v1/orders').send(pickup).expect(201);
    assert.equal(ambil.body.pickupLocation, 'solo');
    const fetched = await request(app).get(`/api/v1/orders/${ambil.body.id}`).query({phone: validOrder.phone}).expect(200);
    assert.equal(fetched.body.pickupLocation, 'solo');
    const kirim = await request(app).post('/api/v1/orders').send({...validOrder, pickupLocation: 'bintaro'}).expect(201);
    assert.equal(kirim.body.pickupLocation, null);
    const bad = await request(app).post('/api/v1/orders').send({...pickup, pickupLocation: 'sogo-tunjungan-plaza'}).expect(400);
    assert.deepEqual(bad.body.details.map((d: {field: string}) => d.field), ['pickupLocation']);
  });

  it('charges shipping under the free-shipping minimum and not for pickup', async () => {
    const app = appWith();
    const one = {...validOrder, items: [{productId: 'BRK-030', size: 'S', quantity: 1}]};
    const kirim = await request(app).post('/api/v1/orders').send(one).expect(201);
    assert.equal(kirim.body.shippingFee, 25_000);
    const ambil = await request(app).post('/api/v1/orders').send({...one, items: [{productId: 'BRK-030', size: 'M', quantity: 1}], shipping: 'ambil', address: '', city: ''}).expect(201);
    assert.equal(ambil.body.shippingFee, 0);
    assert.equal(ambil.body.customer.address, null);
  });

  it('rejects an incomplete form with a message per field', async () => {
    const res = await request(appWith()).post('/api/v1/orders')
      .send({name: '', phone: '12345', shipping: 'kirim', payment: 'kartu', items: []}).expect(400);
    const fields = res.body.details.map((d: {field: string}) => d.field).sort();
    assert.deepEqual(fields, ['address', 'city', 'items', 'name', 'payment', 'phone']);
    assert.ok(res.body.details.find((d: {field: string; message: string}) => d.field === 'phone').message.includes('08'));
  });

  it('answers 409 when the cart asks for more than the stock', async () => {
    const res = await request(appWith()).post('/api/v1/orders')
      .send({...validOrder, items: [{productId: 'BRK-021', size: 'S', quantity: 1}, {productId: 'BRK-021', size: 'S', quantity: 1}]})
      .expect(409);
    assert.deepEqual(res.body.problems, [{productId: 'BRK-021', size: 'S', requested: 2, available: 1}]);
  });

  it('answers 422 for a product that no longer exists', async () => {
    const res = await request(appWith()).post('/api/v1/orders')
      .send({...validOrder, items: [{productId: 'sudah-dihapus', size: 'M', quantity: 1}]}).expect(422);
    assert.deepEqual(res.body.productIds, ['sudah-dihapus']);
  });

  it('answers 400 for broken JSON and 404 for an unknown order', async () => {
    const app = appWith();
    const bad = await request(app).post('/api/v1/orders').set('content-type', 'application/json').send('{"name":').expect(400);
    assert.equal(bad.body.error, 'bad_json');
    await request(app).get('/api/v1/orders/BRK-00000000').query({phone: validOrder.phone}).expect(404);
  });
});

describe('chat', () => {
  const ask = (app: ReturnType<typeof appWith>, body: object) => request(app).post('/api/v1/chat').send(body);

  it('uses template answers when no AI service is set', async () => {
    const res = await ask(appWith(), {message: 'cari kemeja buat kondangan'}).expect(200);
    assert.equal(res.body.source, 'fallback');
    assert.equal(res.body.reason, 'not_configured');
    assert.ok(res.body.products.length > 0);
    assert.ok(res.body.products.every((p: {category: string}) => p.category === 'kemeja-pria'));
  });

  it('answers about the open product when productId is sent', async () => {
    const res = await ask(appWith(), {message: 'bahannya apa?', productId: 'BRK-005'}).expect(200);
    assert.match(res.body.text, /Katun/);
  });

  it('offers alternatives for a sold-out product, and pre-order only where the dataset allows it', async () => {
    const res = await ask(appWith(), {message: 'stoknya ada?', productId: 'BRK-007'}).expect(200);
    assert.match(res.body.text, /belum bisa pre-order/);
    assert.ok(res.body.products.length > 0 && res.body.products.length <= 3);
    const po = await ask(appWith(), {message: 'stoknya ada?', productId: 'BRK-027'}).expect(200);
    assert.match(po.body.text, /bisa pre-order \(/);
  });

  it('passes the AI answer through and keeps only real product ids', async () => {
    let sent: unknown;
    const ai: AiClient = async body => {
      sent = body;
      return {
        reply: 'Kemeja ini harganya Rp 775.000.', intent: 'info_produk',
        products: [{product_id: 'BRK-005'}, {product_id: 'palsu'}], quick_replies: ['Ukuran?'], slots: {},
      };
    };
    const res = await ask(appWith(ai), {message: 'harga kemeja ini', productId: 'BRK-005'}).expect(200);
    assert.equal(res.body.source, 'ai');
    assert.equal(res.body.intent, 'info_produk');
    assert.deepEqual(res.body.products.map((p: {id: string}) => p.id), ['BRK-005']);
    assert.deepEqual(res.body.followUps, ['Ukuran?']);
    assert.deepEqual(sent, {text: 'harga kemeja ini', product_id: 'BRK-005', slots: {}, lang: 'id'});
  });

  it('sends the dialog slots back to the AI service and returns the new ones', async () => {
    let sent: unknown;
    const ai: AiClient = async body => {
      sent = body.slots;
      return {reply: 'Berapa budget maksimum Anda?', products: [], quick_replies: [], slots: {occasion: 'Formal', awaiting: 'budget_max'}};
    };
    const res = await ask(appWith(ai), {message: 'cari batik buat kondangan', slots: {awaiting: 'occasion'}}).expect(200);
    assert.deepEqual(sent, {awaiting: 'occasion'});
    assert.deepEqual(res.body.slots, {occasion: 'Formal', awaiting: 'budget_max'});
  });

  it('keeps the dialog going in template answers when the AI service is not there', async () => {
    const ask1 = await ask(appWith(), {message: 'Cek ukuran saya'}).expect(200);
    assert.deepEqual(ask1.body.slots, {awaiting: 'chest_cm'});
    const ask2 = await ask(appWith(), {message: '90cm', slots: ask1.body.slots}).expect(200);
    assert.match(ask2.body.text, /lingkar dada 90 cm/);
    const timeout: AiClient = (_b, signal) => new Promise((_r, reject) => signal.addEventListener('abort', () => reject(new Error('aborted'))));
    const budget = await ask(appWith(timeout), {message: '1 juta', slots: {occasion: 'Formal', awaiting: 'budget_max'}}).expect(200);
    assert.equal(budget.body.reason, 'timeout');
    assert.match(budget.body.text, /untuk formal di bawah Rp 1\.000\.000/);
  });

  it('falls back when the AI makes up a price', async () => {
    const ai: AiClient = async () => ({reply: 'Harganya cuma Rp 99.000 kok.'});
    const res = await ask(appWith(ai), {message: 'harga kemeja ini', productId: 'BRK-005'}).expect(200);
    assert.equal(res.body.source, 'fallback');
    assert.equal(res.body.reason, 'unverified');
    assert.match(res.body.text, /Rp 775\.000/);
  });

  it('marks the AI service template answers as fallback and keeps their text', async () => {
    for (const [serviceReason, reason] of [['llm_timeout', 'timeout'], ['llm_quota', 'error'], ['guardrail_rejected', 'unverified'], ['llm_not_configured', 'not_configured']] as const) {
      const ai: AiClient = async () => ({reply: 'Kemeja ini harganya Rp 775.000.', source: 'template', fallback_reason: serviceReason, products: [{product_id: 'BRK-005'}]});
      const res = await ask(appWith(ai), {message: 'harga kemeja ini', productId: 'BRK-005'}).expect(200);
      assert.equal(res.body.source, 'fallback');
      assert.equal(res.body.reason, reason);
      assert.equal(res.body.text, 'Kemeja ini harganya Rp 775.000.');
      assert.deepEqual(res.body.products.map((p: {id: string}) => p.id), ['BRK-005']);
    }
    const clarify: AiClient = async () => ({reply: 'Maksudnya yang mana?', source: 'template', fallback_reason: 'low_confidence'});
    const res = await ask(appWith(clarify), {message: 'itu'}).expect(200);
    assert.equal(res.body.source, 'ai');
    assert.equal(res.body.reason, undefined);
  });

  it('passes the admin handoff from the AI service through, and only WhatsApp links', async () => {
    const ai: AiClient = async () => ({
      reply: 'Maaf atas ketidaknyamanannya. Admin kami siap bantu.', intent: 'komplain', products: [], quick_replies: [], slots: {},
      handoff: {whatsapp_url: 'https://wa.me/6280000000000?text=Halo%20admin%2C%20paket%20saya%20belum%20sampai', reason: 'complaint'},
    });
    const res = await ask(appWith(ai), {message: 'paket saya belum sampai, kecewa'}).expect(200);
    assert.equal(res.body.source, 'ai');
    assert.deepEqual(res.body.handoff, {text: 'Halo admin, paket saya belum sampai', url: 'https://wa.me/6280000000000?text=Halo%20admin%2C%20paket%20saya%20belum%20sampai'});

    const withText: AiClient = async () => ({reply: 'Aku sambungkan ke admin ya.', handoff: {url: 'https://evil.example/phish', message: 'Halo admin, saya mau bicara dengan orang.'}});
    const other = await ask(appWith(withText), {message: 'mau ngomong sama admin'}).expect(200);
    assert.deepEqual(other.body.handoff, {text: 'Halo admin, saya mau bicara dengan orang.'});

    const none: AiClient = async () => ({reply: 'Ongkir gratis dari Rp 1.000.000.', handoff: null});
    const plain = await ask(appWith(none), {message: 'ongkir'}).expect(200);
    assert.equal(plain.body.handoff, undefined);
  });

  it('offers the admin in template answers to complaints and requests for a person', async () => {
    for (const message of ['kecewa banget, pesanan saya belum sampe', 'mau ngomong sama orang aja kak', 'bisa hubungi admin?']) {
      const res = await ask(appWith(), {message, productId: 'BRK-005'}).expect(200);
      assert.equal(res.body.source, 'fallback');
      assert.match(res.body.text, /Hubungi admin/);
      assert.match(res.body.handoff.text, /^Halo admin Batik Riana Kesuma, saya butuh bantuan soal Atasan Kemeja Formal/);
      assert.ok(res.body.handoff.text.includes(message));
    }
    const res = await ask(appWith(), {message: 'cari kemeja buat kondangan'}).expect(200);
    assert.equal(res.body.handoff, undefined);
  });

  it('answers slang and typos from the templates', async () => {
    const size = await ask(appWith(), {message: 'kak ukuran XL ada ga?', productId: 'BRK-005'}).expect(200);
    assert.match(size.body.text, /Ukuran XL .* masih ada 1 potong/);
    const search = await ask(appWith(), {message: 'kmeja cowo buat kondang brp ya gan, under 1 jt'}).expect(200);
    assert.ok(search.body.products.length > 0);
    assert.ok(search.body.products.every((p: {category: string; price: number}) => p.category === 'kemeja-pria' && p.price <= 1_000_000));
    const emoji = await ask(appWith(), {message: '🙏🙏'}).expect(200);
    assert.match(emoji.body.text, /ada yang bisa saya bantu/i);
  });

  it('ignores a product id that does not exist and says when a typed code is unknown', async () => {
    const res = await ask(appWith(), {message: 'bahannya apa?', productId: 'BRK-999'}).expect(200);
    assert.equal(res.body.source, 'fallback');
    assert.doesNotMatch(res.body.text, /BRK-999/);
    const code = await ask(appWith(), {message: 'BRK-999 masih ada?'}).expect(200);
    assert.match(code.body.text, /Kode BRK-999 tidak ada di katalog/);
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

  it('saves each question and answer, and still answers when saving fails', async () => {
    const store = createMemoryStore();
    const saved: unknown[] = [];
    store.saveChat = async log => { saved.push(log); };
    await request(createApp({store})).post('/api/v1/chat').send({message: 'bahannya apa?', productId: 'BRK-005'}).expect(200);
    assert.equal(saved.length, 1);
    assert.partialDeepStrictEqual(saved[0], {message: 'bahannya apa?', productId: 'BRK-005', lang: 'id', source: 'fallback', reason: 'not_configured'});

    store.saveChat = async () => { throw new Error('db down'); };
    await request(createApp({store})).post('/api/v1/chat').send({message: 'ongkir'}).expect(200);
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
    const res = await request(appWith()).get('/api/v1/health').expect(200);
    assert.deepEqual(res.body, {status: 'ok', store: 'memory', database: 'not_used', ai: 'not_configured', aiService: 'not_configured'});
  });

  it('reports the AI service as up or down without failing', async () => {
    const up = await request(appWith(undefined, {aiProbe: async () => true})).get('/api/v1/health').expect(200);
    assert.equal(up.body.aiService, 'up');
    const down = await request(appWith(undefined, {aiProbe: async () => false})).get('/api/v1/health').expect(200);
    assert.equal(down.body.aiService, 'down');
    assert.equal(down.body.status, 'ok');
  });
});

describe('AI service client', () => {
  it('sends the service token only when one is set', async () => {
    const realFetch = globalThis.fetch;
    const sent: Record<string, string>[] = [];
    globalThis.fetch = (async (_url: string, init: RequestInit) => {
      sent.push(init.headers as Record<string, string>);
      return new Response('{}', {status: 200});
    }) as typeof fetch;
    try {
      const body = {text: 'halo', slots: {}, lang: 'id'};
      await httpAiClient('https://ai.example', 'rahasia')(body, new AbortController().signal);
      await httpAiClient('https://ai.example')(body, new AbortController().signal);
    } finally {
      globalThis.fetch = realFetch;
    }
    assert.equal(sent[0]['x-service-token'], 'rahasia');
    assert.equal('x-service-token' in sent[1], false);
  });

  it('probes the service health and reports down when it does not answer', async () => {
    const realFetch = globalThis.fetch;
    const urls: string[] = [];
    try {
      globalThis.fetch = (async (url: string) => { urls.push(url); return new Response('{}', {status: 200}); }) as typeof fetch;
      assert.equal(await probeAi('https://ai.example/'), true);
      globalThis.fetch = (async () => { throw new TypeError('fetch failed'); }) as typeof fetch;
      assert.equal(await probeAi('https://ai.example'), false);
    } finally {
      globalThis.fetch = realFetch;
    }
    assert.deepEqual(urls, ['https://ai.example/health']);
  });
});
