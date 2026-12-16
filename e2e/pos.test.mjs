import assert from 'node:assert/strict';
import {existsSync, readdirSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {after, before, describe, it} from 'node:test';
import {chromium} from 'playwright-core';

const BASE = process.env.E2E_URL ?? 'http://localhost:5173';

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const pwRoot = join(homedir(), process.platform === 'darwin' ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright');
  if (existsSync(pwRoot)) {
    for (const dir of readdirSync(pwRoot)) {
      if (!dir.startsWith('chromium')) continue;
      for (const rel of [
        'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
        'chrome-mac-x64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
        'chrome-headless-shell-mac-arm64/chrome-headless-shell',
        'chrome-headless-shell-mac-x64/chrome-headless-shell',
        'chrome-headless-shell-linux/chrome-headless-shell',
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
before(async () => {
  browser = await chromium.launch({
    ...(CHROME ? {executablePath: CHROME} : {}),
    args: ['--no-sandbox', '--use-mock-keychain'],
  });
});
after(() => browser?.close());

async function openContext(width) {
  const context = await browser.newContext({viewport: {width, height: 900}});
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text());
  });
  return {context, page, errors};
}

async function assertNoOverflow(page, label) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(overflow <= 0, `horizontal overflow (${overflow}px) on ${label}`);
}

describe('POS end-to-end with Better Auth', () => {
  it('completes login, register checkout, hold/resume, void, stock adjust, summary, staff, and sign-out at 1280px', async () => {
    const {context, page, errors} = await openContext(1280);

    // Unauthenticated /pos redirects to /pos/masuk
    await page.goto(`${BASE}/pos`, {waitUntil: 'networkidle'});
    await page.waitForURL('**/pos/masuk');
    await page.getByRole('heading', {name: 'Masuk kasir'}).waitFor();
    await assertNoOverflow(page, '/pos/masuk at 1280px');

    // Sign in with 1-tap demo owner account via Better Auth
    await page.getByRole('button', {name: 'Akun demo'}).click();
    await page.waitForURL('**/pos');
    await page.getByRole('heading', {name: 'Pesanan'}).waitFor();
    await assertNoOverflow(page, '/pos register at 1280px');

    // Search SKU, pick first item, add 1 size via 1-tap button
    const searchBox = page.getByRole('searchbox', {name: 'Cari nama, motif, atau SKU...'});
    await searchBox.fill('BRK-021');
    const card = page.locator('article', {hasText: 'BRK-021'});
    await card.getByRole('button', {name: /^M\b/}).click();
    await searchBox.fill('');

    // Apply 10% discount
    await page.getByRole('button', {name: 'Diskon'}).click();
    const discDialog = page.getByRole('dialog', {name: 'Atur diskon'});
    await discDialog.getByRole('button', {name: '10%'}).click();
    await discDialog.getByRole('button', {name: 'Simpan'}).click();

    // Hold order and resume it
    await page.getByRole('button', {name: 'Tahan', exact: true}).click();
    const holdDialog = page.getByRole('dialog', {name: 'Tahan pesanan'});
    await holdDialog.getByLabel('Catatan penahanan').fill('Tamu VIP');
    await holdDialog.getByRole('button', {name: 'Simpan pesanan'}).click();

    await page.getByRole('button', {name: /Ditahan \(1\)/}).click();
    const heldDialog = page.getByRole('dialog', {name: 'Pesanan ditahan'});
    await heldDialog.getByText('Tamu VIP').waitFor();
    await heldDialog.getByRole('button', {name: 'Lanjutkan'}).click();

    // Charge with exact cash
    await page.getByRole('button', {name: 'Uang pas'}).click();
    await page.getByRole('button', {name: /^Bayar Rp /}).click();

    // Receipt dialog appears
    const receiptDialog = page.getByRole('dialog', {name: /Struk POS-/});
    await receiptDialog.waitFor();
    const title = await receiptDialog.getByRole('heading').first().textContent();
    const receiptId = title?.replace('Struk ', '').trim() ?? '';
    assert.match(receiptId, /^POS-\d{8}-[A-F0-9]{4}$/);
    await receiptDialog.getByRole('button', {name: 'Transaksi baru'}).click();

    // Switch to Transaksi, open receipt detail, and void it
    await page.getByRole('radio', {name: /Transaksi/}).click();
    await page.getByText(receiptId).first().waitFor();
    await assertNoOverflow(page, '/pos transactions at 1280px');
    await page.getByRole('link', {name: receiptId}).click();

    const detailSheet = page.getByRole('dialog', {name: receiptId});
    await detailSheet.waitFor();
    await detailSheet.getByRole('button', {name: 'Batalkan transaksi'}).click();

    const voidDialog = page.getByRole('alertdialog', {name: `Batalkan ${receiptId}`});
    await voidDialog.getByLabel('Alasan pembatalan').fill('Pelanggan ganti ukuran');
    await voidDialog.getByRole('button', {name: 'Batalkan sekarang'}).click();
    await page.getByText(`Transaksi ${receiptId} dibatalkan`).waitFor();
    await page.keyboard.press('Escape');

    // Switch to Stok, adjust stock for BRK-021
    await page.getByRole('radio', {name: /Stok/}).click();
    const stockSearch = page.getByRole('searchbox', {name: 'Cari SKU, nama, atau bahan...'});
    await stockSearch.fill('BRK-021');
    await assertNoOverflow(page, '/pos stock at 1280px');
    await page.getByRole('button', {name: 'Atur stok'}).first().click();

    const stockSheet = page.getByRole('dialog');
    await stockSheet.getByRole('button', {name: '+1'}).first().click();
    await stockSheet.getByRole('button', {name: 'Kiriman pengrajin'}).click();
    await stockSheet.getByRole('button', {name: 'Simpan stok'}).click();
    await page.getByText(/diperbarui\./).waitFor();

    // Switch to Ringkasan, toggle dark mode, open staff management
    await page.getByRole('radio', {name: 'Ringkasan'}).click();
    await page.getByText('Penjualan bersih').waitFor();
    await assertNoOverflow(page, '/pos summary at 1280px');

    await page.getByRole('button', {name: 'Ubah ke tema gelap'}).click();
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute('data-theme')), 'dark');
    await page.getByRole('button', {name: 'Ubah ke tema terang'}).click();

    await page.getByRole('button', {name: 'Riana Kesuma'}).click();
    await page.getByRole('menuitem', {name: 'Kelola staf'}).click();
    const staffSheet = page.getByRole('dialog', {name: 'Kelola staf'});
    await staffSheet.getByText('owner@rianakesuma.id').waitFor();
    await page.keyboard.press('Escape');

    // Sign out returns to /pos/masuk
    await page.getByRole('button', {name: 'Riana Kesuma'}).click();
    await page.getByRole('menuitem', {name: 'Keluar'}).click();
    await page.waitForURL('**/pos/masuk');

    assert.deepEqual(errors, []);
    await context.close();
  });

  it('renders cleanly without horizontal overflow at 390px mobile width', async () => {
    const {context, page, errors} = await openContext(390);
    await page.goto(`${BASE}/pos/masuk`, {waitUntil: 'networkidle'});
    await assertNoOverflow(page, '/pos/masuk at 390px');

    await page.getByRole('button', {name: 'Akun demo'}).click();
    await page.waitForURL('**/pos');

    for (const tabName of [/^Kasir$/, /^Transaksi/, /^Stok/, /^Ringkasan$/]) {
      await page.getByRole('radio', {name: tabName}).click();
      await page.waitForTimeout(150);
      await assertNoOverflow(page, `POS tab ${tabName} at 390px`);
    }

    assert.deepEqual(errors, []);
    await context.close();
  });
});
