# API

Base path `/api/v1`. JSON in and out. Every error has the same shape:

```json
{"error": "validation", "message": "Data pesanan belum lengkap.", "details": [{"field": "phone", "message": "Nomor WhatsApp harus diawali 08 atau +62."}]}
```

`message` and `details[].message` are in Indonesian, so the web app shows them as they are. `details` appears only on validation errors.

| Status | `error` | When |
|-|-|-|
| 400 | `validation` | A query, path or body value breaks a Joi rule |
| 400 | `bad_json` | The body is not valid JSON |
| 404 | `not_found` | No such product, order or path |
| 409 | `out_of_stock` | An order asks for more than the stock left |
| 413 | `too_large` | Body over 20 kB |
| 422 | `unknown_product` | An order names a product that does not exist |
| 429 | `rate_limited` | More than 20 chat questions a minute from one address |
| 500 | `server_error` | Anything else; the details go to the server log only |

## GET /api/v1/health

```json
{"status": "ok", "store": "postgres", "database": "up", "ai": "configured", "aiService": "up"}
```

Answers 503 with `"status": "degraded"` when the database is down. `ai` says whether `AI_SERVICE_URL` is set; `aiService` says whether that service answers: `up`, `down` or `not_configured`.

## GET /api/v1/products

Query parameters, all optional:

| Name | Values |
|-|-|
| `q` | Text, up to 100 characters. Every word must match the name, category, occasion, technique, material or colour, with synonyms such as "kondangan" for formal |
| `category` | `kemeja-wanita`, `kemeja-pria`, `kain`, `dress`, `outer`, `blouse`, `kebaya`, `shawl` |
| `occasion` | `formal`, `semi-formal`, `kasual` |
| `budget` | `lt-1000` (under Rp 1.000.000), `1000-2000`, `gt-2000` (over Rp 2.000.000) |
| `size` | `XS`, `S`, `M`, `L`, `XL`, `3L`, `All size`; only products with stock in that size |
| `colour` | A colour name, e.g. `Hitam` |
| `inStock` | `1` or `true` |
| `sort` | `terbaru` (default, dataset order), `termurah`, `termahal` |

```json
{"total": 1, "items": [{
  "id": "BRK-005", "name": "Atasan Kemeja Formal Kerja Pria Batik Katun", "category": "kemeja-pria",
  "colours": ["Merah"], "occasions": ["formal"], "price": 775000,
  "stock": {"XL": 1}, "material": "Katun", "sizeChart": "men", "preorder": false,
  "sizeMode": "stock", "stockSimulated": true, "care": "...", "description": "...", "descriptionSource": "tim", "sourceName": "..."
}]}
```

The products come from the Data Science team's dataset, `shared/data/catalog.json` (`data/processed/catalog.json` in the AI repo). `technique` appears only when the dataset says batik tulis; `material` and `sizeChart` only when the dataset has them. `preorder` is the dataset's `is_preorder_available`. No match gives `total: 0`, not an error.

- `sizeMode`: `stock` (stock per size), `all_size`, or `request_po` (made to order, so the web app offers WhatsApp instead of the cart).
- `stockSimulated`: the stock number is made up for the prototype.
- `variants` and `priceFrom`: only on products whose price depends on the option. Orders use the price of the chosen option.
- `sizeDetail`: size in centimetres, when the source gives it.
- `care` is the general care text from the FAQ; `description` is written by the team (`descriptionSource: "tim"`); `sourceName` is the name on the source page.

## GET /api/v1/products/:id

One product in the shape above, or 404.

## GET /api/v1/products/:id/similar

```json
{"items": [/* products */]}
```

In-stock alternatives in priority order: same category, then shared occasion and colours. At most three when the product is sold out, four otherwise.

## POST /api/v1/orders

Creates a test order. No payment happens. The server prices every line from the database and ignores any price the client sends.

```json
{
  "name": "Sinta Dewi",
  "phone": "0812 3456 7890",
  "email": "",
  "shipping": "kirim",
  "address": "Jl. Slamet Riyadi No. 12, Kepatihan",
  "city": "Solo",
  "payment": "transfer",
  "note": "",
  "items": [{"productId": "BRK-030", "size": "L", "quantity": 1}]
}
```

Rules: `name` 2 to 100 characters; `phone` starts with 08 or +62 (spaces and dashes are removed); `email` optional; `shipping` is `kirim` or `ambil`; `address` (10+ characters) and `city` are required for `kirim`; `pickupLocation` is `bintaro` or `solo` for `ambil`; `payment` is `transfer` or `cod`; `items` holds 1 to 20 lines, each with a quantity of 1 to 10. Repeated lines for the same product and size are added together.

Answers 201 with a `Location` header:

```json
{
  "id": "BRK-139C7B5B", "createdAt": "2026-12-06T13:40:00.000Z", "status": "test",
  "customer": {"name": "Sinta Dewi", "phone": "081234567890", "email": null, "address": "...", "city": "Solo"},
  "shipping": "kirim", "payment": "transfer", "pickupLocation": null, "note": null,
  "items": [{"productId": "BRK-030", "name": "Blus Opnesel", "size": "L", "quantity": 1, "price": 775000, "lineTotal": 775000}],
  "subtotal": 775000, "shippingFee": 25000, "total": 800000
}
```

Shipping is free from Rp 1.000.000 and for showroom pickup, otherwise a flat Rp 25.000. Stock goes down in the same database transaction, with the stock rows locked, so two shoppers cannot buy the same last piece.

409 lists each short line:

```json
{"error": "out_of_stock", "message": "Stok berubah. ...", "problems": [{"productId": "BRK-021", "size": "S", "requested": 2, "available": 1}]}
```

## GET /api/v1/orders/:id

Query parameter `phone`, required: the WhatsApp number used at checkout. Answers the order in the shape above. A wrong number gets the same 404 as an unknown order, so an order number alone shows nobody's data. `id` must look like `BRK-XXXXXXXX`.

## GET /api/v1/loyalty

Query parameter `phone`, required. Points of one WhatsApp number, counted from its orders that are not cancelled:

```json
{"phone": "0812*****890", "orders": 2, "totalSpent": 2050000, "points": 205, "tier": "Sahabat", "nextTier": "Keluarga", "pointsToNext": 95}
```

One point per Rp 10.000. Tiers: Kerabat from 0, Sahabat from 100, Keluarga from 300 points (`shared/loyalty.ts`). The rule is the team's proposal and is not in use in the shop. A number without orders gets zero points, not 404.

## POST /api/v1/chat

```json
{"message": "Bahannya apa?", "productId": "BRK-005", "lang": "id", "slots": {}}
```

`message` is 1 to 500 characters. `productId` is optional: the web app sends it when the shopper asks from a product page. `lang` is `id` (default) or `en`. `slots` is optional: the dialog state from the previous answer, sent back as it came.

```json
{
  "text": "Bahan Atasan Kemeja Formal Kerja Pria Batik Katun: Katun.",
  "products": [],
  "followUps": ["Ukuran apa yang pas buat aku?", "Bahannya apa?", "Cara merawatnya"],
  "slots": {},
  "source": "fallback",
  "reason": "not_configured"
}
```

- `source: "ai"`: the AI service answered and passed the number check. `intent` may be present.
- `source: "fallback"`: the API answered from the catalog and FAQ templates. `reason` says why: `not_configured` (no `AI_SERVICE_URL`), `timeout` (slower than `AI_TIMEOUT_MS`, default 8 s), `unreachable`, `error` (the service answered with an error status, such as a spent quota, or an empty answer), or `unverified` (the answer held a rupiah amount that is not in the catalog).
- `products` holds full product records, at most three, so the chat can show cards with an add-to-cart button.
- `slots` is the AI service's dialog state, for example `{"occasion": "Formal", "awaiting": "budget_max"}` after "cari batik buat kondangan". Template answers reset it to `{}`.
- `handoff` appears when the shopper should talk to a person, for example after a complaint or "mau ngomong sama admin": `{"text": "Halo admin ...", "url": "https://wa.me/..."}`. `text` is the WhatsApp message to prefill. `url` is the AI service's WhatsApp link, kept only when it points to `wa.me` or `api.whatsapp.com`; without it the web app builds the link to `VITE_ADMIN_WA`. Template answers set `handoff` too, with `text` only. The chat shows it as a "Hubungi admin" button under the answer.
- Template answers read informal Indonesian: slang and short forms (`brp`, `bs`, `ga`, `kak`, `gan`), common typos of shop words (`kmeja`, `kondangn`), a few English words (`price`, `shirt`, `how much`), a size (`ukuran L ada ga?`), a product code (`BRK-005`), greetings, thanks and emoji-only messages.
- Every question and answer is saved to the `chat_messages` table (in memory without a database). If saving fails the shopper still gets the answer.

### What the API sends to the AI service

`POST {AI_SERVICE_URL}/api/v1/chat`, the AE team's FastAPI contract (`ChatRequest` and `ChatResponse` in their `app/models/schemas.py`):

```json
{"text": "Bahannya apa?", "product_id": "BRK-005", "slots": {}, "lang": "id"}
```

and reads from the answer

```json
{"reply": "...", "intent": "info_produk", "products": [{"product_id": "BRK-005"}], "quick_replies": ["..."], "slots": {}}
```

Only `reply` is required. Product ids not in the catalog are dropped. A `fallback_reason` such as `llm_timeout` marks the answer as `source: "fallback"`. `handoff` is read as an object: the first string field holding a WhatsApp link becomes `url`, and `text`, `message` or `wa_text` (or the link's `text` parameter) becomes `text`. Their exact `handoff` field names are not confirmed yet. `confidence`, `intent_source` and `source` are not used.
