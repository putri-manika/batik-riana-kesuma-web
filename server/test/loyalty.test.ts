import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import request from 'supertest';
import {loyaltySummary, maskPhone, normalizePhone} from '../../shared/loyalty';
import {createApp} from '../src/app';
import {createMemoryStore} from '../src/store/memory';

describe('loyalty rule', () => {
  it('gives one point per Rp 10.000 and moves up at 100 and 300 points', () => {
    assert.deepEqual(loyaltySummary('081234567890', []), {
      phone: '0812*****890', orders: 0, totalSpent: 0, points: 0, tier: 'Kerabat', nextTier: 'Sahabat', pointsToNext: 100,
    });
    assert.partialDeepStrictEqual(loyaltySummary('081234567890', [999_999]), {points: 99, tier: 'Kerabat', pointsToNext: 1});
    assert.partialDeepStrictEqual(loyaltySummary('081234567890', [600_000, 400_000]), {orders: 2, points: 100, tier: 'Sahabat', nextTier: 'Keluarga', pointsToNext: 200});
    assert.partialDeepStrictEqual(loyaltySummary('081234567890', [3_000_000]), {points: 300, tier: 'Keluarga', nextTier: null, pointsToNext: null});
  });

  it('treats +62 and 0 numbers as the same phone', () => {
    assert.equal(normalizePhone('+62 812-3456-7890'), '081234567890');
    assert.equal(maskPhone('+6281234567890'), '0812*****890');
  });
});

describe('GET /loyalty', () => {
  const order = (phone: string, productId: string, size = 'M') => ({
    name: 'Sari', phone, shipping: 'ambil', payment: 'transfer', items: [{productId, size, quantity: 1}],
  });

  it('sums the orders placed with the same phone number', async () => {
    const app = createApp({store: createMemoryStore()});
    const a = await request(app).post('/api/v1/orders').send(order('081234567890', 'BRK-021')).expect(201);
    const b = await request(app).post('/api/v1/orders').send(order('+62 812 3456 7890', 'BRK-030')).expect(201);
    await request(app).post('/api/v1/orders').send(order('081299998888', 'BRK-005', 'XL')).expect(201);
    const res = await request(app).get('/api/v1/loyalty').query({phone: '0812-3456-7890'}).expect(200);
    const totalSpent = a.body.total + b.body.total;
    assert.deepEqual(res.body, loyaltySummary('081234567890', [a.body.total, b.body.total]));
    assert.equal(res.body.orders, 2);
    assert.equal(res.body.totalSpent, totalSpent);
    assert.equal(res.body.phone, '0812*****890');
  });

  it('leaves voided orders out', async () => {
    const store = createMemoryStore();
    const app = createApp({store});
    const a = await request(app).post('/api/v1/orders').send(order('081234567890', 'BRK-021')).expect(201);
    await store.voidPosSale(a.body.id, 'Dibatalkan pembeli', {id: 'owner', name: 'Owner'});
    const res = await request(app).get('/api/v1/loyalty').query({phone: '081234567890'}).expect(200);
    assert.equal(res.body.orders, 0);
  });

  it('answers zero for a phone without orders and 400 for a bad phone', async () => {
    const app = createApp({store: createMemoryStore()});
    const empty = await request(app).get('/api/v1/loyalty').query({phone: '081311112222'}).expect(200);
    assert.equal(empty.body.orders, 0);
    assert.equal(empty.body.tier, 'Kerabat');
    const bad = await request(app).get('/api/v1/loyalty').query({phone: '12345'}).expect(400);
    assert.deepEqual(bad.body.details.map((d: {field: string}) => d.field), ['phone']);
    await request(app).get('/api/v1/loyalty').expect(400);
  });
});
