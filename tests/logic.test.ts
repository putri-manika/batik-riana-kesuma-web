import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {answerFromCatalog, parseBudget, pricesAreReal} from '../shared/assistant';
import {filterProducts, seedProducts as all, similarProducts, totalStock} from '../shared/catalog';
import {shippingFor} from '../shared/pricing';
import {recommendSize} from '../src/lib/size';

const byId = (id: string) => all.find(p => p.id === id)!;

describe('catalog filter', () => {
  it('combines filters', () => {
    const rows = filterProducts(all, {category: 'men', occasion: 'kerja', inStock: true});
    assert.ok(rows.length > 0);
    assert.ok(rows.every(p => p.category === 'men' && p.occasions.includes('kerja') && totalStock(p) > 0));
  });
  it('searches name, motif, colour and labels, ignoring case', () => {
    assert.ok(filterProducts(all, {q: 'PARANG'}).some(p => p.id === 'kemeja-parang-slim-fit'));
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
    const soldOut = byId('outer-pria-truntum-hitam');
    const alt = similarProducts(soldOut, all, 3);
    assert.ok(alt.length <= 3 && alt.length > 0);
    assert.ok(alt.every(p => totalStock(p) > 0 && p.id !== soldOut.id));
    assert.equal(alt[0].category, soldOut.category);
  });
});

describe('template assistant', () => {
  it('answers about the open product', () => {
    const p = byId('kemeja-parang-slim-fit');
    assert.match(answerFromCatalog('harganya berapa?', all, p).text, /Rp 925\.000/);
    assert.match(answerFromCatalog('cara cucinya gimana', all, p).text, /Cuci terbalik/);
    assert.match(answerFromCatalog('stok ukuran apa saja', all, p).text, /M \(5\)/);
  });
  it('offers pre-order and alternatives when the product is sold out', () => {
    const a = answerFromCatalog('masih ada stok?', all, byId('outer-pria-truntum-hitam'));
    assert.match(a.text, /pre-order/);
    assert.ok(a.productIds.length > 0 && a.productIds.length <= 3);
  });
  it('reads budgets in words', () => {
    assert.equal(parseBudget('budget 500 ribu'), 500_000);
    assert.equal(parseBudget('di bawah 1,5 juta'), 1_500_000);
    assert.equal(parseBudget('ada 3 warna?'), null);
  });
  it('suggests only in-stock products under the budget', () => {
    const a = answerFromCatalog('hadiah di bawah 500 ribu', all);
    for (const id of a.productIds) {
      const p = byId(id);
      assert.ok(p.price <= 500_000 && totalStock(p) > 0);
    }
  });
  it('declines questions outside the store', () => {
    assert.match(answerFromCatalog('siapa presiden indonesia?', all).text, /hanya bisa menjawab/);
  });
  it('never writes a price that is not in the catalog', () => {
    const questions = ['cari kemeja buat kondangan', 'hadiah di bawah 500 ribu', 'ongkir berapa', 'kebaya untuk nikahan', 'lihat semua koleksi'];
    for (const q of questions) assert.ok(pricesAreReal(answerFromCatalog(q, all).text, all, q), q);
    for (const p of all) assert.ok(pricesAreReal(answerFromCatalog('harganya berapa', all, p).text, all), p.id);
  });
});

describe('number check', () => {
  it('flags a made-up price', () => {
    assert.equal(pricesAreReal('Harganya Rp 925.000', all), true);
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
  it('picks by the larger of height and weight, one up for a loose fit', () => {
    assert.equal(recommendSize(160, 50, 'pas'), 'M');
    assert.equal(recommendSize(160, 75, 'pas'), 'XL');
    assert.equal(recommendSize(160, 50, 'longgar'), 'L');
    assert.equal(recommendSize(190, 120, 'longgar'), 'XXL');
  });
});
