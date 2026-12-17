# Putting it online

Live at https://batik-riana-kesuma.netlify.app (Yafik's Netlify team and Neon project `batik-riana-kesuma`).

Netlify serves the prerendered pages in `dist/`, answers unknown addresses with a 404 page, and runs the Express API as one function (`server/functions/api.ts`). `netlify.toml` sends `/api/*` to that function, so the web app calls `/api/v1` on its own address and needs no `VITE_API_URL` or CORS setting.

## Database (Neon)

The Neon project `batik-riana-kesuma` (`purple-math-71158183`, Singapore) holds the database `batik`. To recreate the tables and reload the catalog:

```bash
DATABASE_URL=<Neon connection string> npm --prefix server run db:setup
```

This replaces the products and stock, so it also resets stock bought through test orders.

## Deploy

```bash
npx netlify-cli login                 # once per machine
npx netlify-cli link                  # once per checkout, pick batik-riana-kesuma
npx netlify-cli deploy --build --prod
```

Check `https://batik-riana-kesuma.netlify.app/api/v1/health`: `database` should be `up`.

## Settings

Set these in the Netlify project (Project configuration, Environment variables, or `npx netlify-cli env:set <name> <value>`), then deploy again:

- `DATABASE_URL`: the Neon connection string (set).
- `AI_SERVICE_URL`: the AI service address, when it is online. Until then the chat uses template answers.
- `AI_TIMEOUT_MS`: optional, default 8000.
- `AI_SERVICE_TOKEN`: the shared secret the API sends to the AI service as `x-service-token` (set).
- `VITE_ADMIN_WA`: the WhatsApp number behind the "Hubungi admin" buttons and the footer, digits only; read at build time. Without it the site uses the fake placeholder `6280000000000`.

## AI service (Railway)

The AI team's FastAPI service lives in `ai/` and runs on Railway's free plan from `ai/Dockerfile`, which listens on Railway's `PORT`. Deploy from `ai/` with the Railway CLI (log in once with `railway login`):

```bash
cd ai
railway link        # once per checkout, pick the steadfast-alignment project
railway up --service batik-riana-ai --detach
```

Variables (Railway service, Variables tab): `LLM_PROVIDER=gemini`, `LLM_MODEL=gemini-3.5-flash-lite`, `LLM_TIMEOUT_S=5`, `ADMIN_WHATSAPP_TEST_NUMBER=6280000000000`, and `LLM_API_KEY`, typed into Railway only, never into a file or chat.

`AI_SERVICE_TOKEN` keeps the public Railway address from being used to drain the Gemini quota: with it set, `/api/*` answers 401 unless the request carries the same value in `x-service-token`, and only `/health` stays open. Set the same value on Railway and Netlify without printing it:

```bash
T=$(openssl rand -hex 32) && printf %s "$T" | (cd ai && railway variables --service batik-riana-ai --skip-deploys --set-from-stdin AI_SERVICE_TOKEN) >/dev/null && npx netlify-cli env:set AI_SERVICE_TOKEN "$T" >/dev/null && echo "token set"; unset T
```

Live at https://batik-riana-ai-production.up.railway.app (service `batik-riana-ai` in the Railway project `steadfast-alignment`, the one project the free plan allows). Check `/health`: `llm_enabled` should be `true`. Then set `AI_SERVICE_URL` on Netlify to that address and deploy the web app again. Netlify skips builds whose changes are all inside `ai/` (`ignore` in `netlify.toml`).

The free plan has a small monthly usage credit and sleeps the service when it is idle; the first chat after a quiet spell gets a template answer while it wakes.

## Fallback: Render

`render.yaml` still describes a Node service for the API on Render. If it is used, set `DATABASE_URL`, `AI_SERVICE_URL` and `CORS_ORIGIN` there, and build the web app with `VITE_API_URL=https://<service>.onrender.com/api/v1`.
