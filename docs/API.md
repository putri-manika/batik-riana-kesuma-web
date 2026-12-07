# API

Base path `/api`. JSON in and out. Every error has the same shape:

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

## GET /api/health

```json
{"status": "ok", "store": "postgres", "database": "up", "ai": "configured"}
```

Answers 503 with `"status": "degraded"` when the database is down.

## GET /api/products

Query parameters, all optional:

| Name | Values |
|-|-|
| `q` | Text, up to 100 characters. Matches name, motif, origin, colour, category and technique |
| `category` | `women`, `men`, `kebaya-kain`, `casual`, `muslim`, `shawl` |
| `occasion` | `kondangan`, `kerja`, `santai`, `hadiah` |
| `budget` | `lt-500` (under Rp 500.000), `500-1000`, `gt-1000` (over Rp 1.000.000) |
| `size` | `S`, `M`, `L`, `XL`, `XXL`, `All size`; only products with stock in that size |
| `colour` | A colour name, e.g. `Hitam` |
| `technique` | `tulis`, `cap`, `kombinasi` |
| `inStock` | `1` or `true` |
| `sort` | `terbaru` (default), `termurah`, `termahal`, `rating` |

```json
{"total": 1, "items": [{
  "id": "kemeja-parang-slim-fit", "name": "Kemeja Batik Parang Slim Fit", "category": "men",
  "technique": "cap", "motif": "Parang", "origin": "Solo", "colours": ["Coklat", "Sogan"],
  "occasions": ["kondangan", "kerja"], "price": 925000, "rating": 4.5, "reviews": 57, "isNew": true,
  "stock": {"M": 5, "L": 6, "XL": 3, "XXL": 2},
  "description": "...", "material": "Katun primisima.", "care": "..."
}]}
```

`originalPrice` appears only on discounted items. No match gives `total: 0`, not an error.

## GET /api/products/:id

One product in the shape above, or 404.

## GET /api/products/:id/similar

```json
{"items": [/* products */]}
```

In-stock alternatives in priority order: same category, then same motif, then shared occasions. At most three when the product is sold out, four otherwise.

## POST /api/orders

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
  "items": [{"productId": "kemeja-parang-slim-fit", "size": "L", "quantity": 1}]
}
```

Rules: `name` 2 to 100 characters; `phone` starts with 08 or +62 (spaces and dashes are removed); `email` optional; `shipping` is `kirim` or `ambil`; `address` (10+ characters) and `city` are required for `kirim`; `payment` is `transfer` or `cod`; `items` holds 1 to 20 lines, each with a quantity of 1 to 10. Repeated lines for the same product and size are added together.

Answers 201 with a `Location` header:

```json
{
  "id": "BRK-139C7B5B", "createdAt": "2026-12-06T13:40:00.000Z", "status": "test",
  "customer": {"name": "Sinta Dewi", "phone": "081234567890", "email": null, "address": "...", "city": "Solo"},
  "shipping": "kirim", "payment": "transfer", "note": null,
  "items": [{"productId": "kemeja-parang-slim-fit", "name": "Kemeja Batik Parang Slim Fit", "size": "L", "quantity": 1, "price": 925000, "lineTotal": 925000}],
  "subtotal": 925000, "shippingFee": 25000, "total": 950000
}
```

Shipping is free from Rp 1.000.000 and for showroom pickup, otherwise a flat Rp 25.000. Stock goes down in the same database transaction, with the stock rows locked, so two shoppers cannot buy the same last piece.

409 lists each short line:

```json
{"error": "out_of_stock", "message": "Stok berubah. ...", "problems": [{"productId": "kebaya-kutubaru-sido-mukti", "size": "S", "requested": 2, "available": 1}]}
```

## GET /api/orders/:id

The order in the shape above. `id` must look like `BRK-XXXXXXXX`.

## POST /api/chat

```json
{"message": "Bahannya apa?", "productId": "kemeja-parang-slim-fit", "lang": "id"}
```

`message` is 1 to 500 characters. `productId` is optional: the web app sends it when the shopper asks from a product page. `lang` is `id` (default) or `en`.

```json
{
  "text": "Bahan Kemeja Batik Parang Slim Fit: Katun primisima.",
  "products": [],
  "followUps": ["Ukuran apa yang pas buat aku?", "Bahannya apa?", "Cara merawatnya"],
  "source": "fallback",
  "reason": "not_configured"
}
```

- `source: "ai"`: the AI service answered and passed the number check. `intent` may be present.
- `source: "fallback"`: the API answered from the catalog and FAQ templates. `reason` says why: `not_configured` (no `AI_SERVICE_URL`), `timeout` (slower than `AI_TIMEOUT_MS`, default 8 s), `unreachable`, `error` (the service answered with an error status, such as a spent quota, or an empty answer), or `unverified` (the answer held a rupiah amount that is not in the catalog).
- `products` holds full product records, at most three, so the chat can show cards with an add-to-cart button.

### What the API sends to the AI service

`POST {AI_SERVICE_URL}/chat`

```json
{"message": "Bahannya apa?", "product_id": "kemeja-parang-slim-fit", "lang": "id"}
```

and expects

```json
{"answer": "...", "intent": "bahan", "product_ids": ["..."], "follow_ups": ["..."]}
```

Only `answer` is required (`text` also works). Unknown product ids are dropped. This contract is our proposal; confirm it with the AE team and change `server/src/ai.ts` if theirs differs.
