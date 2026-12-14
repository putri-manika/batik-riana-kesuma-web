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

-- Test orders from the dummy checkout. No payment data is stored.
CREATE TABLE IF NOT EXISTS orders (
  id             TEXT PRIMARY KEY,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  status         TEXT NOT NULL DEFAULT 'test',
  name           TEXT NOT NULL,
  phone          TEXT NOT NULL,
  email          TEXT,
  address        TEXT,
  city           TEXT,
  shipping       TEXT NOT NULL CHECK (shipping IN ('kirim', 'ambil')),
  payment        TEXT NOT NULL CHECK (payment IN ('transfer', 'cod')),
  note           TEXT,
  subtotal       INTEGER NOT NULL,
  shipping_fee   INTEGER NOT NULL,
  total          INTEGER NOT NULL
);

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
