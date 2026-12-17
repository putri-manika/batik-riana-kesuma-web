import {normalizePhone} from '@shared/loyalty';
import {STORE_LOCATIONS} from '@shared/showrooms';
import type {Order} from './api';

const STORAGE_KEY = 'brk-orders';

export type SavedOrder = Order & {phone: string};

export function readSavedOrders(): SavedOrder[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(list) ? list as SavedOrder[] : [];
  } catch {
    return [];
  }
}

export function saveOrder(order: Order, phone: string) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([{...order, phone}, ...readSavedOrders().filter(o => o.id !== order.id)].slice(0, 20)));
  } catch {}
}

export const savedOrdersFor = (phone: string) => readSavedOrders().filter(o => normalizePhone(o.phone) === normalizePhone(phone));

export const pickupName = (order: Order) => STORE_LOCATIONS.find(l => l.id === order.pickupLocation)?.name;
