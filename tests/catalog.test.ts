import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {describe, it} from 'node:test';
import {careGuide, filterProducts, isIfwProduct, seedProducts as all} from '../shared/catalog';
import {en, id} from '../src/lib/i18n/messages';

const byId = (pid: string) => all.find(p => p.id === pid)!;
const search = (q: string) => filterProducts(all, {q});

describe('catalog search', () => {
  for (const [lang, messages] of [['id', id], ['en', en]] as const) {
    for (const key of Object.keys(messages).filter(k => k.startsWith('search.hint')) as (keyof typeof messages)[]) {
      it(`finds products for ${lang} ${key}: ${messages[key]}`, () => {
        assert.ok(search(messages[key]).length > 0);
      });
    }
  }

  it('requires every word and drops filler words', () => {
    const rows = search('cari outer untuk kondangan');
    assert.ok(rows.length > 0);
    assert.ok(rows.every(p => p.category === 'outer' && p.occasions.includes('formal')));
    assert.equal(search('kemeja pria').length, all.filter(p => p.category === 'kemeja-pria').length);
    assert.equal(search('batik').length, all.length);
  });

  it('matches occasion synonyms, IFW and either side of atau', () => {
    assert.ok(search('kantor').every(p => p.occasions.includes('semi-formal') || /kerja|kantor/i.test(`${p.name} ${p.sourceName}`)));
    assert.ok(search('wisuda').every(p => p.occasions.includes('formal')));
    assert.deepEqual(search('IFW').map(p => p.id), all.filter(isIfwProduct).map(p => p.id));
    const either = search('kebaya atau brokat');
    assert.ok(either.some(p => p.category === 'kebaya') && either.some(p => p.material === 'Brokat'));
  });
});

describe('catalog fields', () => {
  it('keeps Request by PO as its own size mode', () => {
    const po = all.filter(p => p.sizeMode === 'request_po');
    assert.equal(po.length, 35);
    assert.ok(po.every(p => p.preorder));
    assert.equal(byId('BRK-001').sizeChart, 'women');
    assert.equal(byId('BRK-005').sizeMode, 'stock');
    assert.equal(byId('BRK-011').sizeMode, 'all_size');
  });

  it('exposes size detail and variant prices, including the BRK-074 shawl', () => {
    const shawl = byId('BRK-074');
    assert.equal(shawl.priceFrom, 275_000);
    assert.deepEqual(shawl.variants?.map(v => [v.size, v.price, v.dimension]), [['S', 275_000, '130 x 30 cm'], ['M', 375_000, '160 x 45 cm'], ['L', 775_000, '175 x 85 cm']]);
    assert.match(shawl.sizeDetail!, /S \(130 x 30 cm\), M/);
    assert.equal(byId('BRK-070').priceFrom, 775_000);
    assert.equal(byId('BRK-011').sizeDetail, '200 cm x 105 cm');
    assert.equal(byId('BRK-089').sizeDetail, 'Lingkar dada 90 cm');
    assert.equal(byId('BRK-005').priceFrom, undefined);
  });

  it('marks simulated stock, team descriptions and care on every product', () => {
    for (const p of all) {
      assert.equal(p.stockSimulated, true, p.id);
      assert.equal(p.descriptionSource, 'tim', p.id);
      assert.ok(p.description && p.description.split('. ').length <= 3, p.id);
      assert.equal(p.care, careGuide, p.id);
      assert.ok(!p.name.includes('|') && p.sourceName, p.id);
    }
    assert.equal(byId('BRK-074').name, 'Selendang Batik Sutra');
    assert.equal(byId('BRK-074').sourceName, 'Silk Batik Shawl');
  });

  it('points every image_url at an existing photo', () => {
    const rows = JSON.parse(readFileSync(new URL('../shared/data/catalog.json', import.meta.url), 'utf8')) as {image_url: string}[];
    for (const r of rows) assert.ok(existsSync(new URL(`../public${r.image_url}`, import.meta.url)), r.image_url);
  });
});
