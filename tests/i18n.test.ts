import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {readStoredLocale} from '../src/lib/i18n/locale';
import {en, id} from '../src/lib/i18n/messages';

const keys = Object.keys(id) as (keyof typeof id)[];
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();

describe('i18n messages', () => {
  it('has the same keys in Indonesian and English', () => {
    assert.deepEqual(Object.keys(en).sort(), [...keys].sort());
  });
  it('has no empty text', () => {
    for (const k of keys) {
      assert.ok(id[k].trim(), `id ${k}`);
      assert.ok(en[k].trim(), `en ${k}`);
    }
  });
  it('uses the same placeholders in both languages', () => {
    for (const k of keys) assert.deepEqual(placeholders(en[k]), placeholders(id[k]), k);
  });
});

describe('locale storage', () => {
  it('falls back to Indonesian when nothing is stored', () => {
    assert.equal(readStoredLocale(), 'id');
  });
});