import {createContext, useContext} from 'react';
import type {Product, Size} from '@/data/products';

export type CartLine = {productId: string; size: Size; quantity: number};
export type CartRow = CartLine & {product: Product; lineTotal: number};

export type CartContextValue = {
  lines: CartLine[];
  rows: CartRow[];
  count: number;
  subtotal: number;
  add: (productId: string, size: Size, quantity?: number) => {added: number; max: number};
  setQuantity: (productId: string, size: Size, quantity: number) => void;
  remove: (productId: string, size: Size) => void;
  clear: () => void;
};

export const CartContext = createContext<CartContextValue | null>(null);

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
