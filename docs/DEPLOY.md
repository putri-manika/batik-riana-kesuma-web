# Putting it online

Nothing here has been deployed yet. These are the steps when the team is ready.

## Database (Neon)

1. Create a Neon project and copy its connection string (it ends with `?sslmode=require`).
2. `DATABASE_URL=... npm --prefix server run db:setup`

## API (Render, the plan's fallback host)

`render.yaml` describes the service. In Render, make a Blueprint from the repository, then set:

- `DATABASE_URL`: the Neon string
- `AI_SERVICE_URL`: the AI service address, when it is online
- `CORS_ORIGIN`: the web app address, e.g. `https://batik-riana-kesuma.<account>.workers.dev`

Check `https://<service>.onrender.com/api/v1/health`.

Express can also run on Cloudflare Workers with the `nodejs_compat` flag, but `pg` and long AI calls make Render the simpler choice for this prototype.

## Web app (Cloudflare Workers static assets)

```bash
VITE_API_URL=https://<service>.onrender.com/api/v1 npm run build
npx wrangler deploy        # uses wrangler.jsonc, serves dist/ with single-page routing
```

Set `VITE_ADMIN_WA` at build time as well to show the "Hubungi admin" button.
