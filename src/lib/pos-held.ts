import {SHOWROOMS, type HeldOrder} from '@shared/pos';

const STORAGE_KEY = 'brk-pos-held-v1';
const DEMO_SEEDED_KEY = 'brk-pos-held-seeded-v1';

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

function demoSeedOrder(): HeldOrder {
  return {
    id: 'HOLD-DEMO-01',
    createdAt: new Date(Date.now() - 25 * 60_000).toISOString(),
    label: 'Ibu Kartika - Ruang pas',
    showroom: SHOWROOMS[0],
    items: [
      {productId: 'BRK-016', size: 'All size', quantity: 1},
      {productId: 'BRK-023', size: 'All size', quantity: 1},
    ],
    discountType: 'none',
    discountValue: 0,
    discountReason: '',
    customerName: 'Ibu Kartika',
    customerPhone: '081277665544',
    note: 'Tunggu konfirmasi panjang lengan',
  };
}

export function readHeldOrders(showroom?: string): HeldOrder[] {
  const all = readAll();
  return showroom ? all.filter(o => o.showroom === showroom) : all;
}

export function ensureDemoHeldOrders(showroom: string, enabled: boolean): HeldOrder[] {
  if (!enabled) return readHeldOrders(showroom);
  try {
    if (localStorage.getItem(DEMO_SEEDED_KEY) !== '1') {
      const existing = readAll();
      if (existing.length === 0) {
        writeAll([demoSeedOrder()]);
      }
      localStorage.setItem(DEMO_SEEDED_KEY, '1');
    }
  } catch {
    // Ignore storage quota issues.
  }
  return readHeldOrders(showroom);
}

export function resetDemoHeldOrders(showroom: string): HeldOrder[] {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(DEMO_SEEDED_KEY);
  } catch {
    // Ignore storage errors.
  }
  return ensureDemoHeldOrders(showroom, true);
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
