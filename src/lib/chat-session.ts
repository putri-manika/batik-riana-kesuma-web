import {useSyncExternalStore} from 'react';
import type {ErrorKind} from '@/components/glaze/ai/conversation';
import {ApiError, askAssistant, type ChatReply} from '@/lib/api';
import type {Locale} from '@/lib/i18n/locale';
import type {Product} from '@shared/catalog';

export const CHAT_MAX = 500;
const SLOW_MS = 4_000;
const KEEP = 40;

export type ChatMessage =
  | {id: string; role: 'user'; text: string}
  | {id: string; role: 'assistant'; reply: ChatReply}
  | {id: string; role: 'error'; kind: ErrorKind; message?: string};

export type ChatState = {messages: ChatMessage[]; slots: Record<string, unknown>; pending: boolean; slow: boolean; startedAt: number | null};

export type ChatSnapshot = {messages: ChatMessage[]; slots: Record<string, unknown>};

export type AskContext = {productId?: string; products: Product[]; lang: Locale};

type Session = {state: ChatState; run: number; controller?: AbortController; timer?: ReturnType<typeof setTimeout>; listeners: Set<() => void>};

const sessions = new Map<string, Session>();
const storageKey = (key: string) => `brk-chat:${key}`;
let seq = 0;
const newId = (prefix: string) => `${prefix}${Date.now().toString(36)}${(seq++).toString(36)}`;

function session(key: string) {
  let s = sessions.get(key);
  if (s) return s;
  let saved: Partial<ChatState> = {};
  try { saved = JSON.parse(sessionStorage.getItem(storageKey(key)) ?? '{}') as Partial<ChatState>; } catch {}
  s = {state: {messages: Array.isArray(saved.messages) ? saved.messages : [], slots: saved.slots ?? {}, pending: false, slow: false, startedAt: null}, run: 0, listeners: new Set()};
  sessions.set(key, s);
  return s;
}

function set(key: string, patch: Partial<ChatState>) {
  const s = session(key);
  s.state = {...s.state, ...patch};
  try { sessionStorage.setItem(storageKey(key), JSON.stringify({messages: s.state.messages.slice(-KEEP), slots: s.state.slots})); } catch {}
  s.listeners.forEach(l => l());
}

export function unanswered(messages: ChatMessage[]) {
  const last = messages.findLastIndex(m => m.role === 'assistant');
  return messages.slice(last + 1).flatMap(m => (m.role === 'user' ? [m.text] : []));
}

function questionFrom(texts: string[]) {
  const parts: string[] = [];
  for (const text of [...texts].reverse()) {
    if (parts.length && [text, ...parts].join('\n').length > CHAT_MAX) break;
    parts.unshift(text);
  }
  return parts.join('\n').slice(0, CHAT_MAX);
}

const errorKind = (err: unknown): ErrorKind => (err instanceof ApiError && err.status === 429 ? 'rate-limit' : err instanceof ApiError && err.status === 0 ? 'network' : 'server');

async function ask(key: string, ctx: AskContext) {
  const s = session(key);
  if (!unanswered(s.state.messages).length) return;
  s.controller?.abort();
  clearTimeout(s.timer);
  const run = ++s.run;
  const controller = new AbortController();
  s.controller = controller;
  set(key, {messages: s.state.messages.filter(m => m.role !== 'error'), pending: true, slow: false, startedAt: Date.now()});
  const question = questionFrom(unanswered(s.state.messages));
  s.timer = setTimeout(() => { if (s.run === run) set(key, {slow: true}); }, SLOW_MS);
  const finish = (patch: Partial<ChatState>) => {
    if (s.run !== run) return;
    clearTimeout(s.timer);
    s.controller = undefined;
    set(key, {...patch, pending: false, slow: false, startedAt: null});
  };
  try {
    const reply = await askAssistant(question, {...ctx, slots: s.state.slots, signal: controller.signal});
    finish({messages: [...s.state.messages, {id: newId('a'), role: 'assistant', reply}], slots: reply.slots ?? {}});
  } catch (err) {
    finish({messages: [...s.state.messages, {id: newId('e'), role: 'error', kind: errorKind(err), message: err instanceof ApiError ? err.message : undefined}]});
  }
}

export function sendMessage(key: string, raw: string, ctx: AskContext) {
  const text = raw.trim();
  if (!text) return;
  const {messages, pending} = session(key).state;
  const last = messages.at(-1);
  if (pending && last?.role === 'user' && last.text === text) return;
  set(key, {messages: [...messages, {id: newId('u'), role: 'user', text}]});
  void ask(key, ctx);
}

export function retry(key: string, ctx: AskContext) {
  void ask(key, ctx);
}

export function askAgain(key: string, ctx: AskContext) {
  const {messages} = session(key).state;
  if (messages.at(-1)?.role !== 'assistant') return;
  set(key, {messages: messages.slice(0, -1)});
  void ask(key, ctx);
}

export function stopRequest(key: string) {
  const s = session(key);
  if (!s.state.pending) return;
  s.run += 1;
  s.controller?.abort();
  s.controller = undefined;
  clearTimeout(s.timer);
  s.timer = undefined;
  set(key, {pending: false, slow: false, startedAt: null});
}

export function clearChat(key: string): ChatSnapshot {
  const s = session(key);
  const snapshot: ChatSnapshot = {messages: s.state.messages, slots: s.state.slots};
  s.run += 1;
  s.controller?.abort();
  s.controller = undefined;
  clearTimeout(s.timer);
  s.timer = undefined;
  set(key, {messages: [], slots: {}, pending: false, slow: false, startedAt: null});
  try { sessionStorage.removeItem(storageKey(key)); } catch {}
  return snapshot;
}

export function restoreChat(key: string, snapshot: ChatSnapshot) {
  const s = session(key);
  s.run += 1;
  s.controller?.abort();
  s.controller = undefined;
  clearTimeout(s.timer);
  s.timer = undefined;
  set(key, {messages: snapshot.messages, slots: snapshot.slots, pending: false, slow: false, startedAt: null});
}

export function useChatSession(key: string) {
  const read = () => session(key).state;
  return useSyncExternalStore(
    listener => { const s = session(key); s.listeners.add(listener); return () => { s.listeners.delete(listener); }; },
    read,
    read,
  );
}
