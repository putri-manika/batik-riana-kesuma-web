import {betterAuth} from 'better-auth';
import {memoryAdapter} from 'better-auth/adapters/memory';
import {fromNodeHeaders, toNodeHandler} from 'better-auth/node';
import {customSession} from 'better-auth/plugins';
import type {Request as ExpressRequest, Response as ExpressResponse} from 'express';
import {SHOWROOMS, type PosUser, type ShowroomName, type StaffMember, type StaffRole} from '../../shared/pos';
import {ConflictError, type Store} from './store/types';

export const DEV_OWNER_EMAIL = 'owner@rianakesuma.id';
export const DEV_OWNER_PASSWORD = 'BatikRiana2026!';
export const DEV_CASHIER_EMAIL = 'kasir@rianakesuma.id';
export const DEV_CASHIER_PASSWORD = 'KasirSolo2026!';

type MemoryUserRow = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  role?: string;
  showroom?: string;
  createdAt: Date | string;
  updatedAt: Date | string;
};

type MemoryRow = Record<string, unknown>;

type AuthUserRow = {
  id: string;
  name: string;
  email: string;
  role: string | null;
  showroom: string | null;
  createdAt: Date | string;
};

export type AuthControllerOptions = {
  store: Store;
  corsOrigin?: string | string[];
  baseURL?: string;
  secret?: string;
};

function normalizeRole(value?: string | null): StaffRole {
  return value === 'owner' ? 'owner' : 'cashier';
}

function normalizeShowroom(value?: string | null): ShowroomName {
  return SHOWROOMS.includes(value as ShowroomName) ? (value as ShowroomName) : SHOWROOMS[0];
}

function toStaffMember(row: AuthUserRow): StaffMember {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: normalizeRole(row.role),
    showroom: normalizeShowroom(row.showroom),
    createdAt: new Date(row.createdAt).toISOString(),
  };
}

export function createAuthController({store, corsOrigin = '*', baseURL, secret}: AuthControllerOptions) {
  const memoryDb: {
    user: MemoryUserRow[];
    session: MemoryRow[];
    account: MemoryRow[];
    verification: MemoryRow[];
  } = {
    user: [],
    session: [],
    account: [],
    verification: [],
  };

  const resolvedBaseUrl = baseURL ?? process.env.BETTER_AUTH_URL ?? process.env.URL ?? 'http://localhost:3000';
  const resolvedSecret = secret ?? process.env.BETTER_AUTH_SECRET ?? 'brk-dev-secret-change-in-production-32chars';

  const explicitOrigins = corsOrigin !== '*'
    ? (Array.isArray(corsOrigin) ? corsOrigin : [corsOrigin]).map(s => s.trim()).filter(Boolean)
    : [];

  const trustedOrigins = explicitOrigins.length > 0
    ? [...new Set([...explicitOrigins, resolvedBaseUrl, process.env.URL].filter(Boolean) as string[])]
    : (request?: globalThis.Request) => {
        const origin = request?.headers.get('origin');
        return [
          ...new Set(
            [
              origin,
              resolvedBaseUrl,
              process.env.URL,
              'http://localhost:5173',
              'http://localhost:4173',
              'http://localhost:3000',
              'http://127.0.0.1:5173',
              'http://127.0.0.1:3000',
            ].filter(Boolean) as string[],
          ),
        ];
      };

  const findUserRow = async (id: string): Promise<AuthUserRow | undefined> => {
    if (store.kind === 'postgres' && store.pool) {
      const {rows} = await store.pool.query<AuthUserRow>(
        'SELECT "id", "name", "email", "role", "showroom", "createdAt" FROM "user" WHERE "id" = $1',
        [id],
      );
      return rows[0];
    }
    const found = memoryDb.user.find(u => u.id === id);
    if (!found) return undefined;
    return {
      id: found.id,
      name: found.name,
      email: found.email,
      role: found.role ?? null,
      showroom: found.showroom ?? null,
      createdAt: found.createdAt,
    };
  };

  const auth = betterAuth({
    basePath: '/api/auth',
    baseURL: resolvedBaseUrl,
    secret: resolvedSecret,
    database: store.kind === 'postgres' && store.pool ? store.pool : memoryAdapter(memoryDb),
    trustedOrigins,
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      minPasswordLength: 8,
    },
    user: {
      additionalFields: {
        role: {
          type: 'string',
          required: false,
          defaultValue: 'cashier',
          input: false,
          returned: true,
        },
        showroom: {
          type: 'string',
          required: false,
          defaultValue: SHOWROOMS[0],
          input: false,
          returned: true,
        },
      },
    },
    plugins: [
      customSession(async ({user, session}) => {
        const meta = await findUserRow(user.id);
        return {
          session,
          user: {
            ...user,
            role: normalizeRole(meta?.role ?? (user as {role?: string}).role),
            showroom: normalizeShowroom(meta?.showroom ?? (user as {showroom?: string}).showroom),
          },
        };
      }),
    ],
  });

  const nodeHandler = toNodeHandler(auth);

  const countUsers = async (): Promise<number> => {
    if (store.kind === 'postgres' && store.pool) {
      const {rows} = await store.pool.query<{count: string}>('SELECT COUNT(*)::text AS count FROM "user"');
      return Number(rows[0]?.count ?? 0);
    }
    return memoryDb.user.length;
  };

  const listStaff = async (): Promise<StaffMember[]> => {
    if (store.kind === 'postgres' && store.pool) {
      const {rows} = await store.pool.query<AuthUserRow>(
        'SELECT "id", "name", "email", "role", "showroom", "createdAt" FROM "user" ORDER BY CASE WHEN "role" = \'owner\' THEN 0 ELSE 1 END, "createdAt" ASC',
      );
      return rows.map(toStaffMember);
    }
    return [...memoryDb.user]
      .sort((a, b) => (a.role === 'owner' ? 0 : 1) - (b.role === 'owner' ? 0 : 1))
      .map(u => toStaffMember({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role ?? 'cashier',
        showroom: u.showroom ?? SHOWROOMS[0],
        createdAt: u.createdAt,
      }));
  };

  const createStaff = async (input: {
    name: string;
    email: string;
    password: string;
    role: StaffRole;
    showroom: ShowroomName;
  }): Promise<StaffMember> => {
    const email = input.email.trim().toLowerCase();
    const name = input.name.trim();
    const showroom = normalizeShowroom(input.showroom);

    if (store.kind === 'postgres' && store.pool) {
      const existing = await store.pool.query('SELECT 1 FROM "user" WHERE lower("email") = $1', [email]);
      if (existing.rows.length) throw new ConflictError('Email sudah digunakan akun lain.');
    } else if (memoryDb.user.some(u => u.email.toLowerCase() === email)) {
      throw new ConflictError('Email sudah digunakan akun lain.');
    }

    const result = await auth.api.signUpEmail({
      body: {
        name,
        email,
        password: input.password,
      },
    });
    const userId = result.user.id;

    if (store.kind === 'postgres' && store.pool) {
      const {rows} = await store.pool.query<AuthUserRow>(
        'UPDATE "user" SET "role" = $2, "showroom" = $3, "updatedAt" = now() WHERE "id" = $1 RETURNING "id", "name", "email", "role", "showroom", "createdAt"',
        [userId, input.role, showroom],
      );
      return toStaffMember(rows[0]);
    }

    const memUser = memoryDb.user.find(u => u.id === userId);
    if (!memUser) throw new Error('Gagal menyimpan akun staf.');
    memUser.role = input.role;
    memUser.showroom = showroom;
    return toStaffMember({
      id: memUser.id,
      name: memUser.name,
      email: memUser.email,
      role: memUser.role,
      showroom: memUser.showroom,
      createdAt: memUser.createdAt,
    });
  };

  const updateStaff = async (id: string, patch: {role?: StaffRole; showroom?: ShowroomName}): Promise<StaffMember | undefined> => {
    const current = await findUserRow(id);
    if (!current) return undefined;

    const nextRole = patch.role ?? normalizeRole(current.role);
    const nextShowroom = patch.showroom ? normalizeShowroom(patch.showroom) : normalizeShowroom(current.showroom);

    if (normalizeRole(current.role) === 'owner' && nextRole !== 'owner') {
      const staff = await listStaff();
      const ownerCount = staff.filter(s => s.role === 'owner').length;
      if (ownerCount <= 1) {
        throw new ConflictError('Minimal harus ada satu akun owner aktif.');
      }
    }

    if (store.kind === 'postgres' && store.pool) {
      const {rows} = await store.pool.query<AuthUserRow>(
        'UPDATE "user" SET "role" = $2, "showroom" = $3, "updatedAt" = now() WHERE "id" = $1 RETURNING "id", "name", "email", "role", "showroom", "createdAt"',
        [id, nextRole, nextShowroom],
      );
      return rows[0] && toStaffMember(rows[0]);
    }

    const memUser = memoryDb.user.find(u => u.id === id);
    if (!memUser) return undefined;
    memUser.role = nextRole;
    memUser.showroom = nextShowroom;
    memUser.updatedAt = new Date();
    return toStaffMember({
      id: memUser.id,
      name: memUser.name,
      email: memUser.email,
      role: memUser.role,
      showroom: memUser.showroom,
      createdAt: memUser.createdAt,
    });
  };

  const deleteStaff = async (id: string, actorId: string): Promise<boolean> => {
    if (id === actorId) {
      throw new ConflictError('Akun yang sedang aktif tidak bisa dihapus.');
    }
    const target = await findUserRow(id);
    if (!target) return false;
    if (normalizeRole(target.role) === 'owner') {
      const staff = await listStaff();
      const ownerCount = staff.filter(s => s.role === 'owner').length;
      if (ownerCount <= 1) {
        throw new ConflictError('Minimal harus ada satu akun owner aktif.');
      }
    }

    if (store.kind === 'postgres' && store.pool) {
      const {rowCount} = await store.pool.query('DELETE FROM "user" WHERE "id" = $1', [id]);
      return (rowCount ?? 0) > 0;
    }

    memoryDb.user = memoryDb.user.filter(u => u.id !== id);
    memoryDb.session = memoryDb.session.filter(s => s.userId !== id);
    memoryDb.account = memoryDb.account.filter(a => a.userId !== id);
    return true;
  };

  let seedPromise: Promise<void> | null = null;
  const ensureSeeded = async () => {
    const shouldSeed = store.kind === 'memory' || process.env.POS_DEMO_MODE === '1';
    if (!shouldSeed) return;
    if (!seedPromise) {
      seedPromise = (async () => {
        if ((await countUsers()) > 0) return;
        await createStaff({
          name: 'Riana Kesuma',
          email: DEV_OWNER_EMAIL,
          password: DEV_OWNER_PASSWORD,
          role: 'owner',
          showroom: SHOWROOMS[0],
        });
        await createStaff({
          name: 'Sari Kasir',
          email: DEV_CASHIER_EMAIL,
          password: DEV_CASHIER_PASSWORD,
          role: 'cashier',
          showroom: SHOWROOMS[0],
        });
      })().catch(err => {
        seedPromise = null;
        throw err;
      });
    }
    await seedPromise;
  };

  const getSession = async (req: ExpressRequest): Promise<PosUser | null> => {
    await ensureSeeded();
    const sessionData = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
    if (!sessionData?.user) return null;
    const row = await findUserRow(sessionData.user.id);
    return {
      id: sessionData.user.id,
      name: row?.name ?? sessionData.user.name,
      email: row?.email ?? sessionData.user.email,
      role: normalizeRole(row?.role ?? (sessionData.user as {role?: string}).role),
      showroom: normalizeShowroom(row?.showroom ?? (sessionData.user as {showroom?: string}).showroom),
    };
  };

  const expressHandler = async (req: ExpressRequest, res: ExpressResponse) => {
    await ensureSeeded();
    // Public registration is disabled; the owner adds staff from POS.
    if (req.method === 'POST' && req.path.startsWith('/api/auth/sign-up')) {
      return res.status(403).json({
        error: 'forbidden',
        message: 'Pendaftaran akun kasir hanya dilakukan oleh owner.',
      });
    }
    return nodeHandler(req, res);
  };

  return {
    auth,
    ensureSeeded,
    expressHandler,
    getSession,
    countUsers,
    listStaff,
    createStaff,
    updateStaff,
    deleteStaff,
  };
}
