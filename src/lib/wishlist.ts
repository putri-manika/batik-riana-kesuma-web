import {useSyncExternalStore} from 'react';

const STORAGE_KEY = 'brk-favorites';
const listeners = new Set<() => void>();
const none: string[] = [];
let snapshot: {raw: string; ids: string[]} = {raw: '[]', ids: []};

function parse(raw: string): string[] {
  try {
    const ids: unknown = JSON.parse(raw);
    return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function readWishlist(): string[] {
  let raw = '[]';
  try {
    raw = localStorage.getItem(STORAGE_KEY) ?? '[]';
  } catch {}
  if (raw !== snapshot.raw) snapshot = {raw, ids: parse(raw)};
  return snapshot.ids;
}

export function toggleWishlist(id: string): boolean {
  const ids = readWishlist();
  const saved = !ids.includes(id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved ? [id, ...ids] : ids.filter(x => x !== id)));
  } catch {}
  listeners.forEach(fn => fn());
  return saved;
}

export function restoreWishlist(id: string, index = 0) {
  const ids = readWishlist().filter(x => x !== id);
  const at = Math.max(0, Math.min(index, ids.length));
  ids.splice(at, 0, id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {}
  listeners.forEach(fn => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  window.addEventListener('storage', fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', fn);
  };
}

export const useWishlist = () => useSyncExternalStore(subscribe, readWishlist, () => none);
