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
  const res = await fetch(`${BASE}/api/products?inStock=1`);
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
      await putInCart(page, [{productId: 'kemeja-parang-slim-fit', size: 'L', quantity: 1}]);
      for (const path of ['/', '/katalog', '/produk/kemeja-parang-slim-fit', '/keranjang', '/checkout']) {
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
      const womensTab = page.getByRole('radio', {name: "Women's"});
      const tabBox = await womensTab.boundingBox();
      assert.ok(tabBox && tabBox.width >= 60, `Women's category tab should not be crushed (width=${tabBox?.width})`);
      await page.getByRole('searchbox', {name: 'Cari koleksi'}).fill('tidakadaprodukini');
      await page.getByText('Belum ada batik yang cocok').waitFor();
      await page.getByRole('button', {name: 'Hapus semua saringan'}).click();
      await page.getByRole('link', {name: 'Kemeja Batik Parang Slim Fit'}).waitFor();
      assert.deepEqual(errors, []);
      await page.close();
    });

    it('hides size check on one-size items and switches gallery views', async () => {
      const {page, errors} = await open(width, '/produk/selendang-sutra-truntum');
      assert.equal(await page.getByRole('button', {name: 'Cek ukuran saya'}).count(), 0);
      await page.getByRole('radio', {name: 'Detail motif'}).click();
      assert.ok(await page.getByRole('img', {name: /Detail motif Selendang Sutra Motif Truntum/}).isVisible());
      assert.deepEqual(errors, []);
      await page.close();
    });

    it('adds a product to the cart, changes quantity and removes it', async () => {
      const {page, errors} = await open(width, '/produk/kemeja-parang-slim-fit');
      await page.getByRole('radio', {name: 'L', exact: true}).click();
      await page.getByRole('button', {name: 'Tambah ke keranjang'}).click();
      await page.goto(`${BASE}/keranjang`, {waitUntil: 'networkidle'});
      const qty = page.getByRole('textbox', {name: /Jumlah/}).first();
      await qty.fill('2');
      await qty.blur();
      await page.getByText('Rp 1.850.000').first().waitFor();
      await page.getByRole('button', {name: /Hapus/}).first().click();
      await page.getByText('Keranjang kamu masih kosong').waitFor();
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
      assert.deepEqual(errors, []);
      await page.close();
    });

    it('shows the server message when stock ran out during checkout', async () => {
      const {page} = await open(width);
      await putInCart(page, [{productId: 'kemeja-parang-slim-fit', size: 'M', quantity: 1}]);
      await page.route('**/api/orders', r => r.fulfill({status: 409, contentType: 'application/json', body: JSON.stringify({error: 'out_of_stock', message: 'Stok berubah. Kurangi jumlah atau pilih ukuran lain.'})}));
      await page.goto(`${BASE}/checkout`, {waitUntil: 'networkidle'});
      await fillCheckout(page);
      await page.getByRole('button', {name: 'Buat pesanan uji coba'}).click();
      await page.getByText('Stok berubah. Kurangi jumlah atau pilih ukuran lain.').waitFor();
      await page.close();
    });

    it('sends the open product with a chat question', async () => {
      const {page, errors} = await open(width, '/produk/kemeja-parang-slim-fit');
      let sent;
      page.on('request', r => { if (r.url().endsWith('/api/chat')) sent = r.postDataJSON(); });
      await page.getByRole('button', {name: 'Tanya asisten batik'}).click();
      await page.getByText('Kamu bertanya soal').waitFor();
      await page.getByRole('button', {name: 'Bahannya apa?'}).click();
      await page.getByText(/Bahan Kemeja Batik Parang Slim Fit: Katun primisima/).waitFor();
      assert.deepEqual(sent, {message: 'Bahannya apa?', productId: 'kemeja-parang-slim-fit'});
      assert.deepEqual(errors, []);
      await page.close();
    });

    it('keeps working with template answers and a local order when the API is down', async () => {
      const page = await browser.newPage({viewport: {width, height: 900}});
      page.setDefaultTimeout(8_000);
      await page.route('**/api/**', r => r.abort('connectionrefused'));
      await page.goto(`${BASE}/katalog`, {waitUntil: 'networkidle'});
      await page.getByText('Server katalog belum terhubung').waitFor();
      await page.getByRole('button', {name: 'Tanya asisten batik'}).click();
      await page.getByRole('button', {name: 'Cari kemeja buat kondangan'}).click();
      await page.getByText(/Server belum terhubung, jadi jawaban ini/).waitFor();
      await page.keyboard.press('Escape');
      await putInCart(page, [{productId: 'kemeja-parang-slim-fit', size: 'M', quantity: 1}]);
      await page.goto(`${BASE}/checkout`, {waitUntil: 'networkidle'});
      await fillCheckout(page);
      await page.getByRole('button', {name: 'Buat pesanan uji coba'}).click();
      await page.getByText(/hanya tersimpan di perangkatmu/).waitFor();
      await page.close();
    });
  });
}
