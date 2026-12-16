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

const ownerEmail = process.env.POS_OWNER_EMAIL?.trim();
const ownerPassword = process.env.POS_OWNER_PASSWORD?.trim();
if (ownerEmail && ownerPassword) {
  const auth = createAuthController({store});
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

console.log(`Tables ready, ${seedProducts.length} products loaded.`);
await store.close();
