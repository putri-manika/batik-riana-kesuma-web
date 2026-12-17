import {readFile} from 'node:fs/promises';
import {seedProducts} from '../../shared/catalog';
import {SHOWROOMS} from '../../shared/pos';
import {createAuthController} from '../src/auth';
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

const auth = createAuthController({store});
if (process.env.POS_DEMO_MODE === '1') {
  await auth.ensureSeeded();
  const {rows} = await store.pool.query<{count: number}>('SELECT COUNT(*)::int AS count FROM orders');
  if ((rows[0]?.count ?? 0) === 0 || process.env.POS_DEMO_RESET === '1') {
    await store.resetDemo?.();
    console.log('POS demo sales and stock adjustments seeded.');
  }
} else {
  const ownerEmail = process.env.POS_OWNER_EMAIL?.trim();
  const ownerPassword = process.env.POS_OWNER_PASSWORD?.trim();
  if (ownerEmail && ownerPassword) {
    const count = await auth.countUsers();
    if (count === 0) {
      await auth.createStaff({
        name: process.env.POS_OWNER_NAME?.trim() || 'Riana Kesuma',
        email: ownerEmail,
        password: ownerPassword,
        role: 'owner',
        showroom: SHOWROOMS[0],
      });
      console.log(`Initial POS owner created: ${ownerEmail}`);
    }
  }
}

console.log(`Tables ready, ${seedProducts.length} products loaded.`);
await store.close();
