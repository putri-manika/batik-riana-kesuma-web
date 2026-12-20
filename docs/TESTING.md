# Testing

Screenshots from 18 December 2026, commit [2ab8353](https://github.com/putri-manika/batik-riana-kesuma-web/commit/2ab8353). Each one sits next to the command that produces it.

## Shared logic and ID/EN messages

```bash
npm install
npm test
```

![npm test in the terminal: 97 tests, 97 pass, 0 fail, 0 skipped](bukti/tes-logika.png)

## API

`TEST_DATABASE_URL` must point to an empty PostgreSQL 17 database. Without it the Postgres tests are skipped.

```bash
npm --prefix server install
createdb brk_test
TEST_DATABASE_URL=postgres://localhost:5432/brk_test npm run test:api
```

![npm run test:api in the terminal: 50 tests, 50 pass, 0 fail, 0 skipped](bukti/tes-api.png)

## Browser

Needs Chrome. If it is not found, set `CHROME_PATH` to the Chrome program. Started this way, the API keeps test orders in memory and answers chat from the templates.

```bash
cd server && DATABASE_URL= AI_SERVICE_URL= npx tsx src/index.ts   # terminal 1
npm run dev   # terminal 2
npm run e2e   # terminal 3
```

![npm run e2e in the terminal: 39 tests, 39 pass, 0 fail, 0 skipped](bukti/tes-browser.png)

## AI service

GitHub Actions runs these on every push, together with the type check, lint, build, logic and API tests: [run for 2ab8353](https://github.com/putri-manika/batik-riana-kesuma-web/actions/runs/50060792353). To see the output, open the run, the `ai` job, then the pytest step. The 4 `xfailed` tests are known FAQ search limits.

```bash
cd ai
pip install -r requirements.txt
python -m pytest -q tests
```

![pytest step in GitHub Actions: 372 passed, 4 xfailed](bukti/tes-ai.png)

The 70-question chatbot evaluation runs with `python scripts/evaluate_chatbot.py` in `ai/` and writes [this report](../ai/reports/chatbot_eval.md). It covers template answers only, and the same questions were used to fix failures.

## Lighthouse 12, mobile with slow 4G simulation, deployed site

```bash
npx lighthouse@12 https://batik-riana-kesuma.netlify.app/ --view
```

The report opens in the browser. Change the address for the other pages. In Chrome: open the page in an incognito window, DevTools, Lighthouse, Mobile, Analyze page load. Performance moves a few points between runs.

Home:

![Lighthouse report for the home page](bukti/lighthouse-beranda.png)

Catalog:

![Lighthouse report for the catalog](bukti/lighthouse-katalog.png)

Product page:

![Lighthouse report for a product page](bukti/lighthouse-produk.png)

Other pages: [checkout](bukti/lighthouse-checkout.png), [order lookup](bukti/lighthouse-pesanan.png), [favorites](bukti/lighthouse-favorit.png), [about](bukti/lighthouse-tentang.png), [size guide](bukti/lighthouse-panduan.png). SEO is 69 on checkout, order lookup and favorites because they are kept out of search engines with `noindex`.

## What the tests cover

### Main flow (browser, at 390 px and 1280 px)

| Case | Expected |
|-|-|
| All primary routes (`/`, `/katalog`, `/produk/:id`, `/keranjang`, `/checkout`) | No horizontal overflow (`scrollWidth <= innerWidth`), zero console errors |
| Category tabs on mobile and search with no match | Scrollable category tabs stay readable; "Belum ada batik yang cocok" and a button to clear filters |
| One-size product (`All size`) and product photo | "Cek ukuran saya" hidden on one-size items; the product photo loads |
| Pick a size, add to cart, change quantity, remove | Total updates to Rp 1.850.000 for two; empty cart message after removing |
| Submit checkout with empty fields | Field errors, no order |
| Submit a complete checkout | Order number `BRK-...`, line items, shipping and total |
| Stock runs out between cart and checkout (API answers 409) | The server's message shows under the form |
| Ask the chat from a product page | Real pointer click opens sheet; request carries the product id; the answer names the product's material |
| API down | Catalog notice, chat answers from the device with a note, order saved on the device with a note |
| No browser errors in the console on these pages | None |

### How people chat (browser, 390 px)

The AI service is stubbed in the browser where a case needs it (slow, failing, template answer, `handoff`), so these runs do not depend on the FastAPI service.

| Case | Expected |
|-|-|
| Slang, typos, emoji only (`kak ukuran l ada ga?`, `kmeja cowo buat kondang brp gan`, `🙏🙏`) | Stock for that size, men's formal shirts, a friendly prompt |
| Whitespace only, Enter while an IME is composing | Nothing sent, text stays |
| Shift+Enter, then Enter | One question with a line break |
| Double click on Kirim | One request |
| Two quick messages while the first is loading | First request cancelled, both asked together, one answer after both bubbles |
| Slow answer, then the API falls back on timeout | "Mencari di katalog" with the seconds counting, then the template note and Tanya lagi; asking again replaces the answer |
| API answers 500, then 429 | Error with Coba lagi, the question stays; quick replies and the product card's add button still work after an error |
| Network down for the chat | Offline answer with Tanya lagi; asking again reaches the server |
| Unsent text, then reload | The text is still in the box |
| Close the panel while an answer loads, reopen | The answer is there; the next request carries the dialog `slots` |
| Reload while an answer loads | "Pertanyaan ini belum dijawab" with Coba lagi |
| "mau ngomong sama orang", a complaint, an AI answer with `handoff` | "Hubungi admin" opens `wa.me/6280000000000` with the message filled in; the AI's own WhatsApp link is used when it sends one |
| 600 typed characters, a 700-character paste, a 300-character paste | Typed: not sent, text kept, counter shows 600/500. Long paste: refused with the limit. Short paste: sent whole |
| "Cara cek ukuran", then "90cm"; "kondangan", then "1 juta" (template answers) | Asks for the chest size, then suggests a size for each chart; the budget keeps the occasion: "untuk formal di bawah Rp 1.000.000"; each request carries the previous `slots` |
| The AI asks for the chest size, then the connection drops before "90 kak" | Offline answer still reads 90 as the chest and suggests a size for the open product |
| AI answer with `*italic*` and `**bold**` | Shown as formatting, no asterisks |
| New chat, Undo, new chat again | Messages and `slots` cleared; Undo brings both back; the next request after a new chat sends empty `slots` |
| Switch to English, ask | English greeting; the request carries `lang: en` |
| Product page for `BRK-999`, "BRK-999 masih ada?", a question outside the shop | No product id sent; "Kode BRK-999 tidak ada di katalog"; the shop-only answer |

### Incomplete or wrong input (API)

| Case | Expected |
|-|-|
| Order with empty name, bad phone, no address or city, unknown payment, empty cart | 400 with one message per field, in Indonesian |
| Unknown filter values | 400 naming each bad field |
| Broken JSON body | 400 `bad_json` |
| Price sent by the client | Ignored; server uses the catalog price |
| More than the stock, including repeated lines | 409 with requested and available |
| Product that no longer exists | 422 |
| Empty or 501-character chat question | 400 |
| 21st chat question in a minute | 429 |
| Two checkouts for the last piece at once (Postgres) | One 201, one 409, stock ends at 0 |

### Service failure (chat)

| Case | Expected |
|-|-|
| No AI service set | Template answer, `reason: not_configured` |
| AI service slower than the timeout | Template answer, `reason: timeout` |
| AI service answers 429 (quota) | Template answer, `reason: error` |
| AI service unreachable | Template answer, `reason: unreachable` |
| AI answer with a made-up price | Template answer with the real price, `reason: unverified` |
| AI answer with unknown product ids | Unknown ids dropped |
| AI answer with `handoff` | Passed on as `{text, url}`; `url` kept only for a WhatsApp link |
| Complaint or request for a person, no AI | Template answer with `handoff` |
| Unknown `productId` with the question | Ignored, general answer |

### Language toggle (ID/EN)

| Case | Expected |
|-|-|
| Every message key in both languages | Same keys, no empty text, same placeholders (`tests/i18n.test.ts`) |
| First visit, then refresh after switching | Indonesian by default; the choice is kept after a refresh (checked by hand) |
| `<html lang>` | Follows the toggle (`id` or `en`) (checked by hand) |
| All primary routes, product page and chat in English | No Indonesian interface text left (checked by hand) |
| Header at 390 px with the extra button | No overflow (checked by hand) |
| Chat request | Body carries `lang` (`en` or `id`) |

Not translated on purpose: product data (names, descriptions, material, care), template and offline assistant answers, and error messages from the server.

### Template assistant and rules (shared logic)

Product questions (price, stock, care), sold-out product gives pre-order terms and at most three in-stock alternatives, budgets in words ("500 ribu", "1,5 juta", and a bare "1 juta" or "500rb"), a chest size after the size question ("90cm", "90 kak") with a size suggestion for the open product or both charts, the occasion kept when the next message only adds a budget or size, wisuda and graduation read as formal, suggestions stay under budget and in stock, off-topic questions get a polite refusal, no template answer contains a price outside the catalog, free shipping from Rp 1.000.000 and for pickup, and the size helper picks from the dataset's size chart by chest size.

## Walkthrough by a team member who did not build the flow

Run on 20 December 2026 on desktop, using [the deployed site / a local build]. Tester: a member of the AE team, not FS. Test data only.

Task: find a blouse, pick a size, add it to the cart and finish the dummy checkout with pickup at the Solo showroom. No help from the web developers during the run.

| Step | Result | Screenshot |
|-|-|-|
| Search "Blouse" and filter by colour Hijau | Pass: 4 of 78 products shown | ![Catalog with search and colour filter](bukti/uji-tim-desktop-katalog.png) |
| Open Blus Opnesel and select size 3L | Pass: "Stok ukuran 3L tersedia" shown | ![Product page with size 3L selected](bukti/uji-tim-desktop-produk.png) |
| Add to cart | Pass: cart shows Rp 775.000 | ![Cart](bukti/uji-tim-desktop-keranjang.png) |
| Fill the checkout form (pickup at Solo, bank transfer) | Pass | ![Checkout form](bukti/uji-tim-desktop-checkout.png) |
| Create the test order | Pass: order number `BRK-...` shown | ![Order confirmation](bukti/uji-tim-desktop-konfirmasi.png) |

The tester reached the order confirmation page without asking for help and without a dead end. No problems were found in this run.

## Not yet tested

- The browser suite against the AI team's real service; the service is covered by its own pytest suite, and live answers on the deployed site were checked by hand after each deploy.
- With shoppers aged 35 to 70, and on real phones; the browser tests use a 390 px window.
- Orders on the deployed site (checked there: health, catalog, filters, chat and saving chat to Neon; orders are covered by the API tests only).
- English copy has not been reviewed by a native speaker.
