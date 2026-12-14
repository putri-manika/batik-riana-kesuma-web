import cors from 'cors';
import express, {type NextFunction, type Request, type Response} from 'express';
import {filterProducts, similarProducts, totalStock, type ProductQuery} from '../../shared/catalog';
import {chat, type AiClient} from './ai';
import {chatSchema, idSchema, orderIdSchema, orderSchema, productQuerySchema, validationDetails} from './schemas';
import {StockError, UnknownProductError, type Store} from './store/types';

export type AppOptions = {
  store: Store;
  ai?: AiClient;
  aiTimeoutMs?: number;
  corsOrigin?: string | string[];
  chatLimitPerMinute?: number;
};

const notFound = (res: Response, message: string) => res.status(404).json({error: 'not_found', message});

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

export function createApp({store, ai, aiTimeoutMs = 8_000, corsOrigin = '*', chatLimitPerMinute = 20}: AppOptions) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(cors({origin: corsOrigin}));
  app.use(express.json({limit: '20kb'}));

  const api = express.Router();

  api.get('/health', async (_req, res) => {
    const db = await store.ping();
    res.status(db ? 200 : 503).json({status: db ? 'ok' : 'degraded', store: store.kind, database: store.kind === 'postgres' ? (db ? 'up' : 'down') : 'not_used', ai: ai ? 'configured' : 'not_configured'});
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
    const order = await store.getOrder(id);
    if (!order) return notFound(res, 'Pesanan tidak ditemukan.');
    res.json(order);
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
