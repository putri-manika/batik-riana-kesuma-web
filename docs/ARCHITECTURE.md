# Architecture

```
 Browser (React + Glaze)
   │  axios, /api/v1
   ▼
 Express API (server/) ── Joi checks every input
   │            │
   │            └── POST {AI_SERVICE_URL}/chat ──► FastAPI service (AI team):
   │                 timeout, number check,        intent classifier + LLM
   │                 template answers on failure
   ▼
 PostgreSQL on Neon (products, product_stock, orders, order_items)
```

`shared/` holds the catalog types and the Data Science team's dataset (`shared/data/catalog.json`, `faq.json`, `size_chart.json`), the filter and sort, the template assistant, the number check and the shipping rules. The web app and the API both import it, so a filter or a total never differs between them.

## Web app

- `npm run build` renders every public page to HTML, including all 78 products (`vite.config.ts`, `src/entry-server.tsx`). React then hydrates that HTML. A visit whose cart, favourites, language or filters differ from the saved HTML renders in the browser instead (inline script in `index.html`). `/pos` always renders in the browser.
- Prerendered pages inline their critical CSS and load the scripts, the full stylesheet and the display font after the first photos, or at the first touch or key press. The build also compresses the photos and adds a 400 px version of each product photo.
- A component that reads localStorage or the window size must give the same first render as the server, with `useHydrated` (`src/lib/use-hydrated.ts`) or a server snapshot.
- `CatalogProvider` (`src/lib/catalog.tsx`) loads `GET /api/v1/products` once and gives pages the live list and stock. Until it answers, and if it fails, pages use the dataset bundled in `shared/catalog.ts`.
- The cart lives in localStorage and checks quantities against the stock it knows. The server checks again at checkout.
- The catalog page filters in the browser with Glaze's `useFilteredRows`, so each filter shows how many products it would leave. It uses the same match and sort as the API.
- Favourites (`src/lib/wishlist.ts`) and the last orders (`src/lib/orders.ts`) live in localStorage, like the cart. `/pesanan` asks the API for an order by number and phone, and uses the device copy only when the API is unreachable.
- "Lengkapi gaya Anda" pairs categories with a fixed map (`src/lib/commerce.ts`) and ranks by shared occasion and colour.
- The chat sheet sends the open product's id when the shopper is on a product page.
- The chat keeps each conversation, with the dialog `slots`, in sessionStorage per product and language (`src/lib/chat-session.ts`), so closing the sheet or reloading the page keeps it until the tab closes. The unsent text is kept as a draft in localStorage. A question cut off by a reload shows "belum dijawab" with Coba lagi.
- Messages sent while an answer is loading cancel that request and go out again together as one question, so the shopper gets one answer, never two and never out of order. Opening the chat calls `/health`, which wakes the AI service when Railway has put it to sleep. When the API answers from templates because the AI timed out, or the browser answers offline, the answer has a "Tanya lagi" button.

## API

- `src/app.ts`: routes. Each one validates with a Joi schema from `src/schemas.ts` before it touches data.
- `src/store/`: one interface, two stores. `memory.ts` for local runs and tests; `postgres.ts` when `DATABASE_URL` is set. `order.ts` builds an order from catalog prices; both stores use it.
- `src/ai.ts`: calls the AI service and decides when to fall back.
- `db/schema.sql` and `db/setup.ts`: tables and seed. Running setup again resets products and stock to the seed and keeps orders.

## Database

| Table | Holds |
|-|-|
| `products` | One row per product: name, category, technique, colours and occasions (text arrays), price, material, size chart, pre-order, sort order |
| `product_stock` | Stock per product and size (`All size` counts as a size). Quantity can't go below 0 |
| `orders` | Test orders: contact, shipping, payment method, subtotal, shipping fee, total. No payment data |
| `order_items` | Lines of each order with the price at the time of the order |
| `chat_messages` | Each chat question with its answer, product ids shown, source (`ai` or `fallback`), fallback reason and intent |

## AI integration

1. The web app posts the question (and product id, and the `slots` from the last answer) to `POST /api/v1/chat`.
2. The API sends it to the AI service's `POST /api/v1/chat` with a timeout (`AI_TIMEOUT_MS`, default 8 s).
3. If the service answers, the API checks every rupiah amount in the answer against catalog prices, store rules and the budget the shopper typed. A made-up amount sends the shopper the template answer instead.
4. If the service is slow, down, out of quota or not set, the API answers from `shared/assistant.ts`: FAQ entries plus catalog search by category, occasion and budget, and product questions (price, stock, material, care, colour, technique) when a product id came with the question.
5. If the API itself is down, the browser runs the same template code on the bundled dataset.

Each reply says where it came from, and the chat shows a short note under template answers. The API saves every question and answer in `chat_messages`.

## Design choices

- **No shopper login.** The plan rules out customer accounts, so the cart sits in localStorage and checkout asks only for contact and address. Loyalty points hang on the WhatsApp number. Only the cashier pages (`/pos`) have a login.
- **The server sets prices.** The client sends product, size and quantity; the server prices the order and checks stock inside one transaction with row locks.
- **The site keeps working without the API.** For a demo on weak connections, every screen falls back to the sample data and says so, instead of failing.
- **The number check sits in the API**, not only in the AI service, so the store never shows a price the catalog does not have, whatever the model writes.
- **Messages in Indonesian from the API**, so field errors show as they are under each form field.
- **A chat rate limit** (20 questions a minute per address) protects the LLM quota.
- **Glaze only.** Every screen uses Glaze components and tokens, checked by the Glaze lint.

## Limits of the prototype

- No real payment, shipping, or stock sync with the shop. Orders are tests.
- Product photos (`public/images/products/BRK-xxx.webp`) and the runway photos (`public/images/campaign/`) come from the team Drive. The dataset still marks them `izin_diminta_via_dicoding`, so the client's permission is pending. A product without a photo file shows the motif artwork instead.
- Stock in the dataset is simulated (`is_stock_dummy`) and recorded per product, so each listed size gets the product's stock.
- The dataset has no ratings or discounts, so the site shows none. 31 of 78 products have no material in any public source, so they show "Belum tercatat". Care is one general text from the FAQ.
- "Cek ukuran saya" uses the dataset's size chart (chest plus 4 cm ease, the AE team's assumption). Products in All size, kain, or "Request by PO" have no size check.
- "Kabari saat tersedia", "Pre-order lewat WhatsApp", "Pesan lewat WhatsApp" and "Minta kabar lewat WhatsApp" open WhatsApp with the message filled in. The site stores nothing for them.
- The "Hubungi admin" buttons open WhatsApp to `VITE_ADMIN_WA`. Without it they use the fake placeholder `6280000000000`, which belongs to no one, so a test chat never reaches a real person.
- The chat rate limit lives in memory, so it resets on restart and is per server instance. Order lookup and points have no rate limit; anyone who knows a phone number can see its points total, not its orders.
- The ID/EN button translates the interface. Product data, template answers and server messages stay in Indonesian.
- Prerendered pages show the prices and stock from the dataset at build time, until the live list arrives.

## Team assumptions

Nothing here comes from the client. Each one needs a yes or a correction from them.

| Assumption | Where it lives |
|-|-|
| Shipping Rp 25.000, free from Rp 1.000.000 | FAQ-026, `shared/pricing.ts` |
| Pickup at the Bintaro or Solo showroom, free | FAQ-027, `shared/showrooms.ts` |
| Test payment by transfer or cash on delivery | FAQ-028 |
| Pre-order takes 14 to 21 working days with a 50% deposit | FAQ-029, `shared/pricing.ts` |
| Shopee prices can differ from shop prices; admin contact through the WhatsApp button | FAQ-013, FAQ-014 |
| Stock numbers are simulated for all 78 products | `is_stock_dummy` in the dataset |
| Chest plus 4 cm ease for a regular fit | `shared/size.ts` |
| One point per Rp 10.000, tiers Kerabat, Sahabat, Keluarga | `shared/loyalty.ts` |
| Product descriptions, built from each product's own fields | `description_source = "tim"` |
| 30 translated display names | `display_name` in the dataset |
| Which categories go together in "Lengkapi gaya Anda" | `src/lib/commerce.ts` |
