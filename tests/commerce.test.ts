import assert from 'node:assert/strict';
import {beforeEach, describe, it} from 'node:test';
import {categories, seedProducts, type Product} from '../shared/catalog';
import {completeTheLook, pairings} from '../src/lib/commerce';
import {readWishlist, restoreWishlist, toggleWishlist} from '../src/lib/wishlist';

const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
  },
});

const firstOf = (category: Product['category']) => seedProducts.find(p => p.category === category) as Product;

describe('complete the look', () => {
  it('pairs every category with other categories that exist in the catalog', () => {
    for (const c of categories) {
      assert.ok(pairings[c].length > 0, c);
      for (const partner of pairings[c]) {
        assert.notEqual(partner, c);
        assert.ok(seedProducts.some(p => p.category === partner), `${c} -> ${partner}`);
      }
    }
  });

  it('suggests kain or selendang for a kebaya, and outer for a dress', () => {
    const kebaya = firstOf('kebaya');
    const forKebaya = completeTheLook([kebaya], seedProducts, 4);
    assert.ok(forKebaya.length > 0);
    assert.ok(forKebaya.every(p => p.category === 'kain' || p.category === 'shawl'));
    assert.deepEqual(new Set(forKebaya.slice(0, 2).map(p => p.category)), new Set(['kain', 'shawl']));
    const forDress = completeTheLook([firstOf('dress')], seedProducts, 3);
    assert.ok(forDress.length > 0 && forDress.every(p => p.category === 'outer'));
  });

  it('suggests kain for a men shirt and keeps the limit', () => {
    const picks = completeTheLook([firstOf('kemeja-pria')], seedProducts, 3);
    assert.equal(picks.length, 3);
    assert.ok(picks.every(p => p.category === 'kain'));
  });

  it('leaves out the source products, items already in the cart and their categories', () => {
    const blouse = firstOf('blouse');
    const kain = firstOf('kain');
    const all = completeTheLook([blouse], seedProducts, 99);
    const skipped = all[0].id;
    const picks = completeTheLook([blouse], seedProducts, 99, [skipped]);
    assert.ok(!picks.some(p => p.id === skipped || p.id === blouse.id));
    const withKain = completeTheLook([blouse, kain], seedProducts, 99);
    assert.ok(!withKain.some(p => p.category === 'blouse' || p.category === 'kain'));
  });

  it('only suggests products that can be ordered', () => {
    const soldOut = {...firstOf('kain'), id: 'X-1', stock: {'All size': 0}, preorder: false, sizeMode: 'all_size'} as Product;
    const picks = completeTheLook([firstOf('kemeja-pria')], [soldOut], 3);
    assert.deepEqual(picks, []);
  });
});

describe('wishlist storage', () => {
  beforeEach(() => store.clear());

  it('starts empty and survives broken storage', () => {
    assert.deepEqual(readWishlist(), []);
    store.set('brk-favorites', '{oops');
    assert.deepEqual(readWishlist(), []);
    store.set('brk-favorites', JSON.stringify(['BRK-001', 7, null]));
    assert.deepEqual(readWishlist(), ['BRK-001']);
  });

  it('toggles a product on and off, newest first', () => {
    assert.equal(toggleWishlist('BRK-001'), true);
    assert.equal(toggleWishlist('BRK-002'), true);
    assert.deepEqual(readWishlist(), ['BRK-002', 'BRK-001']);
    assert.equal(toggleWishlist('BRK-001'), false);
    assert.deepEqual(readWishlist(), ['BRK-002']);
  });

  it('returns the same list until it changes', () => {
    toggleWishlist('BRK-003');
    assert.equal(readWishlist(), readWishlist());
  });

  it('restores a removed product at its previous index without duplicates', () => {
    toggleWishlist('BRK-001');
    toggleWishlist('BRK-002');
    toggleWishlist('BRK-003');
    toggleWishlist('BRK-002');
    assert.deepEqual(readWishlist(), ['BRK-003', 'BRK-001']);
    restoreWishlist('BRK-002', 1);
    assert.deepEqual(readWishlist(), ['BRK-003', 'BRK-002', 'BRK-001']);
    restoreWishlist('BRK-002', 0);
    assert.deepEqual(readWishlist(), ['BRK-002', 'BRK-003', 'BRK-001']);
  });
});
