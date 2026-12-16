import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {computeDiscount, formatPosReceiptText, suggestedCashAmounts, type PosSale} from '../shared/pos';

describe('POS domain helpers', () => {
  it('computes amount and percent discounts clamped to subtotal', () => {
    assert.equal(computeDiscount(1_000_000, 'none', 50), 0);
    assert.equal(computeDiscount(1_000_000, 'percent', 15), 150_000);
    assert.equal(computeDiscount(775_000, 'percent', 10), 77_500);
    assert.equal(computeDiscount(1_000_000, 'percent', 150), 1_000_000);
    assert.equal(computeDiscount(500_000, 'amount', 120_000), 120_000);
    assert.equal(computeDiscount(500_000, 'amount', 900_000), 500_000);
    assert.equal(computeDiscount(500_000, 'amount', -50), 0);
  });

  it('suggests up to 4 ascending deduplicated rupiah tender amounts', () => {
    const pills = suggestedCashAmounts(775_000);
    assert.equal(pills[0], 775_000);
    assert.ok(pills.length >= 2 && pills.length <= 4);
    assert.deepEqual(pills, [...new Set(pills)].sort((a, b) => a - b));
    assert.ok(pills.every(v => v >= 775_000));

    const small = suggestedCashAmounts(45_000);
    assert.equal(small[0], 45_000);
    assert.ok(small.includes(50_000));
    assert.ok(small.includes(100_000));
  });

  it('formats plain receipt text for WhatsApp without emoji or em dash', () => {
    const sale: PosSale = {
      id: 'POS-20261216-ABCD',
      createdAt: '2026-12-16T10:30:00.000Z',
      channel: 'pos',
      status: 'paid',
      customer: {name: 'Ibu Dewi', phone: '081234567890', email: null, address: null, city: null},
      shipping: 'ambil',
      payment: 'cash',
      paymentRef: null,
      note: null,
      items: [{productId: 'BRK-021', name: 'Kemeja Batik Sutra', size: 'M', quantity: 1, price: 1_275_000, lineTotal: 1_275_000}],
      subtotal: 1_275_000,
      discount: 127_500,
      discountReason: 'Member 10%',
      shippingFee: 0,
      total: 1_147_500,
      amountTendered: 1_200_000,
      changeDue: 52_500,
      showroom: 'Solo - Kepatihan',
      cashierId: 'u1',
      cashierName: 'Riana Kesuma',
      voidedAt: null,
      voidReason: null,
      voidedBy: null,
    };
    const text = formatPosReceiptText(sale);
    assert.match(text, /Batik Riana Kesuma/);
    assert.match(text, /Solo - Kepatihan/);
    assert.match(text, /POS-20261216-ABCD/);
    assert.match(text, /Ibu Dewi/);
    assert.match(text, /Kemeja Batik Sutra \(M\)/);
    assert.match(text, /Diskon:/);
    assert.match(text, /Kembalian:/);
    assert.doesNotMatch(text, /\u2014/);
  });
});
