# Testing

| Suite | Command | Where |
|-|-|-|
| Shared logic, catalog, assistant, pairing, SEO, data sync | `npm test` | `tests/` |
| ID/EN messages | `npm test` | `tests/i18n.test.ts` |
| API | `npm run test:api` (add `TEST_DATABASE_URL` for Postgres) | `server/test/` |
| Browser, phone and desktop | `npm run e2e` | `e2e/flows.test.mjs`, `e2e/pos.test.mjs` |
| AI service | `python -m pytest -q tests` in `ai/` | `ai/tests/` |
| Chatbot answers, 70 questions | `python scripts/evaluate_chatbot.py` in `ai/` | `ai/data/eval/chatbot_questions.csv` |
| Types, Glaze lint, build | `npm run typecheck`, `npm run lint:glaze`, `npm run build` | |

## Results, 17 December 2026

Run on a local build. The API used the in-memory store for the browser suite and a local PostgreSQL 17 for the Postgres suite. No AI service was connected, so chat answers came from the templates unless a case stubs the AI.

| Suite | Passed | Failed | Skipped |
|-|-|-|-|
| Shared logic and ID/EN messages | 97 | 0 | 0 |
| API, memory and Postgres stores | 50 | 0 | 0 |
| AI service (`ai/`, pytest) | 372, plus 4 expected failures (FAQ search limits) | 0 | 0 |
| Browser, shop and cashier (dev server, and again on the prerendered build) | 39 | 0 | 0 |
| Type check, oxlint, Glaze lint, build | pass | | |

The 70-question chatbot evaluation gave accuracy 1.0, hallucination 0.0 and correct refusals 1.0 on the template path, without Gemini. The same questions were used to fix failures, so expect lower numbers on new ones ([report](../ai/reports/chatbot_eval.md)).

### Lighthouse 12, mobile with slow 4G simulation, deployed site

Performance is the median, with the lowest and highest run beside it. LCP is from the last run.

| Page | Runs | Performance | Accessibility | Best practices | SEO | LCP | CLS |
|-|-|-|-|-|-|-|-|
| `/` | 8 | 99.5 (87 to 100) | 100 | 100 | 100 | 1.1 s | 0.003 |
| `/katalog` | 5 | 100 (98 to 100) | 100 | 100 | 100 | 1.3 s | 0.001 |
| `/produk/BRK-021` | 5 | 100 (98 to 100) | 100 | 100 | 100 | 1.3 s | 0.001 |
| `/checkout` (empty cart) | 3 | 100 | 100 | 100 | 69 | 1.2 s | 0 |
| `/pesanan` | 3 | 100 (99 to 100) | 100 | 100 | 69 | 1.3 s | 0.001 |
| `/favorit` (empty) | 3 | 100 | 100 | 100 | 69 | 1.0 s | 0 |
| `/tentang` | 3 | 99 (99 to 100) | 100 | 100 | 100 | 1.6 s | 0.001 |
| `/panduan` | 3 | 99 (98 to 99) | 100 | 100 | 100 | 1.3 s | 0.006 |

SEO is 69 on three pages because they are `noindex` on purpose. The lowest runs came right after a deploy, when Netlify's edge cache was empty, or while the test computer was busy. Before the pages were prerendered, performance was 73 to 82 on a local build.

## Results, 16 December 2026

Run on Node 26 after the AI service moved into `ai/` and went live on Railway. The browser suite ran against the local API with the in-memory store and no AI service, so chat answers come from the template unless a case stubs the AI.

| Suite | Passed | Failed |
|-|-|-|
| Shared logic and ID/EN messages | 26 | 0 |
| API, memory store | 30 | 0 |
| AI service (`ai/`, pytest) | 320, plus 2 expected failures (FAQ keyword limits) | 0 |
| Browser at 390 px and 1280 px, chat at 390 px | 31 (8 + 8 + 14 + 1) | 0 |
| Type check, oxlint, Glaze lint, build | pass (0 warnings) | |

## Results, 15 December 2026

Run on Node 26 after the chat work (messy messages, handoff to the admin). The Postgres suite ran against a local PostgreSQL 17.

| Suite | Passed | Failed |
|-|-|-|
| Shared logic and ID/EN messages | 18 | 0 |
| API, memory store | 28 | 0 |
| API, Postgres store | 5 | 0 |
| Browser at 390 px and 1280 px, plus chat at 390 px | 26 (8 + 8 + 10) | 0 |
| Type check, oxlint, Glaze lint, build | pass (0 warnings) | |

## Results, 13 December 2026

Run on Node 26 after the switch to the Data Science dataset. The Postgres suite ran against a local PostgreSQL 17. The browser suite ran again after the product photos were added.

| Suite | Passed | Failed |
|-|-|-|
| Shared logic and ID/EN messages | 18 | 0 |
| API, memory store | 23 | 0 |
| API, Postgres store | 5 | 0 |
| Browser at 390 px and 1280 px | 16 (8 + 8) | 0 |
| Type check, oxlint, Glaze lint, build | pass (0 warnings) | |

## What the tests cover

### Main flow (browser, at 390 px and 1280 px)

| Case | Expected | Result |
|-|-|-|
| All primary routes (`/`, `/katalog`, `/produk/:id`, `/keranjang`, `/checkout`) | No horizontal overflow (`scrollWidth <= innerWidth`), zero console errors | Pass |
| Category tabs on mobile and search with no match | Scrollable category tabs stay readable; "Belum ada batik yang cocok" and a button to clear filters | Pass |
| One-size product (`All size`) and product photo | "Cek ukuran saya" hidden on one-size items; the product photo loads | Pass |
| Pick a size, add to cart, change quantity, remove | Total updates to Rp 1.850.000 for two; empty cart message after removing | Pass |
| Submit checkout with empty fields | Field errors, no order | Pass |
| Submit a complete checkout | Order number `BRK-...`, line items, shipping and total | Pass |
| Stock runs out between cart and checkout (API answers 409) | The server's message shows under the form | Pass |
| Ask the chat from a product page | Real pointer click opens sheet; request carries the product id; the answer names the product's material | Pass |
| API down | Catalog notice, chat answers from the device with a note, order saved on the device with a note | Pass |
| No browser errors in the console on these pages | None | Pass |

### How people chat (browser, 390 px)

The AI service is stubbed in the browser where a case needs it (slow, failing, template answer, `handoff`), so these runs do not depend on the FastAPI service.

| Case | Expected | Result |
|-|-|-|
| Slang, typos, emoji only (`kak ukuran l ada ga?`, `kmeja cowo buat kondang brp gan`, `🙏🙏`) | Stock for that size, men's formal shirts, a friendly prompt | Pass |
| Whitespace only, Enter while an IME is composing | Nothing sent, text stays | Pass |
| Shift+Enter, then Enter | One question with a line break | Pass |
| Double click on Kirim | One request | Pass |
| Two quick messages while the first is loading | First request cancelled, both asked together, one answer after both bubbles | Pass |
| Slow answer, then the API falls back on timeout | "Mencari di katalog" with the seconds counting, then the template note and Tanya lagi; asking again replaces the answer | Pass |
| API answers 500, then 429 | Error with Coba lagi, the question stays; quick replies and the product card's add button still work after an error | Pass |
| Network down for the chat | Offline answer with Tanya lagi; asking again reaches the server | Pass |
| Unsent text, then reload | The text is still in the box | Pass |
| Close the panel while an answer loads, reopen | The answer is there; the next request carries the dialog `slots` | Pass |
| Reload while an answer loads | "Pertanyaan ini belum dijawab" with Coba lagi | Pass |
| "mau ngomong sama orang", a complaint, an AI answer with `handoff` | "Hubungi admin" opens `wa.me/6280000000000` with the message filled in; the AI's own WhatsApp link is used when it sends one | Pass |
| 600 typed characters, a 700-character paste, a 300-character paste | Typed: not sent, text kept, counter shows 600/500. Long paste: refused with the limit. Short paste: sent whole | Pass |
| "Cara cek ukuran", then "90cm"; "kondangan", then "1 juta" (template answers) | Asks for the chest size, then suggests a size for each chart; the budget keeps the occasion: "untuk formal di bawah Rp 1.000.000"; each request carries the previous `slots` | Pass |
| The AI asks for the chest size, then the connection drops before "90 kak" | Offline answer still reads 90 as the chest and suggests a size for the open product | Pass |
| AI answer with `*italic*` and `**bold**` | Shown as formatting, no asterisks | Pass |
| New chat, Undo, new chat again | Messages and `slots` cleared; Undo brings both back; the next request after a new chat sends empty `slots` | Pass |
| Switch to English, ask | English greeting; the request carries `lang: en` | Pass |
| Product page for `BRK-999`, "BRK-999 masih ada?", a question outside the shop | No product id sent; "Kode BRK-999 tidak ada di katalog"; the shop-only answer | Pass |

### Incomplete or wrong input (API)

| Case | Expected | Result |
|-|-|-|
| Order with empty name, bad phone, no address or city, unknown payment, empty cart | 400 with one message per field, in Indonesian | Pass |
| Unknown filter values | 400 naming each bad field | Pass |
| Broken JSON body | 400 `bad_json` | Pass |
| Price sent by the client | Ignored; server uses the catalog price | Pass |
| More than the stock, including repeated lines | 409 with requested and available | Pass |
| Product that no longer exists | 422 | Pass |
| Empty or 501-character chat question | 400 | Pass |
| 21st chat question in a minute | 429 | Pass |
| Two checkouts for the last piece at once (Postgres) | One 201, one 409, stock ends at 0 | Pass |

### Service failure (chat)

| Case | Expected | Result |
|-|-|-|
| No AI service set | Template answer, `reason: not_configured` | Pass |
| AI service slower than the timeout | Template answer, `reason: timeout` | Pass |
| AI service answers 429 (quota) | Template answer, `reason: error` | Pass |
| AI service unreachable | Template answer, `reason: unreachable` | Pass |
| AI answer with a made-up price | Template answer with the real price, `reason: unverified` | Pass |
| AI answer with unknown product ids | Unknown ids dropped | Pass |
| AI answer with `handoff` | Passed on as `{text, url}`; `url` kept only for a WhatsApp link | Pass |
| Complaint or request for a person, no AI | Template answer with `handoff` | Pass |
| Unknown `productId` with the question | Ignored, general answer | Pass |

### Language toggle (ID/EN)

| Case | Expected | Result |
|-|-|-|
| Every message key in both languages | Same keys, no empty text, same placeholders (`tests/i18n.test.ts`) | Pass |
| First visit, then refresh after switching | Indonesian by default; the choice is kept after a refresh | Pass (manual) |
| `<html lang>` | Follows the toggle (`id` or `en`) | Pass (manual) |
| All primary routes, product page and chat in English | No Indonesian interface text left | Pass (manual) |
| Header at 390 px with the extra button | No overflow | Pass (manual) |
| Chat request | Body carries `lang` (`en` or `id`) | Pass (browser test) |

Not translated on purpose: product data (names, descriptions, material, care), template and offline assistant answers, and error messages from the server.

### Template assistant and rules (shared logic)

Product questions (price, stock, care), sold-out product gives pre-order terms and at most three in-stock alternatives, budgets in words ("500 ribu", "1,5 juta", and a bare "1 juta" or "500rb"), a chest size after the size question ("90cm", "90 kak") with a size suggestion for the open product or both charts, the occasion kept when the next message only adds a budget or size, wisuda and graduation read as formal, suggestions stay under budget and in stock, off-topic questions get a polite refusal, no template answer contains a price outside the catalog, free shipping from Rp 1.000.000 and for pickup, and the size helper picks from the dataset's size chart by chest size.

## Not yet tested

- The browser suite against the AI team's real service; the service is covered by its own pytest suite, and live answers on the deployed site were checked by hand after each deploy.
- With shoppers aged 35 to 70, and on real phones; the browser tests use a 390 px window.
- Orders on the deployed site (checked there: health, catalog, filters, chat and saving chat to Neon; orders are covered by the API tests only).
- English copy has not been reviewed by a native speaker.
