import assert from 'node:assert/strict';
import fs from 'node:fs';
import {describe, it} from 'node:test';
import {answerFromCatalog, careGuide, defaultFollowUps, faq, faqAnswer, pricesAreReal} from '../shared/assistant';
import {seedProducts as all} from '../shared/catalog';
import sharedFaq from '../shared/data/faq.json';
import {formatRupiah} from '../shared/format';
import {FREE_SHIPPING_MIN, PREORDER, SHIPPING_FEE, shippingFor} from '../shared/pricing';

type FaqRow = {faq_id: string; answer: string; source_type: string; status: string; notes: string | null};
const aiFaq = JSON.parse(fs.readFileSync(new URL('../ai/data/processed/faq.json', import.meta.url), 'utf8')) as FaqRow[];
const notAvailable = /^Mohon maaf, informasi tersebut belum tersedia\./;

describe('one FAQ source', () => {
  it('keeps shared/data/faq.json equal to the ready rows of the AI FAQ', () => {
    assert.deepEqual(sharedFaq, aiFaq.filter(f => f.status === 'siap'));
  });
  it('builds every template FAQ answer from the dataset word for word', () => {
    const answers = new Set(sharedFaq.map(f => f.answer));
    for (const f of faq) {
      if (f.answer === careGuide) continue;
      assert.ok(answers.has(f.answer), f.id);
    }
    assert.equal(careGuide, ['FAQ-018', 'FAQ-019', 'FAQ-020'].map(faqAnswer).join(' '));
  });
  it('labels every team assumption', () => {
    for (const f of sharedFaq.filter(r => r.source_type === 'asumsi_tim' && Number(r.faq_id.slice(4)) >= 26)) {
      assert.match(f.notes ?? '', /^asumsi tim untuk prototipe/, f.faq_id);
    }
  });
  it('states the same shipping and pre-order rules the checkout applies', () => {
    assert.equal(faqAnswer('FAQ-026'), `Ongkir ${formatRupiah(SHIPPING_FEE)} untuk belanja di bawah ${formatRupiah(FREE_SHIPPING_MIN)}. Belanja minimal ${formatRupiah(FREE_SHIPPING_MIN)} gratis ongkir.`);
    assert.equal(shippingFor(FREE_SHIPPING_MIN - 1), SHIPPING_FEE);
    assert.equal(shippingFor(FREE_SHIPPING_MIN), 0);
    assert.equal(shippingFor(1, true), 0);
    assert.equal(faqAnswer('FAQ-029'), `Estimasi pengerjaan pre-order ${PREORDER.days}. Pembayarannya ${PREORDER.deposit}.`);
  });
});

describe('template answers to store questions', () => {
  const cases: [string, string][] = [
    ['ongkir berapa', 'FAQ-026'], ['Ongkir berapa?', 'FAQ-026'], ['ada gratis ongkir?', 'FAQ-026'],
    ['bisa retur?', 'FAQ-016'], ['Syarat retur', 'FAQ-016'], ['bisa tukar ukuran?', 'FAQ-016'],
    ['bisa bayar cod?', 'FAQ-028'], ['bisa ambil di showroom?', 'FAQ-027'], ['berapa lama pre-order?', 'FAQ-029'],
    ['bisa pre-order?', 'FAQ-007'], ['showroom di mana?', 'FAQ-005'], ['harus video unboxing?', 'FAQ-017'],
    ['pesanan bisa dibatalkan?', 'FAQ-015'], ['boleh masuk mesin cuci?', 'FAQ-019'],
  ];
  for (const [q, id] of cases) {
    it(`answers "${q}" with ${id}`, () => assert.equal(answerFromCatalog(q, all).text, faqAnswer(id)));
  }
  it('gives the shared care guide for washing questions', () => {
    assert.equal(answerFromCatalog('Cara merawat batik', all).text, careGuide);
  });
  for (const q of ['showroom buka jam berapa?', 'Bedanya batik tulis dan cap', 'ada diskon?', 'kirim ke luar negeri bisa?', 'berapa lama pengiriman?']) {
    it(`says "${q}" is not available yet`, () => {
      const a = answerFromCatalog(q, all);
      assert.match(a.text, notAvailable);
      assert.deepEqual(a.followUps, ['Hubungi admin']);
    });
  }
  it('drops promises the FAQ does not make', () => {
    const questions = ['ongkir berapa', 'bisa retur?', 'bisa tukar ukuran?', 'showroom di mana?', 'bisa bayar cod?', 'bisa pre-order?', 'cara merawat batik', 'Bedanya batik tulis dan cap'];
    for (const q of questions) assert.doesNotMatch(answerFromCatalog(q, all).text, /7 hari|Kepatihan|1 sampai 2 hari|2 sampai 5 hari|cap tembaga|canting/, q);
  });
  it('checks every rupiah amount in FAQ answers', () => {
    for (const f of sharedFaq) assert.ok(pricesAreReal(f.answer, all), f.faq_id);
  });
});

describe('register', () => {
  it('addresses the shopper as Anda', () => {
    const p = all.find(x => x.id === 'BRK-005')!;
    const texts = [
      ...['halo', '🙏', 'siapa presiden indonesia?', 'makasih', 'cek ukuran saya', 'mau komplain', 'hubungi admin', 'BRK-999', 'batik di bawah 1 juta', 'kebaya di bawah 100 ribu'].map(q => answerFromCatalog(q, all).text),
      ...['stok ukuran apa saja', 'bahannya apa', 'cara merawatnya'].map(q => answerFromCatalog(q, all, p).text),
      answerFromCatalog('masih ada stok?', all, all.find(x => x.id === 'BRK-027')).text,
    ];
    for (const text of texts) assert.doesNotMatch(text, /\b(kamu|aku|pesanmu)\b/i, text);
    assert.ok(texts.some(t => /\bAnda\b/.test(t)));
  });
  it('offers follow-ups the AI service also answers', () => {
    assert.deepEqual(defaultFollowUps, ['Cari kemeja buat kondangan', 'Batik di bawah 1 juta', 'Cara merawat batik']);
  });
});
