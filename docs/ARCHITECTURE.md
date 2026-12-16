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

`shared/` holds the catalog types and the Data Science team's dataset (`shared/data/catalog.json`, `shared/data/size_chart.json`), the filter and sort, the template assistant, the number check and the shipping rules. The web app and the API both import it, so a filter or a total never differs between them.

## Web app

- `CatalogProvider` (`src/lib/catalog.tsx`) loads `GET /api/v1/products` once and gives pages the live list and stock. Until it answers, and if it fails, pages use the dataset bundled in `shared/catalog.ts`.
- The cart lives in localStorage and checks quantities against the stock it knows. The server checks again at checkout.
- The catalog page filters in the browser with Glaze's `useFilteredRows`, so each filter shows how many products it would leave. It uses the same match and sort as the API.
- The chat sheet sends the open product's id when the shopper is on a product page.
- The chat keeps each conversation, with the dialog `slots`, in sessionStorage per product and language (`src/lib/chat-session.ts`), so closing the sheet or reloading the page keeps it until the tab closes. The unsent text is kept as a draft in localStorage. A question cut off by a reload shows "belum dijawab" with Coba lagi.
- Messages sent while an answer is loading cancel that request and go out again together as one question, so the shopper gets one answer, never two and never out of order. After 4 s the chat says the AI is slow; when the API answers from templates because the AI timed out, or the browser answers offline, the answer has a "Tanya lagi" button.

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

- **No login.** The plan rules out customer accounts, so the cart sits in localStorage and checkout asks only for contact and address.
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
- The dataset has no ratings, discounts, descriptions or care notes per product, so the site shows none and uses the general care guide from the FAQ.
- "Cek ukuran saya" uses the dataset's size chart (chest plus 4 cm ease, the AE team's assumption). Products in All size, kain, or "Request by PO" have no size check.
- The flat Rp 25.000 shipping fee and the pre-order terms (14 to 21 working days, 50% deposit) are our guesses, waiting for the client to confirm.
- "Kabari saat tersedia", "Pre-order" and the newsletter only show a confirmation; nothing is stored or sent.
- The "Hubungi admin" buttons open WhatsApp to `VITE_ADMIN_WA`. Without it they use the fake placeholder `6280000000000`, which belongs to no one, so a test chat never reaches a real person.
- The rate limit lives in memory, so it resets on restart and is per server instance.
- The site is in Indonesian only. English (ID/EN) was an optional extra in the plan and is not built yet.
