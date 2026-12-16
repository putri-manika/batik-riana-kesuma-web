# Putting it online

Live at https://batik-riana-kesuma.netlify.app (Yafik's Netlify team and Neon project `batik-riana-kesuma`).

Netlify serves `dist/` with single-page routing and runs the Express API as one function (`server/functions/api.ts`). `netlify.toml` sends `/api/*` to that function, so the web app calls `/api/v1` on its own address and needs no `VITE_API_URL` or CORS setting.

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
- `VITE_ADMIN_WA`: the WhatsApp number behind the "Hubungi admin" buttons and the footer, digits only; read at build time. Without it the site uses the fake placeholder `6280000000000`.

## AI service (Render)

The AI team's FastAPI service lives in `ai/`. On Render, create a Web Service from this repository with:

- Root Directory: `ai`
- Runtime: Python, Build command `pip install -r requirements.txt`, Start command `uvicorn main:app --host 0.0.0.0 --port $PORT`
- Health check path: `/health`
- Environment: `PYTHON_VERSION=3.13`, `LLM_PROVIDER=gemini`, `LLM_API_KEY`, `LLM_MODEL=gemini-3.5-flash-lite`, `ADMIN_WHATSAPP_TEST_NUMBER=6280000000000`. Type the key into Render only, never into a file or chat.

Render only redeploys when `ai/` changes. Netlify skips builds whose changes are all inside `ai/` (`ignore` in `netlify.toml`). Once the service is up, set `AI_SERVICE_URL` on Netlify to its address, such as `https://<service>.onrender.com`, and deploy the web app again.

The free plan sleeps after 15 minutes idle and takes about a minute to wake, so the first chat after a quiet spell gets a template answer.

## Fallback: Render

`render.yaml` still describes a Node service for the API on Render. If it is used, set `DATABASE_URL`, `AI_SERVICE_URL` and `CORS_ORIGIN` there, and build the web app with `VITE_API_URL=https://<service>.onrender.com/api/v1`.
