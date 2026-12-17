import cors from 'cors';
import express, {type NextFunction, type Request, type Response} from 'express';
import {filterProducts, similarProducts, totalStock, type ProductQuery} from '../../shared/catalog';
import {loyaltySummary, normalizePhone} from '../../shared/loyalty';
import {SHOWROOMS, type PosUser, type ShowroomName} from '../../shared/pos';
import {chat, probeAi, type AiClient} from './ai';
import {createAuthController} from './auth';
import {
  bootstrapOwnerSchema,
  chatSchema,
  createStaffSchema,
  idSchema,
  orderIdSchema,
  orderSchema,
  phoneQuerySchema,
  posCompleteSchema,
  posSaleIdSchema,
  posSaleSchema,
  posSalesQuerySchema,
  posSummaryQuerySchema,
  posVoidSchema,
  productQuerySchema,
  stockAdjustSchema,
  updateStaffSchema,
  validationDetails,
} from './schemas';
import {ConflictError, InsufficientTenderError, StockError, UnknownProductError, type Store} from './store/types';

export type AppOptions = {
  store: Store;
  ai?: AiClient;
  aiProbe?: () => Promise<boolean>;
  aiTimeoutMs?: number;
  corsOrigin?: string | string[];
  chatLimitPerMinute?: number;
  authBaseUrl?: string;
  authSecret?: string;
};

const notFound = (res: Response, message: string) => res.status(404).json({error: 'not_found', message});
const posUser = (res: Response): PosUser => res.locals.posUser as PosUser;

// Small per-address limit so a loop cannot burn the LLM quota.
function rateLimit(perMinute: number) {
  const hits = new Map<string, {count: number; reset: number}>();
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip ?? 'unknown';
    const now = Date.now();
    const entry = hits.get(key);
    if (!entry || entry.reset < now) {
      hits.set(key, {count: 1, reset: now + 60_000});
      return next();
    }
    if (++entry.count > perMinute) {
      res.setHeader('Retry-After', Math.ceil((entry.reset - now) / 1000));
      return res.status(429).json({error: 'rate_limited', message: 'Terlalu banyak pertanyaan. Coba lagi sebentar.'});
    }
    next();
  };
}

export function createApp({
  store,
  ai,
  aiProbe = process.env.AI_SERVICE_URL ? () => probeAi(process.env.AI_SERVICE_URL!) : undefined,
  aiTimeoutMs = 8_000,
  corsOrigin = '*',
  chatLimitPerMinute = 20,
  authBaseUrl,
  authSecret,
}: AppOptions) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(cors({origin: corsOrigin === '*' ? true : corsOrigin, credentials: true}));

  const auth = createAuthController({store, corsOrigin, baseURL: authBaseUrl, secret: authSecret});
  // Better Auth handler MUST be mounted before express.json() in Express 5.
  app.all('/api/auth/*splat', auth.expressHandler);

  app.use(express.json({limit: '20kb'}));

  const api = express.Router();

  api.get('/health', async (_req, res) => {
    const [db, aiUp] = await Promise.all([store.ping(), aiProbe?.()]);
    res.status(db ? 200 : 503).json({
      status: db ? 'ok' : 'degraded',
      store: store.kind,
      database: store.kind === 'postgres' ? (db ? 'up' : 'down') : 'not_used',
      ai: ai ? 'configured' : 'not_configured',
      aiService: aiUp === undefined ? 'not_configured' : aiUp ? 'up' : 'down',
    });
  });

  api.get('/products', async (req, res) => {
    const {value, error} = productQuerySchema.validate(req.query, {abortEarly: false});
    if (error) return res.status(400).json({error: 'validation', message: 'Filter tidak valid.', details: validationDetails(error)});
    const all = await store.listProducts();
    const items = filterProducts(all, value as ProductQuery);
    res.json({total: items.length, items});
  });

  api.get('/products/:id', async (req, res) => {
    const {value: id, error} = idSchema.validate(req.params.id);
    if (error) return res.status(400).json({error: 'validation', message: 'ID produk tidak valid.', details: validationDetails(error)});
    const product = await store.getProduct(id);
    if (!product) return notFound(res, 'Produk tidak ditemukan.');
    res.json(product);
  });

  // Up to three in-stock alternatives; the store shows them when a piece is sold out.
  api.get('/products/:id/similar', async (req, res) => {
    const {value: id, error} = idSchema.validate(req.params.id);
    if (error) return res.status(400).json({error: 'validation', message: 'ID produk tidak valid.', details: validationDetails(error)});
    const all = await store.listProducts();
    const product = all.find(p => p.id === id);
    if (!product) return notFound(res, 'Produk tidak ditemukan.');
    const limit = totalStock(product) === 0 ? 3 : 4;
    res.json({items: similarProducts(product, all, limit)});
  });

  api.post('/orders', async (req, res) => {
    const {value, error} = orderSchema.validate(req.body, {abortEarly: false, stripUnknown: true});
    if (error) return res.status(400).json({error: 'validation', message: 'Data pesanan belum lengkap.', details: validationDetails(error)});
    try {
      const order = await store.createOrder(value);
      res.status(201).location(`/api/v1/orders/${order.id}`).json(order);
    } catch (err) {
      if (err instanceof UnknownProductError) {
        return res.status(422).json({error: 'unknown_product', message: 'Ada produk di keranjang yang sudah tidak dijual.', productIds: err.productIds});
      }
      if (err instanceof StockError) {
        return res.status(409).json({error: 'out_of_stock', message: 'Stok berubah. Kurangi jumlah atau pilih ukuran lain.', problems: err.problems});
      }
      throw err;
    }
  });

  api.get('/orders/:id', async (req, res) => {
    const {value: id, error} = orderIdSchema.validate(req.params.id);
    if (error) return res.status(400).json({error: 'validation', message: 'Nomor pesanan tidak valid.', details: validationDetails(error)});
    const {value: query, error: phoneError} = phoneQuerySchema.validate(req.query, {abortEarly: false});
    if (phoneError) return res.status(400).json({error: 'validation', message: 'Nomor WhatsApp wajib diisi.', details: validationDetails(phoneError)});
    const order = await store.getOrder(id);
    if (!order || normalizePhone(order.customer.phone) !== normalizePhone(query.phone)) return notFound(res, 'Pesanan tidak ditemukan.');
    res.json(order);
  });

  api.get('/loyalty', async (req, res) => {
    const {value, error} = phoneQuerySchema.validate(req.query, {abortEarly: false});
    if (error) return res.status(400).json({error: 'validation', message: 'Nomor WhatsApp tidak valid.', details: validationDetails(error)});
    res.json(loyaltySummary(value.phone, await store.listOrderTotalsByPhone(value.phone)));
  });

  api.post('/chat', rateLimit(chatLimitPerMinute), async (req, res) => {
    const {value, error} = chatSchema.validate(req.body, {abortEarly: false, stripUnknown: true});
    if (error) return res.status(400).json({error: 'validation', message: 'Pertanyaan tidak valid.', details: validationDetails(error)});
    const products = await store.listProducts();
    const product = value.productId ? products.find(p => p.id === value.productId) : undefined;
    const result = await chat({message: value.message, slots: value.slots, product, products, lang: value.lang, client: ai, timeoutMs: aiTimeoutMs});
    await store.saveChat({
      message: value.message, productId: product?.id ?? null, lang: value.lang, reply: result.text,
      productIds: result.products.map(p => p.id), source: result.source, reason: result.reason ?? null, intent: result.intent ?? null,
    }).catch(err => console.error('Could not save the chat', err));
    res.json(result);
  });

  // POS & Better Auth session-protected endpoints
  const pos = express.Router();
  const demoAvailable = (store.kind === 'memory' && process.env.NODE_ENV !== 'production') || process.env.POS_DEMO_MODE === '1';

  pos.get('/config', async (_req, res) => {
    await auth.ensureSeeded();
    const totalUsers = await auth.countUsers();
    res.json({
      needsSetup: totalUsers === 0,
      demoAvailable,
      showrooms: SHOWROOMS,
    });
  });

  pos.post('/bootstrap', async (req, res) => {
    await auth.ensureSeeded();
    if ((await auth.countUsers()) > 0) {
      return res.status(409).json({error: 'already_initialized', message: 'Akun owner sudah terdaftar.'});
    }
    const {value, error} = bootstrapOwnerSchema.validate(req.body, {abortEarly: false, stripUnknown: true});
    if (error) return res.status(400).json({error: 'validation', message: 'Data owner belum lengkap.', details: validationDetails(error)});
    try {
      const user = await auth.createStaff({
        name: value.name,
        email: value.email,
        password: value.password,
        role: 'owner',
        showroom: value.showroom,
      });
      res.status(201).json({user});
    } catch (err) {
      if (err instanceof ConflictError) {
        return res.status(409).json({error: 'conflict', message: err.message});
      }
      throw err;
    }
  });

  const requirePosAuth = async (req: Request, res: Response, next: NextFunction) => {
    const user = await auth.getSession(req);
    if (!user) {
      return res.status(401).json({error: 'unauthorized', message: 'Silakan masuk terlebih dahulu.'});
    }
    res.locals.posUser = user;
    next();
  };

  const requireOwner = (_req: Request, res: Response, next: NextFunction) => {
    if (posUser(res).role !== 'owner') {
      return res.status(403).json({error: 'forbidden', message: 'Akses ini khusus untuk owner.'});
    }
    next();
  };

  pos.use(requirePosAuth);

  pos.get('/me', (_req, res) => {
    res.json({user: posUser(res)});
  });

  pos.post('/sales', async (req, res) => {
    const {value, error} = posSaleSchema.validate(req.body, {abortEarly: false, stripUnknown: true});
    if (error) return res.status(400).json({error: 'validation', message: 'Data transaksi belum lengkap.', details: validationDetails(error)});
    const user = posUser(res);
    const showroom = user.role === 'owner' ? value.showroom : (user.showroom as ShowroomName);
    try {
      const sale = await store.createPosSale({...value, showroom}, {id: user.id, name: user.name});
      res.status(201).location(`/api/v1/pos/sales/${sale.id}`).json(sale);
    } catch (err) {
      if (err instanceof UnknownProductError) {
        return res.status(422).json({error: 'unknown_product', message: 'Ada produk di keranjang yang tidak ditemukan.', productIds: err.productIds});
      }
      if (err instanceof StockError) {
        return res.status(409).json({error: 'out_of_stock', message: 'Stok berubah. Kurangi jumlah atau pilih ukuran lain.', problems: err.problems});
      }
      if (err instanceof InsufficientTenderError) {
        return res.status(400).json({
          error: 'insufficient_tender',
          message: err.message,
          details: [{field: 'amountTendered', message: err.message}],
        });
      }
      throw err;
    }
  });

  pos.get('/sales', async (req, res) => {
    const {value, error} = posSalesQuerySchema.validate(req.query, {abortEarly: false});
    if (error) return res.status(400).json({error: 'validation', message: 'Filter transaksi tidak valid.', details: validationDetails(error)});
    const items = await store.listPosSales(value);
    res.json({total: items.length, items});
  });

  pos.get('/sales/:id', async (req, res) => {
    const {value: id, error} = posSaleIdSchema.validate(req.params.id);
    if (error) return res.status(400).json({error: 'validation', message: 'Nomor transaksi tidak valid.', details: validationDetails(error)});
    const sale = await store.getPosSale(id);
    if (!sale) return notFound(res, 'Transaksi tidak ditemukan.');
    res.json(sale);
  });

  pos.post('/sales/:id/void', async (req, res) => {
    const {value: id, error: idErr} = posSaleIdSchema.validate(req.params.id);
    if (idErr) return res.status(400).json({error: 'validation', message: 'Nomor transaksi tidak valid.', details: validationDetails(idErr)});
    const {value, error} = posVoidSchema.validate(req.body, {abortEarly: false, stripUnknown: true});
    if (error) return res.status(400).json({error: 'validation', message: 'Alasan pembatalan wajib diisi.', details: validationDetails(error)});
    const user = posUser(res);
    try {
      const sale = await store.voidPosSale(id, value.reason, {id: user.id, name: user.name});
      if (!sale) return notFound(res, 'Transaksi tidak ditemukan.');
      res.json(sale);
    } catch (err) {
      if (err instanceof ConflictError) return res.status(409).json({error: 'conflict', message: err.message});
      throw err;
    }
  });

  pos.post('/sales/:id/complete', async (req, res) => {
    const {value: id, error: idErr} = posSaleIdSchema.validate(req.params.id);
    if (idErr) return res.status(400).json({error: 'validation', message: 'Nomor transaksi tidak valid.', details: validationDetails(idErr)});
    const {value, error} = posCompleteSchema.validate(req.body ?? {}, {abortEarly: false, stripUnknown: true});
    if (error) return res.status(400).json({error: 'validation', message: 'Data konfirmasi tidak valid.', details: validationDetails(error)});
    const user = posUser(res);
    try {
      const sale = await store.completeOnlineOrder(id, value.paymentRef, {id: user.id, name: user.name});
      if (!sale) return notFound(res, 'Transaksi tidak ditemukan.');
      res.json(sale);
    } catch (err) {
      if (err instanceof ConflictError) return res.status(409).json({error: 'conflict', message: err.message});
      throw err;
    }
  });

  pos.patch('/products/:id/stock', async (req, res) => {
    const {value: id, error: idErr} = idSchema.validate(req.params.id);
    if (idErr) return res.status(400).json({error: 'validation', message: 'ID produk tidak valid.', details: validationDetails(idErr)});
    const {value, error} = stockAdjustSchema.validate(req.body, {abortEarly: false, stripUnknown: true});
    if (error) return res.status(400).json({error: 'validation', message: 'Data perubahan stok belum lengkap.', details: validationDetails(error)});
    const user = posUser(res);
    const updated = await store.adjustProductStock(id, value.size, value.quantity, value.reason, {id: user.id, name: user.name});
    if (!updated) return notFound(res, 'Produk tidak ditemukan.');
    res.json(updated);
  });

  pos.get('/stock-adjustments', async (_req, res) => {
    const items = await store.listStockAdjustments(100);
    res.json({items});
  });

  pos.get('/summary', async (req, res) => {
    const {value, error} = posSummaryQuerySchema.validate(req.query, {abortEarly: false});
    if (error) return res.status(400).json({error: 'validation', message: 'Filter ringkasan tidak valid.', details: validationDetails(error)});
    const user = posUser(res);
    const showroom = user.role === 'owner' ? value.showroom : user.showroom;
    const summary = await store.getPosSummary({range: value.range, showroom});
    res.json(summary);
  });

  pos.get('/staff', requireOwner, async (_req, res) => {
    const items = await auth.listStaff();
    res.json({items});
  });

  pos.post('/staff', requireOwner, async (req, res) => {
    const {value, error} = createStaffSchema.validate(req.body, {abortEarly: false, stripUnknown: true});
    if (error) return res.status(400).json({error: 'validation', message: 'Data staf belum lengkap.', details: validationDetails(error)});
    try {
      const user = await auth.createStaff(value);
      res.status(201).json({user});
    } catch (err) {
      if (err instanceof ConflictError) {
        return res.status(409).json({
          error: 'conflict',
          message: err.message,
          details: [{field: 'email', message: err.message}],
        });
      }
      throw err;
    }
  });

  pos.patch('/staff/:id', requireOwner, async (req, res) => {
    const {value: id, error: idErr} = idSchema.validate(req.params.id);
    if (idErr) return res.status(400).json({error: 'validation', message: 'ID staf tidak valid.', details: validationDetails(idErr)});
    const {value, error} = updateStaffSchema.validate(req.body, {abortEarly: false, stripUnknown: true});
    if (error) return res.status(400).json({error: 'validation', message: 'Perubahan staf tidak valid.', details: validationDetails(error)});
    try {
      const user = await auth.updateStaff(id, value);
      if (!user) return notFound(res, 'Staf tidak ditemukan.');
      res.json({user});
    } catch (err) {
      if (err instanceof ConflictError) return res.status(409).json({error: 'conflict', message: err.message});
      throw err;
    }
  });

  pos.delete('/staff/:id', requireOwner, async (req, res) => {
    const {value: id, error: idErr} = idSchema.validate(req.params.id);
    if (idErr) return res.status(400).json({error: 'validation', message: 'ID staf tidak valid.', details: validationDetails(idErr)});
    try {
      const deleted = await auth.deleteStaff(id, posUser(res).id);
      if (!deleted) return notFound(res, 'Staf tidak ditemukan.');
      res.json({deleted: true});
    } catch (err) {
      if (err instanceof ConflictError) return res.status(409).json({error: 'conflict', message: err.message});
      throw err;
    }
  });

  pos.post('/demo/reset', requireOwner, async (_req, res) => {
    if (!demoAvailable || !store.resetDemo) {
      return notFound(res, 'Mode demo tidak aktif.');
    }
    await store.resetDemo();
    res.json({reset: true});
  });

  api.use('/pos', pos);

  app.use('/api/v1', api);
  app.use((_req, res) => notFound(res, 'Alamat API tidak ada.'));

  // Bad JSON bodies answer 400; anything else is logged and answers 500 without details.
  app.use((err: Error & {type?: string; status?: number}, _req: Request, res: Response, _next: NextFunction) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({error: 'bad_json', message: 'Body harus JSON yang valid.'});
    if (err.type === 'entity.too.large') return res.status(413).json({error: 'too_large', message: 'Body terlalu besar.'});
    console.error(err);
    res.status(500).json({error: 'server_error', message: 'Server sedang bermasalah. Coba lagi sebentar.'});
  });

  return app;
}
