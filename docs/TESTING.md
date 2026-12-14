# Testing

| Suite | Command | Where |
|-|-|-|
| Shared logic | `npm test` | `tests/logic.test.ts` |
| ID/EN messages | `npm test` | `tests/i18n.test.ts` |
| API | `npm run test:api` (add `TEST_DATABASE_URL` for Postgres) | `server/test/` |
| Browser, phone and desktop | `npm run e2e` | `e2e/flows.test.mjs` |
| Types, Glaze lint, build | `npm run typecheck`, `npm run lint:glaze`, `npm run build` | |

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

### Language toggle (ID/EN)

| Case | Expected | Result |
|-|-|-|
| Every message key in both languages | Same keys, no empty text, same placeholders (`tests/i18n.test.ts`) | Pass |
| First visit, then refresh after switching | Indonesian by default; the choice is kept after a refresh | Pass (manual) |
| `<html lang>` | Follows the toggle (`id` or `en`) | Pass (manual) |
| All primary routes, product page and chat in English | No Indonesian interface text left | Pass (manual) |
| Header at 390 px with the extra button | No overflow | Pass (manual) |
| Chat request | Body carries `lang` (`en` or `id`) | Pass (manual, Network tab) |

Not translated on purpose: product data (names, descriptions, material, care), template and offline assistant answers, and error messages from the server.

### Template assistant and rules (shared logic)

Product questions (price, stock, care), sold-out product gives pre-order terms and at most three in-stock alternatives, budgets in words ("500 ribu", "1,5 juta"), suggestions stay under budget and in stock, off-topic questions get a polite refusal, no template answer contains a price outside the catalog, free shipping from Rp 1.000.000 and for pickup, and the size helper picks from the dataset's size chart by chest size.

## Not yet tested

- Against the AI team's real service (not online yet).
- On real phones; the browser tests use a 390 px window.
- Orders on the deployed site (checked there: health, catalog, filters, chat and saving chat to Neon; orders are covered by the API tests only).
- English copy has not been reviewed by a native speaker.
