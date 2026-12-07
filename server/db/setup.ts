import {readFile} from 'node:fs/promises';
import {seedProducts} from '../../shared/catalog';
import {createPostgresStore, setupDatabase} from '../src/store/postgres';

// Usage: DATABASE_URL=postgres://... npm run db:setup
const url = process.env.DATABASE_URL;
if (!url) {
  console.error('Set DATABASE_URL first, for example the Neon connection string.');
  process.exit(1);
}
const store = createPostgresStore(url);
const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
await setupDatabase(store.pool, schema, seedProducts);
console.log(`Tables ready, ${seedProducts.length} products loaded.`);
await store.close();
