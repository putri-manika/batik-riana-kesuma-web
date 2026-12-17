import {httpAiClient} from './ai';
import {createApp} from './app';
import {createMemoryStore} from './store/memory';
import {createPostgresStore} from './store/postgres';

const port = Number(process.env.PORT ?? 3000);
const store = process.env.DATABASE_URL
  ? createPostgresStore(process.env.DATABASE_URL)
  : createMemoryStore(undefined, {seedDemo: process.env.POS_DEMO_SEED !== '0'});
const ai = process.env.AI_SERVICE_URL ? httpAiClient(process.env.AI_SERVICE_URL, process.env.AI_SERVICE_TOKEN) : undefined;
const corsOrigin = process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map(s => s.trim()) : '*';

const app = createApp({store, ai, corsOrigin, aiTimeoutMs: Number(process.env.AI_TIMEOUT_MS ?? 8_000)});

app.listen(port, () => {
  console.log(`API on http://localhost:${port}/api/v1 (store: ${store.kind}, AI: ${ai ? process.env.AI_SERVICE_URL : 'template answers only'})`);
});
