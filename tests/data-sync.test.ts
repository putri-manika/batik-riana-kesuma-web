import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {describe, it} from 'node:test';
import {seedProducts} from '../shared/catalog';

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));

describe('web and AI data', () => {
  it('ship the same catalog', () => {
    const web = read('../shared/data/catalog.json');
    const ai = read('../ai/data/processed/catalog.json');
    const pick = (rows: Record<string, unknown>[]) => rows.map(r => [r.product_id, r.product_name, r.display_name, r.price_idr, r.stock, r.material]);
    assert.deepEqual(pick(web), pick(ai));
    assert.deepEqual(web, ai);
    assert.deepEqual(seedProducts.map(p => p.id), web.map((r: {product_id: string}) => r.product_id));
  });

  it('ship the same size charts', () => {
    assert.deepEqual(read('../shared/data/size_chart.json'), read('../ai/data/processed/size_chart.json'));
  });
});
