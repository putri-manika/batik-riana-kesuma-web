# Architecture

```
 Browser (React + Glaze)
   │  axios, /api
   ▼
 Express API (server/) ── Joi checks every input
   │            │
   │            └── POST {AI_SERVICE_URL}/chat ──► FastAPI service (AI team):
   │                 timeout, number check,        intent classifier + LLM
   │                 template answers on failure
   ▼
 PostgreSQL on Neon (products, product_stock, orders, order_items)
```

`shared/` holds the catalog types and sample data, the filter and sort, the template assistant, the number check and the shipping rules. The web app and the API both import it, so a filter or a total never differs between them.

## Web app

- `CatalogProvider` (`src/lib/catalog.tsx`) loads `GET /api/products` once and gives pages the live list and stock. Until it answers, and if it fails, pages use the sample catalog from `shared/catalog.ts`.
- The cart lives in localStorage and checks quantities against the stock it knows. The server checks again at checkout.
- The catalog page filters in the browser with Glaze's `useFilteredRows`, so each filter shows how many products it would leave. It uses the same match and sort as the API.
- The chat sheet sends the open product's id when the shopper is on a product page.

## API

- `src/app.ts`: routes. Each one validates with a Joi schema from `src/schemas.ts` before it touches data.
- `src/store/`: one interface, two stores. `memory.ts` for local runs and tests; `postgres.ts` when `DATABASE_URL` is set. `order.ts` builds an order from catalog prices; both stores use it.
- `src/ai.ts`: calls the AI service and decides when to fall back.
- `db/schema.sql` and `db/setup.ts`: tables and seed. Running setup again resets products and stock to the seed and keeps orders.

## Database

| Table | Holds |
|-|-|
| `products` | One row per product: name, category, technique, motif, origin, colours and occasions (text arrays), price, original price, rating, description, material, care, sort order |
| `product_stock` | Stock per product and size (`All size` counts as a size). Quantity can't go below 0 |
| `orders` | Test orders: contact, shipping, payment method, subtotal, shipping fee, total. No payment data |
| `order_items` | Lines of each order with the price at the time of the order |

## AI integration

1. The web app posts the question (and product id) to `POST /api/chat`.
2. The API sends it to the AI service with a timeout (`AI_TIMEOUT_MS`, default 8 s).
3. If the service answers, the API checks every rupiah amount in the answer against catalog prices, store rules and the budget the shopper typed. A made-up amount sends the shopper the template answer instead.
4. If the service is slow, down, out of quota or not set, the API answers from `shared/assistant.ts`: FAQ entries plus catalog search by category, occasion and budget, and product questions (price, stock, material, care, colour, motif) when a product id came with the question.
5. If the API itself is down, the browser runs the same template code on the sample catalog.

Each reply says where it came from, and the chat shows a short note under template answers.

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
- Product photos are placeholders until the client sends photos.
- The size chart in `src/lib/size.ts`, the flat Rp 25.000 shipping fee and the pre-order terms (14 to 21 working days, 50% deposit) are our guesses, waiting for the client to confirm.
- The AI request and answer shape is our proposal until the AE team confirms theirs.
- "Kabari saat tersedia", "Pre-order" and the newsletter only show a confirmation; nothing is stored or sent.
- The "Hubungi admin" button appears only when `VITE_ADMIN_WA` holds the team's test number.
- The rate limit lives in memory, so it resets on restart and is per server instance.
- The site is in Indonesian only. English (ID/EN) was an optional extra in the plan and is not built yet.
