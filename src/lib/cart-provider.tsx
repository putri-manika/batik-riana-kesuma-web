import {useEffect, useMemo, useState, type ReactNode} from 'react';
import {priceFor, type Size} from '@/data/products';
import {useCatalog} from '@/lib/catalog';
import {useHydrated} from '@/lib/use-hydrated';
import {CartContext, type CartContextValue, type CartLine} from './cart-context';

const STORAGE_KEY = 'brk-cart';

const noLines: CartLine[] = [];

function readStored(): CartLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CartLine[]) : [];
  } catch {
    return [];
  }
}

export function CartProvider({children}: {children: ReactNode}) {
  const [stored, setLines] = useState<CartLine[]>(readStored);
  const lines = useHydrated() && stored.length ? stored : noLines;
  const {findProduct} = useCatalog();

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  }, [stored]);

  const value = useMemo<CartContextValue>(() => {
    const rows = lines.flatMap(line => {
      const product = findProduct(line.productId);
      return product ? [{...line, product, lineTotal: priceFor(product, line.size) * line.quantity}] : [];
    });
    const stockFor = (productId: string, size: Size) => findProduct(productId)?.stock[size] ?? 0;
    return {
      lines,
      rows,
      count: rows.reduce((n, r) => n + r.quantity, 0),
      subtotal: rows.reduce((n, r) => n + r.lineTotal, 0),
      add: (productId, size, quantity = 1) => {
        const max = stockFor(productId, size);
        const current = lines.find(l => l.productId === productId && l.size === size)?.quantity ?? 0;
        const added = Math.max(0, Math.min(max - current, quantity));
        if (added > 0) {
          setLines(prev => {
            const found = prev.find(l => l.productId === productId && l.size === size);
            const prevQty = found?.quantity ?? 0;
            const nextQty = Math.min(max, prevQty + quantity);
            if (found) return prev.map(l => (l === found ? {...l, quantity: nextQty} : l));
            return [...prev, {productId, size, quantity: nextQty}];
          });
        }
        return {added, max};
      },
      setQuantity: (productId, size, quantity) => setLines(prev => prev.map(l => (
        l.productId === productId && l.size === size ? {...l, quantity: Math.max(1, Math.min(stockFor(productId, size), quantity))} : l
      ))),
      remove: (productId, size) => setLines(prev => prev.filter(l => !(l.productId === productId && l.size === size))),
      clear: () => setLines([]),
    };
  }, [lines, findProduct]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
