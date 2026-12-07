import {answerFromCatalog, pricesAreReal} from '../../shared/assistant';
import type {Product} from '../../shared/catalog';

export type ChatResult = {
  text: string;
  products: Product[];
  followUps: string[];
  source: 'ai' | 'fallback';
  // Why the template answered: the service is not set, timed out, failed, or gave a number we could not check.
  reason?: 'not_configured' | 'timeout' | 'unreachable' | 'error' | 'unverified';
  intent?: string;
};

export type AiClient = (body: {message: string; product_id?: string; lang: string}, signal: AbortSignal) => Promise<unknown>;

// Calls the FastAPI service (intent classifier + LLM) at AI_SERVICE_URL/chat.
// Expected answer (to confirm with the AE team's contract):
//   {answer: string, intent?: string, product_ids?: string[], follow_ups?: string[]}
export function httpAiClient(baseUrl: string): AiClient {
  return async (body, signal) => {
    const res = await fetch(`${baseUrl.replace(/\/$/, '')}/chat`, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify(body),
      signal,
    });
    if (!res.ok) throw Object.assign(new Error(`AI service answered ${res.status}`), {status: res.status});
    return res.json();
  };
}

type AiAnswer = {answer?: unknown; text?: unknown; intent?: unknown; product_ids?: unknown; follow_ups?: unknown};

export async function chat(opts: {
  message: string;
  product?: Product;
  products: Product[];
  lang: string;
  client?: AiClient;
  timeoutMs: number;
}): Promise<ChatResult> {
  const {message, product, products, client} = opts;
  const byId = new Map(products.map(p => [p.id, p]));

  const fallback = (reason: ChatResult['reason']): ChatResult => {
    const a = answerFromCatalog(message, products, product);
    return {text: a.text, products: a.productIds.flatMap(id => byId.get(id) ?? []), followUps: a.followUps, source: 'fallback', reason};
  };

  if (!client) return fallback('not_configured');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs);
  try {
    const raw = await client({message, ...(product ? {product_id: product.id} : {}), lang: opts.lang}, controller.signal) as AiAnswer;
    const text = typeof raw?.answer === 'string' ? raw.answer : typeof raw?.text === 'string' ? raw.text : '';
    if (!text.trim()) return fallback('error');
    // Number check: a price the catalog does not have means the model made it up.
    if (!pricesAreReal(text, products, message)) return fallback('unverified');
    const ids = Array.isArray(raw.product_ids) ? raw.product_ids.filter((x): x is string => typeof x === 'string') : [];
    const followUps = Array.isArray(raw.follow_ups) ? raw.follow_ups.filter((x): x is string => typeof x === 'string').slice(0, 4) : [];
    return {
      text,
      products: ids.flatMap(id => byId.get(id) ?? []).slice(0, 3),
      followUps,
      source: 'ai',
      ...(typeof raw.intent === 'string' ? {intent: raw.intent} : {}),
    };
  } catch (err) {
    if (controller.signal.aborted) return fallback('timeout');
    const status = (err as {status?: number}).status;
    return fallback(status ? 'error' : 'unreachable');
  } finally {
    clearTimeout(timer);
  }
}
