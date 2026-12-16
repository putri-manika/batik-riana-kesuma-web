import type {HeldOrder} from '@shared/pos';

const STORAGE_KEY = 'brk-pos-held-v1';

function readAll(): HeldOrder[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as HeldOrder[]) : [];
  } catch {
    return [];
  }
}

function writeAll(list: HeldOrder[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota issues.
  }
}

export function readHeldOrders(showroom?: string): HeldOrder[] {
  const all = readAll();
  return showroom ? all.filter(o => o.showroom === showroom) : all;
}

export function saveHeldOrder(order: HeldOrder): HeldOrder[] {
  const next = [order, ...readAll().filter(o => o.id !== order.id)].slice(0, 20);
  writeAll(next);
  return next.filter(o => o.showroom === order.showroom);
}

export function removeHeldOrder(id: string, showroom?: string): HeldOrder[] {
  const next = readAll().filter(o => o.id !== id);
  writeAll(next);
  return showroom ? next.filter(o => o.showroom === showroom) : next;
}
