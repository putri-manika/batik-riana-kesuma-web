-- Batik Riana Kesuma prototype schema (PostgreSQL 15+, works on Neon).
-- Run with: npm run db:setup (creates tables and loads the sample catalog).

CREATE TABLE IF NOT EXISTS products (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  category        TEXT NOT NULL,
  technique       TEXT,
  colours         TEXT[] NOT NULL,
  occasions       TEXT[] NOT NULL,
  price           INTEGER NOT NULL CHECK (price > 0),
  material        TEXT,
  size_chart      TEXT,
  preorder        BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order      INTEGER NOT NULL DEFAULT 0
);

-- One row per product and size. 'All size' is a size too.
CREATE TABLE IF NOT EXISTS product_stock (
  product_id  TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size        TEXT NOT NULL,
  quantity    INTEGER NOT NULL CHECK (quantity >= 0),
  PRIMARY KEY (product_id, size)
);

-- Test orders from the dummy checkout and live showroom POS sales.
CREATE TABLE IF NOT EXISTS orders (
  id              TEXT PRIMARY KEY,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  channel         TEXT NOT NULL DEFAULT 'online' CHECK (channel IN ('online', 'pos')),
  status          TEXT NOT NULL DEFAULT 'test' CHECK (status IN ('test', 'paid', 'void')),
  name            TEXT NOT NULL,
  phone           TEXT,
  email           TEXT,
  address         TEXT,
  city            TEXT,
  shipping        TEXT NOT NULL CHECK (shipping IN ('kirim', 'ambil')),
  payment         TEXT NOT NULL CHECK (payment IN ('transfer', 'cod', 'cash', 'qris', 'card')),
  payment_ref     TEXT,
  note            TEXT,
  subtotal        INTEGER NOT NULL,
  discount        INTEGER NOT NULL DEFAULT 0 CHECK (discount >= 0),
  discount_reason TEXT,
  shipping_fee    INTEGER NOT NULL,
  total           INTEGER NOT NULL,
  amount_tendered INTEGER,
  change_due      INTEGER,
  showroom        TEXT,
  cashier_id      TEXT,
  cashier_name    TEXT,
  voided_at       TIMESTAMPTZ,
  void_reason     TEXT,
  voided_by       TEXT,
  pickup_location TEXT
);

-- TODO-UPDATE-COMMENT: pickup_location is also added here for databases created before pickup locations
-- ---
-- Idempotent migration columns for databases created before POS support.
ALTER TABLE orders ALTER COLUMN phone DROP NOT NULL;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS channel TEXT NOT NULL DEFAULT 'online';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_ref TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount_reason TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS amount_tendered INTEGER;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS change_due INTEGER;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS showroom TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cashier_id TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cashier_name TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS voided_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS void_reason TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS voided_by TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS pickup_location TEXT;
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_payment_check;
ALTER TABLE orders ADD CONSTRAINT orders_payment_check CHECK (payment IN ('transfer', 'cod', 'cash', 'qris', 'card'));
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_status_check CHECK (status IN ('test', 'paid', 'void'));
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_channel_check;
ALTER TABLE orders ADD CONSTRAINT orders_channel_check CHECK (channel IN ('online', 'pos'));

CREATE TABLE IF NOT EXISTS order_items (
  order_id    TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id  TEXT NOT NULL REFERENCES products(id),
  name        TEXT NOT NULL,
  size        TEXT NOT NULL,
  quantity    INTEGER NOT NULL CHECK (quantity > 0),
  price       INTEGER NOT NULL,
  line_total  INTEGER NOT NULL,
  PRIMARY KEY (order_id, product_id, size)
);

CREATE TABLE IF NOT EXISTS stock_adjustments (
  id          TEXT PRIMARY KEY,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  product_id  TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size        TEXT NOT NULL,
  previous    INTEGER NOT NULL,
  quantity    INTEGER NOT NULL CHECK (quantity >= 0),
  delta       INTEGER NOT NULL,
  reason      TEXT NOT NULL,
  actor_id    TEXT NOT NULL,
  actor_name  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id           BIGSERIAL PRIMARY KEY,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  message      TEXT NOT NULL,
  product_id   TEXT,
  lang         TEXT NOT NULL,
  reply        TEXT NOT NULL,
  product_ids  TEXT[] NOT NULL DEFAULT '{}',
  source       TEXT NOT NULL CHECK (source IN ('ai', 'fallback')),
  reason       TEXT,
  intent       TEXT
);

-- Better Auth tables (PostgreSQL camelCase identifiers).
CREATE TABLE IF NOT EXISTS "user" (
  "id"            TEXT NOT NULL PRIMARY KEY,
  "name"          TEXT NOT NULL,
  "email"         TEXT NOT NULL UNIQUE,
  "emailVerified" BOOLEAN NOT NULL DEFAULT FALSE,
  "image"         TEXT,
  "role"          TEXT NOT NULL DEFAULT 'cashier',
  "showroom"      TEXT NOT NULL DEFAULT 'Solo - Kepatihan',
  "createdAt"     TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt"     TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "role" TEXT NOT NULL DEFAULT 'cashier';
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "showroom" TEXT NOT NULL DEFAULT 'Solo - Kepatihan';

CREATE TABLE IF NOT EXISTS "session" (
  "id"        TEXT NOT NULL PRIMARY KEY,
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "token"     TEXT NOT NULL UNIQUE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "userId"    TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "account" (
  "id"                    TEXT NOT NULL PRIMARY KEY,
  "accountId"             TEXT NOT NULL,
  "providerId"            TEXT NOT NULL,
  "userId"                TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "accessToken"           TEXT,
  "refreshToken"          TEXT,
  "idToken"               TEXT,
  "accessTokenExpiresAt"  TIMESTAMPTZ,
  "refreshTokenExpiresAt" TIMESTAMPTZ,
  "scope"                 TEXT,
  "password"              TEXT,
  "createdAt"             TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt"             TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "verification" (
  "id"         TEXT NOT NULL PRIMARY KEY,
  "identifier" TEXT NOT NULL,
  "value"      TEXT NOT NULL,
  "expiresAt"  TIMESTAMPTZ NOT NULL,
  "createdAt"  TIMESTAMPTZ,
  "updatedAt"  TIMESTAMPTZ
);
