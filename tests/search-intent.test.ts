import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {shouldAskAssistant} from '../src/lib/search-intent';

describe('unified search intent routing', () => {
  it('stays in catalog search for empty queries and short matching keywords', () => {
    assert.equal(shouldAskAssistant('', {matchCount: 0}), false);
    assert.equal(shouldAskAssistant('   ', {matchCount: 0}), false);
    assert.equal(shouldAskAssistant('parang', {matchCount: 4}), false);
    assert.equal(shouldAskAssistant('kemeja pria', {matchCount: 8}), false);
    assert.equal(shouldAskAssistant('batik tulis sutra', {matchCount: 3}), false);
    assert.equal(shouldAskAssistant('outer untuk kondangan', {matchCount: 2}), false);
    assert.equal(shouldAskAssistant('IFW 2026', {matchCount: 9}), false);
  });

  it('keeps full pasted product titles in catalog search when matched', () => {
    assert.equal(
      shouldAskAssistant('Atasan Kemeja Kerja Pria Batik Katun Motif Parang', {matchCount: 1, exactTitleMatch: true}),
      false,
    );
  });

  it('routes zero-match queries to the assistant instead of a dead-end catalog page', () => {
    assert.equal(shouldAskAssistant('batik motif naga warna ungu', {matchCount: 0}), true);
    assert.equal(shouldAskAssistant('seragam kantor 20 pcs', {matchCount: 0}), true);
  });

  it('routes questions, budget constraints, sizing, care, and store policy queries to the assistant even when keywords match', () => {
    assert.equal(shouldAskAssistant('kemeja parang ada ukuran L?', {matchCount: 3}), true);
    assert.equal(shouldAskAssistant('cara cuci batik sutra', {matchCount: 4}), true);
    assert.equal(shouldAskAssistant('kemeja kondangan di bawah 1 juta', {matchCount: 2}), true);
    assert.equal(shouldAskAssistant('rekomendasi outer untuk kondangan', {matchCount: 2}), true);
    assert.equal(shouldAskAssistant('ongkir ke surabaya berapa', {matchCount: 0}), true);
    assert.equal(shouldAskAssistant('how to wash silk batik', {matchCount: 4}), true);
    assert.equal(shouldAskAssistant('dress under 2jt', {matchCount: 2}), true);
  });

  it('routes long natural-language sentences without exact title matches to the assistant', () => {
    assert.equal(shouldAskAssistant('mau cari kemeja pria untuk acara formal malam', {matchCount: 2, exactTitleMatch: false}), true);
  });
});
