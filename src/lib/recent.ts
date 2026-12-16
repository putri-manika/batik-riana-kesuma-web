const STORAGE_KEY = 'brk-recent';

export function readRecent(): string[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function pushRecent(id: string) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([id, ...readRecent().filter(x => x !== id)].slice(0, 8)));
  } catch {}
}

export function clearRecent() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
}
