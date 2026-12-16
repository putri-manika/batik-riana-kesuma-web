import {answerFromCatalog, pricesAreReal, type Handoff} from '../../shared/assistant';
import type {Product} from '../../shared/catalog';

export type ChatResult = {
  text: string;
  products: Product[];
  followUps: string[];
  slots: Record<string, unknown>;
  source: 'ai' | 'fallback';
  // Why the template answered: the service is not set, timed out, failed, or gave a number we could not check.
  reason?: 'not_configured' | 'timeout' | 'unreachable' | 'error' | 'unverified';
  intent?: string;
  handoff?: Handoff;
};

export type AiRequest = {text: string; product_id?: string; slots: Record<string, unknown>; lang: string};
export type AiClient = (body: AiRequest, signal: AbortSignal) => Promise<unknown>;

// TODO-UPDATE-COMMENT: the client now follows the AE contract, POST /api/v1/chat with {text, product_id, slots, lang} answering {reply, intent, products, quick_replies, slots}
// ---
// Calls the FastAPI service (intent classifier + LLM) at AI_SERVICE_URL/chat.
// Expected answer (to confirm with the AE team's contract):
//   {answer: string, intent?: string, product_ids?: string[], follow_ups?: string[]}
export function httpAiClient(baseUrl: string, token?: string): AiClient {
  return async (body, signal) => {
    const res = await fetch(`${baseUrl.replace(/\/$/, '')}/api/v1/chat`, {
      method: 'POST',
      headers: {'content-type': 'application/json', ...(token ? {'x-service-token': token} : {})},
      body: JSON.stringify(body),
      signal,
    });
    if (!res.ok) throw Object.assign(new Error(`AI service answered ${res.status}`), {status: res.status});
    return res.json();
  };
}

export async function probeAi(baseUrl: string, timeoutMs = 2_000): Promise<boolean> {
  try {
    const res = await fetch(`${baseUrl.replace(/\/$/, '')}/health`, {signal: AbortSignal.timeout(timeoutMs)});
    return res.ok;
  } catch {
    return false;
  }
}

type AiAnswer = {reply?: unknown; intent?: unknown; products?: unknown; quick_replies?: unknown; slots?: unknown; fallback_reason?: unknown; handoff?: unknown};

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

const SERVICE_REASONS: Record<string, ChatResult['reason']> = {llm_not_configured: 'not_configured', llm_timeout: 'timeout', guardrail_rejected: 'unverified'};

const isWhatsApp = (url: string) => /^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(url);

function readHandoff(raw: unknown): Handoff | undefined {
  if (!raw) return undefined;
  const fields = isRecord(raw) ? Object.values(raw).filter((v): v is string => typeof v === 'string') : typeof raw === 'string' ? [raw] : [];
  const url = fields.find(isWhatsApp);
  const prefilled = url ? new URL(url).searchParams.get('text') : null;
  const text = (isRecord(raw) ? [raw.text, raw.message, raw.wa_text] : []).find((v): v is string => typeof v === 'string' && !!v.trim()) ?? prefilled ?? '';
  return {text: text.slice(0, 500), ...(url ? {url} : {})};
}

function serviceFallback(reason: unknown): ChatResult['reason'] {
  if (typeof reason !== 'string') return undefined;
  if (reason in SERVICE_REASONS) return SERVICE_REASONS[reason];
  return reason.startsWith('llm_') || reason === 'internal_error' ? 'error' : undefined;
}

export async function chat(opts: {
  message: string;
  slots: Record<string, unknown>;
  product?: Product;
  products: Product[];
  lang: string;
  client?: AiClient;
  timeoutMs: number;
}): Promise<ChatResult> {
  const {message, product, products, client} = opts;
  const byId = new Map(products.map(p => [p.id, p]));

  const fallback = (reason: ChatResult['reason']): ChatResult => {
    const a = answerFromCatalog(message, products, product, opts.slots);
    return {text: a.text, products: a.productIds.flatMap(id => byId.get(id) ?? []), followUps: a.followUps, slots: a.slots ?? {}, source: 'fallback', reason, ...(a.handoff ? {handoff: a.handoff} : {})};
  };

  if (!client) return fallback('not_configured');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs);
  try {
    const raw = await client({text: message, ...(product ? {product_id: product.id} : {}), slots: opts.slots, lang: opts.lang}, controller.signal) as AiAnswer;
    const text = typeof raw?.reply === 'string' ? raw.reply : '';
    if (!text.trim()) return fallback('error');
    // Number check: a price the catalog does not have means the model made it up.
    if (!pricesAreReal(text, products, message)) return fallback('unverified');
    const ids = Array.isArray(raw.products) ? raw.products.flatMap(p => isRecord(p) && typeof p.product_id === 'string' ? [p.product_id] : []) : [];
    const followUps = Array.isArray(raw.quick_replies) ? raw.quick_replies.filter((x): x is string => typeof x === 'string').slice(0, 4) : [];
    const reason = serviceFallback(raw.fallback_reason);
    const handoff = readHandoff(raw.handoff);
    return {
      text,
      products: ids.flatMap(id => byId.get(id) ?? []).slice(0, 3),
      followUps,
      slots: isRecord(raw.slots) ? raw.slots : {},
      source: reason ? 'fallback' : 'ai',
      ...(reason ? {reason} : {}),
      ...(typeof raw.intent === 'string' ? {intent: raw.intent} : {}),
      ...(handoff ? {handoff} : {}),
    };
  } catch (err) {
    if (controller.signal.aborted) return fallback('timeout');
    const status = (err as {status?: number}).status;
    return fallback(status ? 'error' : 'unreachable');
  } finally {
    clearTimeout(timer);
  }
}
