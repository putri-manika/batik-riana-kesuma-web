# Batik Riana Kesuma

[![CI](https://github.com/putri-manika/batik-riana-kesuma-web/actions/workflows/ci.yml/badge.svg)](https://github.com/putri-manika/batik-riana-kesuma-web/actions/workflows/ci.yml)

Phone-friendly store prototype with an AI shopping assistant. Asah 2026 capstone, team A26-CS290.

Live: https://batik-riana-kesuma.netlify.app

Mockup: [Batik Riana Kesuma - Asah Capstone](https://www.figma.com/design/tVhUhysNuLk4298juTd2YQ/Batik-Riana-Kesuma---Asah-Capstone) on Figma. The team designed the screens there before development: the file already held the landing, catalog, product, checkout and chat frames on 5 December 2026, two days before the first commit.

- Web app: React 19, Vite, Tailwind 4, axios, and the [Glaze](https://design.how/systems/glaze) design system.
- API (`server/`): Express 5, Joi, PostgreSQL on Neon, running as a Netlify Function next to the web app. It serves the catalog, takes test orders, and passes chat questions to the AI team's FastAPI service, with template answers when that service fails.

## Scope

The team took the Batik Riana Kesuma use case only; Batik Tjah Ayoe is not part of this project. Checkout is a simulation, stock is simulated, and nothing connects to the shop's own systems. [docs/BRIEF-FIT.md](docs/BRIEF-FIT.md) maps every point of the clinic brief to the feature that covers it.

## Run it locally

Needs Node 22 or later.

```bash
npm install
npm --prefix server install

npm run dev:api    # API on http://localhost:3000/api/v1 (sample data in memory)
npm run dev        # web app on http://localhost:5173, forwards /api/v1 to port 3000
```

The API keeps data in memory until you give it a database. To use Postgres (Neon or local):

```bash
cp server/.env.example server/.env    # set DATABASE_URL, and AI_SERVICE_URL when the AI service is up
npm --prefix server run db:setup      # creates the tables and loads the Data Science catalog
```

If the API is not running, the web app still works: it shows the bundled catalog, answers chat from the catalog in the browser, and saves test orders on the device. It tells the shopper each time.

## Checks

```bash
npm run typecheck   # web app and API
npm run lint        # oxlint
npm run lint:glaze  # Glaze lint, must report nothing
npm test            # shared logic: filters, template answers, number check, shipping, size helper
npm run test:api    # API tests; set TEST_DATABASE_URL to also test against Postgres
npm run e2e         # browser tests at phone and desktop width (needs both servers running and Chrome)
npm run build
```

Screenshots of the last run and how to repeat it: [docs/TESTING.md](docs/TESTING.md).

## Screens

| Route | Screen |
|-|-|
| `/` | Landing |
| `/katalog` | Catalog with search and filters: category, occasion, budget, size, colour, material, in stock |
| `/produk/:id` | Product detail, "Cek ukuran saya" size helper, made-to-order products, sold-out state with pre-order and similar products |
| `/keranjang` | Cart (kept in localStorage) |
| `/checkout` | Test checkout without login, with an order summary to send to WhatsApp |
| `/favorit` | Saved products (kept in localStorage) |
| `/pesanan` | Order lookup by number and phone, loyalty points |
| `/panduan`, `/pengiriman-retur`, `/tentang`, `/privasi` | Size and care guide, shipping and returns, about, privacy |
| `/pos` | Cashier, behind a login |
| chat button | Assistant on every page. On a product page it sends that product with the question |

## Docs

- [docs/BRIEF-FIT.md](docs/BRIEF-FIT.md): clinic brief against what is built, and the project brief (Indonesian)
- [docs/KV.md](docs/KV.md): key visual proposal (Indonesian)
- [docs/DEMO.md](docs/DEMO.md): demo checklist and script (Indonesian)
- [docs/SERAH-TERIMA.md](docs/SERAH-TERIMA.md): handover, access, data sources and permissions (Indonesian)
- [docs/API.md](docs/API.md): endpoints, request and answer shapes, errors
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the parts fit, database schema, AI integration, design choices, limits
- [docs/TESTING.md](docs/TESTING.md): test screenshots, how to repeat them, and what the tests cover
- [docs/PANDUAN.md](docs/PANDUAN.md): user guide in Indonesian
- [docs/DEPLOY.md](docs/DEPLOY.md): putting the site and API online

## Glaze rules

Every UI change follows `.claude/skills/glaze/SKILL.md`. Build from `src/components/glaze`, use only Glaze tokens, and keep the Glaze lint clean. The design.how skills (ui-review, migrate-design-system and the rest) are in `.claude/skills` and `.agents/skills`.

## Where things live

- `shared/`: catalog data and types, filters, template assistant, number check, shipping rules. Used by both the web app and the API, so they agree.
- `server/`: Express API (`src/app.ts` routes, `src/schemas.ts` Joi rules, `src/ai.ts` AI client and fallback, `src/store/` memory and Postgres stores, `db/schema.sql`)
- `src/components/glaze`, `src/lib/glaze`: Glaze components, theme and lint (vendored from the registry, do not edit by hand)
- `src/components/site`: header, footer, layout
- `src/components/shop`: product card, price, size check, order summary
- `src/components/chat`: assistant sheet
- `src/lib/api.ts`: API calls with the offline fallbacks; `src/lib/catalog.tsx`: loads products from the API
- `src/pages`: one file per route
- `tests/`, `server/test/`, `e2e/`: tests
