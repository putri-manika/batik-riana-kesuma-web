import serverless from 'serverless-http';
import {httpAiClient} from '../src/ai';
import {createApp} from '../src/app';
import {createMemoryStore} from '../src/store/memory';
import {createPostgresStore} from '../src/store/postgres';

const store = process.env.DATABASE_URL
  ? createPostgresStore(process.env.DATABASE_URL)
  : createMemoryStore(undefined, {seedDemo: process.env.POS_DEMO_SEED !== '0'});
const ai = process.env.AI_SERVICE_URL ? httpAiClient(process.env.AI_SERVICE_URL, process.env.AI_SERVICE_TOKEN) : undefined;

export const handler = serverless(createApp({store, ai, aiTimeoutMs: Number(process.env.AI_TIMEOUT_MS ?? 8_000)}));
