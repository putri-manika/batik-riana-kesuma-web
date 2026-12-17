import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import request from 'supertest';
import {createApp} from '../src/app';
import {DEV_CASHIER_EMAIL, DEV_CASHIER_PASSWORD, DEV_OWNER_EMAIL, DEV_OWNER_PASSWORD} from '../src/auth';
import {createMemoryStore} from '../src/store/memory';

const makeApp = () => createApp({store: createMemoryStore()});

describe('POS & Better Auth', () => {
  it('exposes config, blocks public sign-up, and protects POS routes', async () => {
    const app = makeApp();
    const cfg = await request(app).get('/api/v1/pos/config').expect(200);
    assert.equal(cfg.body.needsSetup, false);
    assert.equal(cfg.body.demoAvailable, true);
    assert.ok(Array.isArray(cfg.body.showrooms) && cfg.body.showrooms.length === 4);

    await request(app)
      .post('/api/v1/pos/bootstrap')
      .send({name: 'Hack', email: 'hack@example.com', password: 'Password123!'})
      .expect(409);

    await request(app)
      .post('/api/auth/sign-up/email')
      .send({name: 'Public User', email: 'pub@example.com', password: 'Password123!'})
      .expect(403);

    await request(app).get('/api/v1/pos/me').expect(401);
    await request(app).get('/api/v1/pos/sales').expect(401);
    await request(app).get('/api/v1/pos/summary').expect(401);
    await request(app).get('/api/v1/pos/staff').expect(401);
  });

  it('signs in owner and cashier via Better Auth and enforces owner-only staff routes', async () => {
    const app = makeApp();
    const cashier = request.agent(app);
    await cashier
      .post('/api/auth/sign-in/email')
      .send({email: DEV_CASHIER_EMAIL, password: DEV_CASHIER_PASSWORD})
      .expect(200);

    const cashierMe = await cashier.get('/api/v1/pos/me').expect(200);
    assert.equal(cashierMe.body.user.role, 'cashier');
    assert.equal(cashierMe.body.user.showroom, 'Solo - Kepatihan');

    await cashier.get('/api/v1/pos/staff').expect(403);

    const owner = request.agent(app);
    await owner
      .post('/api/auth/sign-in/email')
      .send({email: DEV_OWNER_EMAIL, password: DEV_OWNER_PASSWORD})
      .expect(200);

    const ownerMe = await owner.get('/api/v1/pos/me').expect(200);
    assert.equal(ownerMe.body.user.role, 'owner');

    const staffList = await owner.get('/api/v1/pos/staff').expect(200);
    assert.equal(staffList.body.items.length, 2);

    const created = await owner
      .post('/api/v1/pos/staff')
      .send({
        name: 'Bima Kasir',
        email: 'bima@rianakesuma.id',
        password: 'BimaPassword2026!',
        role: 'cashier',
        showroom: 'Jakarta - Plaza Indonesia',
      })
      .expect(201);
    assert.equal(created.body.user.role, 'cashier');
    assert.equal(created.body.user.showroom, 'Jakarta - Plaza Indonesia');

    const updated = await owner
      .patch(`/api/v1/pos/staff/${created.body.user.id}`)
      .send({showroom: 'Surabaya - Tunjungan Plaza'})
      .expect(200);
    assert.equal(updated.body.user.showroom, 'Surabaya - Tunjungan Plaza');

    const newCashier = request.agent(app);
    await newCashier
      .post('/api/auth/sign-in/email')
      .send({email: 'bima@rianakesuma.id', password: 'BimaPassword2026!'})
      .expect(200);
    const bimaMe = await newCashier.get('/api/v1/pos/me').expect(200);
    assert.equal(bimaMe.body.user.showroom, 'Surabaya - Tunjungan Plaza');

    await owner.delete(`/api/v1/pos/staff/${created.body.user.id}`).expect(200);

    await owner.post('/api/auth/sign-out').set('Origin', 'http://localhost:3000').send({}).expect(200);
    await owner.get('/api/v1/pos/me').expect(401);
  });

  it('creates POS sales with server-side discount and cash change, handles void & stock restore', async () => {
    const app = makeApp();
    const owner = request.agent(app);
    await owner
      .post('/api/auth/sign-in/email')
      .send({email: DEV_OWNER_EMAIL, password: DEV_OWNER_PASSWORD})
      .expect(200);

    // Insufficient cash is rejected cleanly.
    await owner
      .post('/api/v1/pos/sales')
      .send({
        items: [{productId: 'BRK-021', size: 'M', quantity: 1}],
        payment: 'cash',
        discountType: 'none',
        discountValue: 0,
        amountTendered: 500_000,
        showroom: 'Solo - Kepatihan',
      })
      .expect(400);

    // Valid sale with 10% discount on BRK-021 (Rp 1.275.000 -> Rp 127.500 discount -> Rp 1.147.500 total).
    const saleRes = await owner
      .post('/api/v1/pos/sales')
      .send({
        items: [{productId: 'BRK-021', size: 'M', quantity: 1}],
        payment: 'cash',
        discountType: 'percent',
        discountValue: 10,
        discountReason: 'VIP Showroom',
        amountTendered: 1_200_000,
        customerName: 'Ibu Ratna',
        customerPhone: '0812 3456 7890',
        showroom: 'Solo - Kepatihan',
      })
      .expect(201);

    assert.match(saleRes.body.id, /^POS-\d{8}-[A-F0-9]{4}$/);
    assert.equal(saleRes.body.subtotal, 1_275_000);
    assert.equal(saleRes.body.discount, 127_500);
    assert.equal(saleRes.body.total, 1_147_500);
    assert.equal(saleRes.body.changeDue, 52_500);
    assert.equal(saleRes.body.status, 'paid');

    const afterSale = await request(app).get('/api/v1/products/BRK-021').expect(200);
    assert.equal(afterSale.body.stock.M, 0);

    // Overselling size M now fails with 409.
    await owner
      .post('/api/v1/pos/sales')
      .send({
        items: [{productId: 'BRK-021', size: 'M', quantity: 1}],
        payment: 'qris',
        discountType: 'none',
        discountValue: 0,
        showroom: 'Solo - Kepatihan',
      })
      .expect(409);

    // Online order appears in unified ledger and can be completed.
    const onlineOrder = await request(app)
      .post('/api/v1/orders')
      .send({
        name: 'Dewi Online',
        phone: '081299998888',
        shipping: 'ambil',
        payment: 'transfer',
        items: [{productId: 'BRK-021', size: 'L', quantity: 1}],
      })
      .expect(201);

    const onlineList = await owner.get('/api/v1/pos/sales?channel=online').expect(200);
    assert.equal(onlineList.body.items[0].id, onlineOrder.body.id);
    assert.equal(onlineList.body.items[0].status, 'test');

    const completedOnline = await owner
      .post(`/api/v1/pos/sales/${onlineOrder.body.id}/complete`)
      .send({paymentRef: 'BCA-8899'})
      .expect(200);
    assert.equal(completedOnline.body.status, 'paid');
    assert.equal(completedOnline.body.paymentRef, 'BCA-8899');

    // Void POS sale restores stock and cannot be voided twice.
    const voided = await owner
      .post(`/api/v1/pos/sales/${saleRes.body.id}/void`)
      .send({reason: 'Pelanggan tukar motif'})
      .expect(200);
    assert.equal(voided.body.status, 'void');

    await owner
      .post(`/api/v1/pos/sales/${saleRes.body.id}/void`)
      .send({reason: 'Double void'})
      .expect(409);

    const afterVoid = await request(app).get('/api/v1/products/BRK-021').expect(200);
    assert.equal(afterVoid.body.stock.M, 1);

    // Summary includes completed online order and excludes voided sale from revenue.
    const summary = await owner.get('/api/v1/pos/summary?range=today&showroom=all').expect(200);
    assert.equal(summary.body.paidCount, 1);
    assert.equal(summary.body.voidCount, 1);
    assert.equal(summary.body.netRevenue, onlineOrder.body.total);
    assert.equal(summary.body.cashDrawerTotal, 0);
  });

  it('adjusts product stock and logs audit trail', async () => {
    const app = makeApp();
    const owner = request.agent(app);
    await owner
      .post('/api/auth/sign-in/email')
      .send({email: DEV_OWNER_EMAIL, password: DEV_OWNER_PASSWORD})
      .expect(200);

    const adj = await owner
      .patch('/api/v1/pos/products/BRK-021/stock')
      .send({size: 'M', quantity: 5, reason: 'Kiriman pengrajin Solo'})
      .expect(200);
    assert.equal(adj.body.product.stock.M, 5);
    assert.equal(adj.body.adjustment.delta, 4);

    const history = await owner.get('/api/v1/pos/stock-adjustments').expect(200);
    assert.equal(history.body.items.length, 1);
    assert.equal(history.body.items[0].reason, 'Kiriman pengrajin Solo');
  });

  it('seeds demo data when seedDemo is enabled and supports owner-only reset', async () => {
    const app = createApp({store: createMemoryStore(undefined, {seedDemo: true})});

    const cashier = request.agent(app);
    await cashier
      .post('/api/auth/sign-in/email')
      .send({email: DEV_CASHIER_EMAIL, password: DEV_CASHIER_PASSWORD})
      .expect(200);
    await cashier.post('/api/v1/pos/demo/reset').send({}).expect(403);

    const owner = request.agent(app);
    await owner
      .post('/api/auth/sign-in/email')
      .send({email: DEV_OWNER_EMAIL, password: DEV_OWNER_PASSWORD})
      .expect(200);

    const seededSales = await owner.get('/api/v1/pos/sales').expect(200);
    assert.equal(seededSales.body.items.length, 7);

    const todaySummary = await owner.get('/api/v1/pos/summary?range=today&showroom=all').expect(200);
    assert.equal(todaySummary.body.paidCount, 3);
    assert.equal(todaySummary.body.pendingOnlineCount, 1);
    assert.equal(todaySummary.body.voidCount, 1);
    assert.ok(todaySummary.body.netRevenue > 0);

    const weekSummary = await owner.get('/api/v1/pos/summary?range=7d&showroom=all').expect(200);
    assert.equal(weekSummary.body.paidCount, 5);

    const beforeProduct = await request(app).get('/api/v1/products/BRK-021').expect(200);
    assert.equal(beforeProduct.body.stock.M, 1);

    await owner
      .post('/api/v1/pos/sales')
      .send({
        items: [{productId: 'BRK-021', size: 'M', quantity: 1}],
        payment: 'qris',
        discountType: 'none',
        discountValue: 0,
        showroom: 'Solo - Kepatihan',
      })
      .expect(201);

    const depleted = await request(app).get('/api/v1/products/BRK-021').expect(200);
    assert.equal(depleted.body.stock.M, 0);

    await owner.post('/api/v1/pos/demo/reset').send({}).expect(200);

    const restored = await request(app).get('/api/v1/products/BRK-021').expect(200);
    assert.equal(restored.body.stock.M, 1);
    const afterResetSales = await owner.get('/api/v1/pos/sales').expect(200);
    assert.equal(afterResetSales.body.items.length, 7);
  });
});
