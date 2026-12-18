// End-to-end checks of the main store flow in a real browser, on a phone width
// and a desktop width. Start the API (cd server && npm run dev) and the web app
// (npm run dev) first, then run: npm run e2e
// Uses CHROME_PATH, system Chrome/Chromium, or Playwright's cached shell.
import assert from 'node:assert/strict';
import {existsSync, readdirSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {after, before, describe, it} from 'node:test';
import {chromium} from 'playwright-core';

const BASE = process.env.E2E_URL ?? 'http://localhost:5173';

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const candidates = process.platform === 'darwin'
    ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium']
    : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  const system = candidates.find(existsSync);
  if (system) return system;
  const pwRoot = join(homedir(), process.platform === 'darwin' ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright');
  if (existsSync(pwRoot)) {
    for (const dir of readdirSync(pwRoot)) {
      if (!dir.startsWith('chromium')) continue;
      for (const rel of [
        'chrome-headless-shell-mac-arm64/chrome-headless-shell',
        'chrome-headless-shell-mac-x64/chrome-headless-shell',
        'chrome-headless-shell-linux/chrome-headless-shell',
        'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
        'chrome-linux/chrome',
      ]) {
        const full = join(pwRoot, dir, rel);
        if (existsSync(full)) return full;
      }
    }
  }
  return undefined;
}

const CHROME = findChrome();

let browser;
before(async () => { browser = await chromium.launch({...(CHROME ? {executablePath: CHROME} : {}), args: ['--no-sandbox']}); });
after(() => browser?.close());

async function open(width, path = '/') {
  const page = await browser.newPage({viewport: {width, height: 900}});
  page.setDefaultTimeout(8_000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.goto(BASE + path, {waitUntil: 'networkidle'});
  return {page, errors};
}

// Each run buys real stock from the API, so pick a line that still has some.
async function inStockLine() {
  const res = await fetch(`${BASE}/api/v1/products?inStock=1`);
  const {items} = await res.json();
  for (const p of items) for (const [size, n] of Object.entries(p.stock)) if (n > 0) return {productId: p.id, size, quantity: 1, price: p.price};
  throw new Error('No stock left. Restart the API to reset the sample data.');
}

const rupiah = n => `Rp ${n.toLocaleString('id-ID')}`;

const putInCart = (page, lines) => page.evaluate(l => localStorage.setItem('brk-cart', JSON.stringify(l)), lines);

async function fillCheckout(page) {
  await page.getByLabel('Nama lengkap').fill('Sinta Dewi');
  await page.getByLabel('Nomor WhatsApp').fill('0812 3456 7890');
  await page.getByRole('textbox', {name: 'Alamat'}).fill('Jl. Slamet Riyadi No. 12, Kepatihan');
  await page.getByLabel('Kota').fill('Solo');
}

for (const width of [390, 1280]) {
  describe(`store at ${width}px`, () => {
    it('renders all primary pages without horizontal overflow', async () => {
      const {page, errors} = await open(width, '/');
      await putInCart(page, [{productId: 'BRK-021', size: 'M', quantity: 1}]);
      for (const path of ['/', '/katalog', '/produk/BRK-021', '/keranjang', '/checkout', '/pesanan', '/favorit']) {
        await page.goto(BASE + path, {waitUntil: 'networkidle'});
        await page.locator('h1').first().waitFor();
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert.ok(overflow <= 0, `horizontal overflow (${overflow}px) on ${path} at ${width}px`);
      }
      assert.deepEqual(errors, []);
      await page.close();
    });

    it('browses, filters and shows a clear message when nothing matches', async () => {
      const {page, errors} = await open(width, '/katalog');
      await page.getByRole('heading', {name: 'Semua koleksi'}).waitFor();
      const womensTab = page.getByRole('radio', {name: 'Kemeja wanita'});
      const tabBox = await womensTab.boundingBox();
      assert.ok(tabBox && tabBox.width >= 60, `Kemeja wanita category tab should not be crushed (width=${tabBox?.width})`);
      await page.getByRole('searchbox', {name: 'Cari koleksi'}).fill('tidakadaprodukini');
      await page.getByText('Belum ada batik yang cocok').waitFor();
      await page.getByRole('button', {name: 'Hapus semua filter'}).click();
      await page.getByRole('link', {name: 'Atasan Kemeja Kerja Pria Batik Katun Motif Parang'}).waitFor();
      assert.deepEqual(errors, []);
      await page.close();
    });

    it('returns to the top when a link points to the catalog that is already open', async () => {
      const {page, errors} = await open(width, '/katalog');
      const toFooter = async () => {
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await page.waitForFunction(() => window.scrollY > 1000);
      };
      const link = page.locator('footer').getByRole('link', {name: 'Stok tersedia'});
      for (let i = 0; i < 2; i++) {
        await toFooter();
        await link.click();
        await page.waitForURL(/stok=1/);
        await page.waitForFunction(() => window.scrollY === 0);
      }
      assert.deepEqual(errors, []);
      await page.close();
    });

    it('hides size check on one-size items and shows the product photo', async () => {
      const {page, errors} = await open(width, '/produk/BRK-015');
      assert.equal(await page.getByRole('button', {name: 'Cek ukuran saya'}).count(), 0);
      const photo = page.getByRole('img', {name: /Foto Kain Batik Tulis Sarimbit/});
      await photo.waitFor();
      assert.ok(await photo.evaluate(img => img.complete && img.naturalWidth > 0));
      assert.deepEqual(errors, []);
      await page.close();
    });

    it('adds a product to the cart and removes it', async () => {
      const {page, errors} = await open(width, '/produk/BRK-021');
      await page.getByRole('radio', {name: 'L', exact: true}).click();
      await page.getByRole('button', {name: 'Tambah ke keranjang'}).click();
      await page.goto(`${BASE}/keranjang`, {waitUntil: 'networkidle'});
      await page.getByText('Rp 1.275.000').first().waitFor();
      await page.getByRole('button', {name: /Hapus/}).first().click();
      await page.getByText('Keranjang Anda masih kosong').waitFor();
      assert.deepEqual(errors, []);
      await page.close();
    });

    it('saves a favorite and lists it on the favorites page', async () => {
      const {page, errors} = await open(width, '/produk/BRK-021');
      await page.locator('header').getByRole('button', {name: 'Favorit, 0 produk'}).waitFor();
      await page.locator('main').getByRole('button', {name: /^Simpan .* ke favorit$/}).first().click();
      await page.locator('header').getByRole('button', {name: 'Favorit, 1 produk'}).click();
      await page.waitForURL(/\/favorit$/);
      await page.getByRole('heading', {name: 'Favorit'}).waitFor();
      await page.getByRole('button', {name: 'Kirim daftar ke admin WhatsApp'}).waitFor();
      await page.locator('main').getByRole('button', {name: /^Simpan .* ke favorit$/}).first().click();
      await page.getByText('Belum ada favorit').waitFor();
      await page.getByRole('button', {name: 'Urungkan'}).click();
      await page.getByRole('button', {name: 'Kirim daftar ke admin WhatsApp'}).waitFor();
      assert.deepEqual(errors, []);
      await page.close();
    });

    it('orders a made-to-order piece over WhatsApp instead of the cart', async () => {
      const {page, errors} = await open(width, '/produk/BRK-001');
      await page.getByText('Dibuat sesuai pesanan (PO)').first().waitFor();
      const href = await page.getByRole('button', {name: 'Pesan lewat WhatsApp'}).first().getAttribute('href');
      assert.match(href, /^https:\/\/wa\.me\/\d+\?text=.*BRK-001/);
      assert.equal(await page.getByRole('button', {name: 'Tambah ke keranjang'}).count(), 0);
      assert.deepEqual(errors, []);
      await page.close();
    });

    it('blocks an incomplete checkout, then creates a test order with a summary', async () => {
      const {page, errors} = await open(width);
      const {price, ...line} = await inStockLine();
      await putInCart(page, [line]);
      await page.goto(`${BASE}/checkout`, {waitUntil: 'networkidle'});
      await page.getByRole('button', {name: 'Buat pesanan uji coba'}).click();
      await page.getByText('Tulis nama penerima.').waitFor();
      await fillCheckout(page);
      await page.getByRole('button', {name: 'Buat pesanan uji coba'}).click();
      const title = page.getByText(/Pesanan uji coba BRK-[A-F0-9]{8} tercatat/);
      await title.waitFor();
      const total = price + (price >= 1_000_000 ? 0 : 25_000);
      assert.ok(await page.getByText(rupiah(total)).last().isVisible(), `total ${rupiah(total)} shown`);
      const id = (await title.textContent()).match(/BRK-[A-F0-9]{8}/)[0];
      await page.getByText('Dari pesanan ini').waitFor();
      await page.getByRole('button', {name: 'Cek pesanan'}).last().click();
      await page.getByText(`Pesanan ${id}`).waitFor();
      await page.getByText('Uji coba', {exact: true}).waitFor();
      assert.deepEqual(errors, []);
      await page.close();
    });

    it('shows the server message when stock ran out during checkout', async () => {
      const {page} = await open(width);
      await putInCart(page, [{productId: 'BRK-021', size: 'M', quantity: 1}]);
      await page.route('**/api/v1/orders', r => r.fulfill({status: 409, contentType: 'application/json', body: JSON.stringify({error: 'out_of_stock', message: 'Stok berubah. Kurangi jumlah atau pilih ukuran lain.'})}));
      await page.goto(`${BASE}/checkout`, {waitUntil: 'networkidle'});
      await fillCheckout(page);
      await page.getByRole('button', {name: 'Buat pesanan uji coba'}).click();
      await page.getByText('Stok berubah. Kurangi jumlah atau pilih ukuran lain.').waitFor();
      await page.close();
    });

    it('sends the open product with a chat question', async () => {
      const {page, errors} = await open(width, '/produk/BRK-005');
      let sent;
      page.on('request', r => { if (r.url().endsWith('/api/v1/chat')) sent = r.postDataJSON(); });
      await page.getByRole('button', {name: 'Tanya asisten batik'}).click();
      await page.getByText('Halo, ingin bertanya soal Atasan Kemeja Formal Kerja Pria Batik Katun?', {exact: false}).waitFor();
      await page.getByRole('button', {name: 'Bahannya apa?'}).click();
      await page.getByText(/Bahan Atasan Kemeja Formal Kerja Pria Batik Katun: Katun/).waitFor();
      assert.deepEqual(sent, {message: 'Bahannya apa?', lang: 'id', slots: {}, productId: 'BRK-005'});
      assert.deepEqual(errors, []);
      await page.close();
    });

    it('keeps working with template answers and a local order when the API is down', async () => {
      const page = await browser.newPage({viewport: {width, height: 900}});
      page.setDefaultTimeout(8_000);
      await page.route('**/api/v1/**', r => r.abort('connectionrefused'));
      await page.goto(`${BASE}/katalog`, {waitUntil: 'networkidle'});
      await page.getByText('Server katalog belum terhubung').waitFor();
      await page.getByRole('button', {name: 'Tanya asisten batik'}).click();
      await page.getByRole('button', {name: 'Cari kemeja buat kondangan'}).click();
      await page.getByText(/Server belum terhubung, jadi jawaban ini/).waitFor();
      await page.keyboard.press('Escape');
      await putInCart(page, [{productId: 'BRK-021', size: 'M', quantity: 1}]);
      await page.goto(`${BASE}/checkout`, {waitUntil: 'networkidle'});
      await fillCheckout(page);
      await page.getByRole('button', {name: 'Buat pesanan uji coba'}).click();
      await page.getByText(/hanya tersimpan di perangkat Anda/).waitFor();
      await page.close();
    });
  });
}

const chatReply = over => ({text: 'Siap, ini jawabannya.', products: [], followUps: [], slots: {}, source: 'ai', ...over});
const wait = ms => new Promise(r => setTimeout(r, ms));

async function openChat(path = '/') {
  const {page, errors} = await open(390, path);
  await page.getByRole('button', {name: 'Tanya asisten batik'}).click();
  const box = page.getByRole('textbox', {name: 'Pertanyaan untuk asisten'});
  await box.waitFor();
  return {page, errors, box, log: page.getByRole('log', {name: 'Percakapan dengan asisten'})};
}

async function ask(page, box, text) {
  await box.click();
  await box.fill(text);
  await page.keyboard.press('Enter');
}

function recordChat(page, answer) {
  const sent = [];
  page.route('**/api/v1/chat', async route => {
    const body = route.request().postDataJSON();
    sent.push(body);
    const out = await answer(body, sent.length);
    try { await route.fulfill({status: out.status ?? 200, contentType: 'application/json', body: JSON.stringify(out.body ?? out)}); } catch {}
  });
  return sent;
}

describe('chat at 390px', () => {
  it('answers slang, typos, size questions and emoji-only messages', async () => {
    const {items} = await (await fetch(`${BASE}/api/v1/products?inStock=1`)).json();
    const p = items.findLast(x => Object.entries(x.stock).some(([s, n]) => s !== 'All size' && n > 0));
    const size = Object.keys(p.stock).find(s => s !== 'All size' && p.stock[s] > 0);
    const {page, errors, box, log} = await openChat(`/produk/${p.id}`);
    await ask(page, box, `kak ukuran ${size.toLowerCase()} ada ga?`);
    await log.getByText(`Ukuran ${size} ${p.name} masih ada ${p.stock[size]} potong.`).waitFor();
    await ask(page, box, '🙏🙏');
    await log.getByText(/ada yang bisa saya bantu/i).waitFor();
    await page.goto(`${BASE}/`, {waitUntil: 'networkidle'});
    await page.getByRole('button', {name: 'Tanya asisten batik'}).click();
    await box.waitFor();
    await ask(page, box, 'kmeja cowo buat kondang brp gan');
    await log.getByText(/kemeja pria untuk formal/).waitFor();
    assert.deepEqual(errors, []);
    await page.close();
  });

  it('sends on Enter only: Shift+Enter, IME composition, whitespace and double clicks do not send extra', async () => {
    const {page, errors, box, log} = await openChat();
    const sent = recordChat(page, body => chatReply({text: `Jawaban untuk: ${body.message}`}));
    await box.click();
    await page.keyboard.type('   ');
    await page.keyboard.press('Enter');
    await box.fill('');
    await page.keyboard.type('ka');
    await box.evaluate(el => el.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', keyCode: 229, isComposing: true, bubbles: true, cancelable: true})));
    await wait(300);
    assert.equal(sent.length, 0, 'nothing is sent for whitespace or while composing');
    assert.equal((await box.innerText()).trim(), 'ka');
    await page.keyboard.press('Shift+Enter');
    await page.keyboard.type('ukuran L ada?');
    await page.keyboard.press('Enter');
    await log.getByText('Jawaban untuk: ka\nukuran L ada?').waitFor();
    assert.equal(sent.length, 1);
    await box.click();
    await page.keyboard.type('ongkir');
    await page.getByRole('button', {name: 'Kirim'}).dblclick();
    await log.getByText('Jawaban untuk: ongkir').waitFor();
    await wait(300);
    assert.equal(sent.length, 2, 'a double click sends once');
    assert.deepEqual(errors, []);
    await page.close();
  });

  it('answers several quick messages once, in order', async () => {
    const {page, errors, box, log} = await openChat();
    const sent = recordChat(page, async (body, n) => { if (n === 1) await wait(1500); return chatReply({text: `Jawaban untuk: ${body.message}`, followUps: ['Ongkir ke luar Jawa']}); });
    await ask(page, box, 'kak');
    await ask(page, box, 'ukuran L ada ga?');
    await log.getByText('Jawaban untuk: kak\nukuran L ada ga?').waitFor();
    await wait(1800);
    assert.deepEqual(sent.map(b => b.message), ['kak', 'kak\nukuran L ada ga?']);
    assert.equal(await log.getByText(/^Jawaban untuk:/).count(), 1);
    const order = await log.locator('[data-row-type]').evaluateAll(rows => rows.map(r => r.dataset.rowType));
    assert.deepEqual(order, ['assistant', 'user', 'user', 'assistant']);
    assert.deepEqual(errors, []);
    await page.close();
  });

  it('shows progress on a slow answer, the template note, and asks again', async () => {
    const {page, errors, box, log} = await openChat();
    const sent = recordChat(page, async (_b, n) => {
      if (n === 1) { await wait(5000); return chatReply({text: 'Gratis ongkir untuk belanja minimal Rp 1.000.000.', source: 'fallback', reason: 'timeout'}); }
      return chatReply({text: 'Ongkir gratis mulai Rp 1.000.000, kak.'});
    });
    await ask(page, box, 'ongkir brp');
    await log.getByText('Mencari di katalog').waitFor();
    await log.getByText('Asisten AI terlalu lama menjawab, jadi ini jawaban dari katalog.').waitFor();
    await log.getByRole('button', {name: 'Tanya lagi'}).click();
    await log.getByText('Ongkir gratis mulai Rp 1.000.000, kak.').waitFor();
    assert.equal(await log.getByText('Gratis ongkir untuk belanja minimal').count(), 0);
    assert.equal(await log.getByRole('button', {name: 'Tanya lagi'}).count(), 0);
    assert.deepEqual(sent.map(b => b.message), ['ongkir brp', 'ongkir brp']);
    assert.deepEqual(errors, []);
    await page.close();
  });

  it('keeps the question through a 500 and a 429, and quick replies and product cards still work', async () => {
    const {page, box, log} = await openChat();
    const product = await (await fetch(`${BASE}/api/v1/products/BRK-021`)).json();
    const sent = recordChat(page, (_b, n) => [
      {status: 500, body: {error: 'server_error', message: 'Server sedang bermasalah. Coba lagi sebentar.'}},
      {status: 429, body: {error: 'rate_limited', message: 'Terlalu banyak pertanyaan. Coba lagi sebentar.'}},
      chatReply({text: 'Ini satu pilihan.', products: [product], followUps: ['Bahannya apa?']}),
      {status: 500, body: {error: 'server_error', message: 'Server sedang bermasalah. Coba lagi sebentar.'}},
      chatReply({text: 'Bahannya katun.'}),
    ][n - 1]);
    await ask(page, box, 'rekomendasi dong');
    await log.getByText('Asisten sedang bermasalah').waitFor();
    assert.equal(await log.getByText('rekomendasi dong').count(), 1);
    await log.getByRole('button', {name: 'Coba lagi'}).click();
    await log.getByText('Terlalu banyak pertanyaan, tunggu sebentar').waitFor();
    await log.getByRole('button', {name: 'Coba lagi'}).click();
    await log.getByText('Ini satu pilihan.').waitFor();
    await log.getByRole('button', {name: 'Bahannya apa?'}).click();
    await log.getByText('Asisten sedang bermasalah').waitFor();
    const sizes = Object.entries(product.stock).filter(([, n]) => n > 0).map(([size]) => size);
    await log.getByRole('button', {name: 'Tambah', exact: true}).first().click();
    if (sizes.length > 1) await log.getByRole('button', {name: `Tambah ${product.name} ukuran ${sizes[0]}`}).click();
    await page.getByText('Masuk keranjang').first().waitFor();
    await log.getByRole('button', {name: 'Bahannya apa?'}).click();
    await log.getByText('Bahannya katun.').waitFor();
    assert.deepEqual(sent.map(b => b.message), ['rekomendasi dong', 'rekomendasi dong', 'rekomendasi dong', 'Bahannya apa?', 'Bahannya apa?\nBahannya apa?']);
    await page.close();
  });

  it('answers offline from the catalog, asks the server again, and keeps an unsent draft', async () => {
    const {page, box, log} = await openChat();
    await page.route('**/api/v1/chat', r => r.abort('internetdisconnected'));
    await ask(page, box, 'cari kemeja buat kondangan');
    await log.getByText(/Server belum terhubung, jadi jawaban ini/).waitFor();
    await page.unroute('**/api/v1/chat');
    await log.getByRole('button', {name: 'Tanya lagi'}).click();
    await log.getByText(/Jawaban template dari katalog/).waitFor();
    await box.click();
    await page.keyboard.type('belum terkirim kak');
    await wait(400);
    await page.reload({waitUntil: 'networkidle'});
    await page.getByRole('button', {name: 'Tanya asisten batik'}).click();
    await page.getByRole('textbox', {name: 'Pertanyaan untuk asisten'}).getByText('belum terkirim kak').waitFor();
    await page.close();
  });

  it('keeps the conversation and dialog slots after closing the panel and after a reload', async () => {
    const {page, errors, box, log} = await openChat();
    const sent = recordChat(page, async (body, n) => {
      if (n === 1) return chatReply({text: 'Berapa budget maksimum kamu?', slots: {occasion: 'Formal', awaiting: 'budget_max'}});
      if (n === 2) { await wait(1500); return chatReply({text: 'Ini pilihan di bawah 1 juta.', slots: {}}); }
      if (n === 3) await wait(3000);
      return chatReply({text: `Jawaban untuk: ${body.message}`});
    });
    await ask(page, box, 'cari batik buat kondangan');
    await log.getByText('Berapa budget maksimum kamu?').waitFor();
    await ask(page, box, 'di bawah 1 juta');
    await page.keyboard.press('Escape');
    await wait(1800);
    await page.getByRole('button', {name: 'Tanya asisten batik'}).click();
    await log.getByText('Ini pilihan di bawah 1 juta.').waitFor();
    assert.deepEqual(sent[1].slots, {occasion: 'Formal', awaiting: 'budget_max'});
    await ask(page, box, 'yang warna biru ada?');
    await log.getByText('Mencari di katalog').waitFor();
    await page.reload({waitUntil: 'networkidle'});
    await page.getByRole('button', {name: 'Tanya asisten batik'}).click();
    await log.getByText('Berapa budget maksimum kamu?').waitFor();
    await log.getByText('Pertanyaan ini belum dijawab').waitFor();
    await log.getByRole('button', {name: 'Coba lagi'}).click();
    await log.getByText('Jawaban untuk: yang warna biru ada?').waitFor();
    assert.deepEqual(sent.at(-1).slots, {});
    assert.deepEqual(errors, []);
    await page.close();
  });

  it('hands complaints and requests for a person over to the admin', async () => {
    const {page, errors, box, log} = await openChat();
    await ask(page, box, 'mau ngomong sama orang aja kak');
    const admin = log.getByRole('button', {name: 'Hubungi admin'});
    await admin.waitFor();
    const href = await admin.getAttribute('href');
    assert.ok(href.startsWith('https://wa.me/6280000000000?text='), href);
    assert.match(decodeURIComponent(href), /Halo admin Batik Riana Kesuma, saya butuh bantuan: mau ngomong sama orang aja kak/);
    await ask(page, box, 'kecewa banget, pesanan saya belum sampe!!');
    await log.getByText(/Mohon maaf atas pengalaman yang kurang menyenangkan/).waitFor();
    assert.equal(await log.getByRole('button', {name: 'Hubungi admin'}).count(), 2);
    const url = 'https://wa.me/6280000000000?text=Halo%20admin%2C%20batik%20saya%20robek';
    recordChat(page, () => chatReply({text: 'Maaf atas ketidaknyamanannya.', intent: 'komplain', handoff: {text: 'Halo admin, batik saya robek', url}}));
    await ask(page, box, 'batik saya robek pas dateng');
    await log.getByText('Maaf atas ketidaknyamanannya.').waitFor();
    assert.equal(await log.getByRole('button', {name: 'Hubungi admin'}).last().getAttribute('href'), url);
    assert.deepEqual(errors, []);
    await page.close();
  });

  it('holds a question over 500 characters without losing it, and sends a pasted wall of text', async () => {
    const {page, errors, box, log} = await openChat();
    const sent = recordChat(page, body => chatReply({text: `Diterima ${body.message.length} karakter.`}));
    await box.click();
    await box.fill('a'.repeat(600));
    await page.keyboard.press('Enter');
    await page.getByText('600/500').waitFor();
    await wait(300);
    await page.waitForFunction(() => document.querySelector('[data-slot="prompt-input-editor"]')?.textContent.length === 600);
    assert.equal(sent.length, 0);
    await box.fill('');
    const paste = text => box.evaluate((el, t) => { const data = new DataTransfer(); data.setData('text/plain', t); el.dispatchEvent(new ClipboardEvent('paste', {clipboardData: data, bubbles: true, cancelable: true})); }, text);
    await paste('x'.repeat(700));
    await page.getByText('Teks yang ditempel 700 karakter, maksimal 500.', {exact: false}).waitFor();
    const wall = `Kak saya mau tanya.\n${'Saya cari kemeja untuk kondangan sepupu. '.repeat(6)}\nAda ukuran L?`;
    await paste(wall);
    await box.getByText(`Teks tempelan ${wall.length} karakter`).waitFor();
    await page.keyboard.press('Enter');
    await log.getByText(`Diterima ${wall.length} karakter.`).waitFor();
    assert.equal(sent[0].message, wall);
    assert.deepEqual(errors, []);
    await page.close();
  });

  it('handles a product id that does not exist and questions outside the shop', async () => {
    const {page, errors, box, log} = await openChat('/produk/BRK-999');
    let sent;
    page.on('request', r => { if (r.url().endsWith('/api/v1/chat')) sent = r.postDataJSON(); });
    await page.getByText('Halo, saya asisten Batik Riana Kesuma.', {exact: false}).waitFor();
    await ask(page, box, 'BRK-999 masih ada?');
    await log.getByText('Kode BRK-999 tidak ada di katalog kami.', {exact: false}).waitFor();
    assert.equal(sent.productId, undefined);
    await ask(page, box, 'siapa presiden indonesia?');
    await log.getByText(/saya hanya bisa menjawab soal koleksi/).waitFor();
    assert.deepEqual(errors, []);
    await page.close();
  });

  it('carries the size question and the budget through template answers', async () => {
    const {page, errors, box, log} = await openChat();
    const sent = [];
    page.on('request', r => { if (r.url().endsWith('/api/v1/chat')) sent.push(r.postDataJSON()); });
    await log.getByRole('button', {name: 'Cara cek ukuran'}).click();
    await log.getByText('Boleh sebutkan lingkar dada Anda dalam cm?', {exact: false}).waitFor();
    await ask(page, box, '90cm');
    await log.getByText('Dengan lingkar dada 90 cm, saran ukurannya S untuk size chart perempuan', {exact: false}).waitFor();
    await ask(page, box, 'kondangan');
    await log.getByText('pilihan dari katalog untuk formal.', {exact: false}).waitFor();
    await ask(page, box, '1 juta');
    await log.getByText('untuk formal di bawah Rp 1.000.000', {exact: false}).waitFor();
    assert.deepEqual(sent.map(b => b.slots), [{}, {awaiting: 'chest_cm'}, {chest_cm: 90}, {occasion: 'formal'}]);
    assert.deepEqual(errors, []);
    await page.close();
  });

  it('answers the open AI question from the catalog when the connection drops', async () => {
    const {page, errors, box, log} = await openChat('/produk/BRK-005');
    recordChat(page, () => chatReply({text: 'Boleh sebutkan lingkar dada Anda dalam cm?', slots: {awaiting: 'chest_cm'}}));
    await ask(page, box, 'cek ukuran saya');
    await log.getByText('Boleh sebutkan lingkar dada Anda dalam cm?').waitFor();
    await page.unroute('**/api/v1/chat');
    await page.route('**/api/v1/chat', r => r.abort('internetdisconnected'));
    await ask(page, box, '90 kak');
    await log.getByText('ukuran yang disarankan untuk Atasan Kemeja Formal Kerja Pria Batik Katun: S.', {exact: false}).waitFor();
    await log.getByText(/Server belum terhubung, jadi jawaban ini/).waitFor();
    assert.deepEqual(errors, []);
    await page.close();
  });

  it('shows emphasis from the AI as formatting, not asterisks', async () => {
    const {page, errors, box, log} = await openChat();
    recordChat(page, () => chatReply({text: 'Berdasarkan *size chart*, ukuran **M** paling pas.'}));
    await ask(page, box, 'ukuran saya apa');
    await log.locator('em', {hasText: 'size chart'}).waitFor();
    await log.locator('strong', {hasText: 'M'}).waitFor();
    assert.equal(await log.getByText('*', {exact: false}).count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
  });

  it('starts a new chat without the old slots, and undo brings both back', async () => {
    const {page, errors, box, log} = await openChat();
    const sent = recordChat(page, (_b, n) => chatReply({text: `Jawaban ke-${n}`, slots: n === 1 ? {occasion: 'Formal', awaiting: 'budget_max'} : {}}));
    await ask(page, box, 'cari batik buat kondangan');
    await log.getByText('Jawaban ke-1').waitFor();
    await page.getByRole('button', {name: 'Mulai percakapan baru'}).click();
    await page.getByText('Percakapan dimulai ulang').waitFor();
    assert.equal(await log.getByText('Jawaban ke-1').count(), 0);
    await page.getByRole('button', {name: 'Urungkan'}).click();
    await log.getByText('Jawaban ke-1').waitFor();
    await ask(page, box, '1 juta');
    await log.getByText('Jawaban ke-2').waitFor();
    await page.getByRole('button', {name: 'Mulai percakapan baru'}).click();
    await ask(page, box, 'halo');
    await log.getByText('Jawaban ke-3').waitFor();
    assert.deepEqual(sent.map(b => b.slots), [{}, {occasion: 'Formal', awaiting: 'budget_max'}, {}]);
    assert.deepEqual(errors, []);
    await page.close();
  });
});

describe('chat in English at 390px', () => {
  it('greets in English and asks the API in English', async () => {
    const {page, errors} = await open(390, '/');
    await page.getByRole('button', {name: 'Buka menu'}).click();
    await page.getByRole('button', {name: 'Ubah bahasa ke Inggris'}).click();
    await page.keyboard.press('Escape');
    await page.getByRole('button', {name: 'Ask the batik assistant'}).click();
    const box = page.getByRole('textbox', {name: 'Question for the assistant'});
    const log = page.getByRole('log', {name: 'Conversation with the assistant'});
    await log.getByText('Hello, I am the Batik Riana Kesuma assistant.', {exact: false}).waitFor();
    const sent = recordChat(page, () => chatReply({text: 'Here are shirts for a wedding.'}));
    await ask(page, box, 'shirt for a wedding');
    await log.getByText('Here are shirts for a wedding.').waitFor();
    assert.equal(sent[0].lang, 'en');
    assert.deepEqual(errors, []);
    await page.close();
  });
});
