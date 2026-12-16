import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {answerFromCatalog, parseBudget, parseChest, pricesAreReal} from '../shared/assistant';
import {categories, filterProducts, occasions, seedProducts as all, similarProducts, sizeOrder, totalStock, type Size} from '../shared/catalog';
import {shippingFor} from '../shared/pricing';
import {recommendSize} from '../shared/size';

const byId = (id: string) => all.find(p => p.id === id)!;

describe('dataset', () => {
  it('maps every Data Science product to a known category, occasion and size', () => {
    assert.equal(all.length, 78);
    for (const p of all) {
      assert.ok(categories.includes(p.category), p.id);
      assert.ok(p.occasions.length === 1 && occasions.includes(p.occasions[0]), p.id);
      assert.ok(Object.keys(p.stock).every(s => sizeOrder.includes(s as Size)), p.id);
    }
  });
});

describe('catalog filter', () => {
  it('combines filters', () => {
    const rows = filterProducts(all, {category: 'kemeja-pria', occasion: 'formal', inStock: true});
    assert.ok(rows.length > 0);
    assert.ok(rows.every(p => p.category === 'kemeja-pria' && p.occasions.includes('formal') && totalStock(p) > 0));
  });
  it('searches name, material, colour and labels, ignoring case', () => {
    assert.ok(filterProducts(all, {q: 'PARANG'}).some(p => p.id === 'BRK-009'));
    assert.ok(filterProducts(all, {q: 'batik tulis'}).every(p => p.technique === 'tulis'));
  });
  it('sorts by price both ways', () => {
    const up = filterProducts(all, {sort: 'termurah'}).map(p => p.price);
    assert.deepEqual(up, [...up].sort((a, b) => a - b));
    const down = filterProducts(all, {sort: 'termahal'}).map(p => p.price);
    assert.deepEqual(down, [...down].sort((a, b) => b - a));
  });
});

describe('similar products', () => {
  it('gives up to three in-stock items, same category first', () => {
    const soldOut = byId('BRK-007');
    const alt = similarProducts(soldOut, all, 3);
    assert.ok(alt.length <= 3 && alt.length > 0);
    assert.ok(alt.every(p => totalStock(p) > 0 && p.id !== soldOut.id));
    assert.equal(alt[0].category, soldOut.category);
  });
});

describe('template assistant', () => {
  it('answers about the open product', () => {
    const p = byId('BRK-005');
    assert.match(answerFromCatalog('harganya berapa?', all, p).text, /Rp 775\.000/);
    assert.match(answerFromCatalog('cara cucinya gimana', all, p).text, /lerak/);
    assert.match(answerFromCatalog('stok ukuran apa saja', all, p).text, /XL \(1\)/);
    assert.match(answerFromCatalog('bahannya apa', all, byId('BRK-001')).text, /belum tercatat/);
  });
  it('offers alternatives when the product is sold out, and pre-order only where allowed', () => {
    const a = answerFromCatalog('masih ada stok?', all, byId('BRK-007'));
    assert.match(a.text, /belum bisa pre-order/);
    assert.ok(a.productIds.length > 0 && a.productIds.length <= 3);
    assert.match(answerFromCatalog('masih ada stok?', all, byId('BRK-027')).text, /bisa pre-order \(/);
  });
  it('reads budgets in words', () => {
    assert.equal(parseBudget('budget 500 ribu'), 500_000);
    assert.equal(parseBudget('di bawah 1,5 juta'), 1_500_000);
    assert.equal(parseBudget('ada 3 warna?'), null);
    assert.equal(parseBudget('1 juta'), 1_000_000);
    assert.equal(parseBudget('500rb'), 500_000);
    assert.equal(parseBudget('96 kak'), null);
    assert.equal(parseBudget('750000', 'budget_max'), 750_000);
  });
  it('reads a chest size, and a bare number only while the chest question is open', () => {
    assert.equal(parseChest('lingkar dada 96'), 96);
    assert.equal(parseChest('ld 92,5 cm'), 92.5);
    assert.equal(parseChest('90cm'), null);
    assert.equal(parseChest('90cm', 'chest_cm'), 90);
    assert.equal(parseChest('kira2 96 kak', 'chest_cm'), 96);
    assert.equal(parseChest('96 atau 100', 'chest_cm'), null);
  });
  it('carries the size question to a suggestion, on a product page and without one', () => {
    const ask = answerFromCatalog('Cek ukuran saya', all);
    assert.deepEqual(ask.slots, {awaiting: 'chest_cm'});
    const general = answerFromCatalog('90cm', all, undefined, ask.slots);
    assert.match(general.text, /S untuk size chart perempuan, S untuk size chart pria/);
    assert.equal(general.slots?.awaiting, undefined);
    const p = byId('BRK-005');
    const onPage = answerFromCatalog('cek ukuran saya', all, p);
    assert.deepEqual(onPage.slots, {awaiting: 'chest_cm'});
    assert.match(answerFromCatalog('90 kak', all, p, onPage.slots).text, /disarankan untuk .*: S\. Ukuran S sedang habis\. Yang masih ada: XL\./);
    assert.deepEqual(answerFromCatalog('200', all, undefined, ask.slots).slots, {awaiting: 'chest_cm'});
    assert.match(answerFromCatalog('90', all).text, /hanya bisa menjawab/);
  });
  it('keeps the occasion when the next message only gives a budget or size', () => {
    const first = answerFromCatalog('kondangan', all);
    assert.deepEqual(first.slots, {occasion: 'formal'});
    const next = answerFromCatalog('1 juta', all, undefined, first.slots);
    assert.match(next.text, /untuk formal di bawah Rp 1\.000\.000/);
    for (const id of next.productIds) assert.ok(byId(id).price <= 1_000_000 && byId(id).occasions.includes('formal'));
    assert.match(answerFromCatalog('1 juta', all, undefined, {awaiting: 'budget_max', occasion: 'Formal'}).text, /untuk formal di bawah/);
    assert.match(answerFromCatalog('baju buat graduation', all).text, /untuk formal/);
    assert.doesNotMatch(answerFromCatalog('cari dress', all, undefined, first.slots).text, /untuk formal/);
  });
  it('suggests only in-stock products under the budget', () => {
    const a = answerFromCatalog('batik di bawah 1 juta', all);
    assert.ok(a.productIds.length > 0);
    for (const id of a.productIds) {
      const p = byId(id);
      assert.ok(p.price <= 1_000_000 && totalStock(p) > 0);
    }
  });
  it('declines questions outside the store', () => {
    assert.match(answerFromCatalog('siapa presiden indonesia?', all).text, /hanya bisa menjawab/);
  });
  it('never writes a price that is not in the catalog', () => {
    const questions = ['cari kemeja buat kondangan', 'batik di bawah 1 juta', 'ongkir berapa', 'dress untuk nikahan', 'lihat semua koleksi'];
    for (const q of questions) assert.ok(pricesAreReal(answerFromCatalog(q, all).text, all, q), q);
    for (const p of all) assert.ok(pricesAreReal(answerFromCatalog('harganya berapa', all, p).text, all), p.id);
  });
});

describe('number check', () => {
  it('flags a made-up price', () => {
    assert.equal(pricesAreReal('Harganya Rp 775.000', all), true);
    assert.equal(pricesAreReal('Harganya Rp 900.000', all), false);
    assert.equal(pricesAreReal('Tidak ada angka', all), true);
  });
});

describe('shipping', () => {
  it('is free from Rp 1.000.000 and for pickup', () => {
    assert.equal(shippingFor(999_999), 25_000);
    assert.equal(shippingFor(1_000_000), 0);
    assert.equal(shippingFor(10_000, true), 0);
  });
});

describe('size helper', () => {
  it('picks the smallest size whose chest fits the body plus 4 cm, one up for a loose fit', () => {
    assert.equal(recommendSize(92, 'women', 'pas'), 'S');
    assert.equal(recommendSize(92, 'women', 'longgar'), 'M');
    assert.equal(recommendSize(104, 'men', 'pas'), 'S');
    assert.equal(recommendSize(130, 'men', 'pas'), null);
  });
});
