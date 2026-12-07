import {createContext, useContext} from 'react';
import type {Product} from '@/data/products';

// 'live': products and stock come from the API. 'offline': the API could not be
// reached, so the store shows the bundled sample catalog and says so.
export type CatalogStatus = 'loading' | 'live' | 'offline';

export type CatalogValue = {
  products: Product[];
  status: CatalogStatus;
  findProduct: (id: string) => Product | undefined;
  similarTo: (p: Product) => Product[];
  refresh: () => Promise<void>;
};

export const CatalogContext = createContext<CatalogValue | null>(null);

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used inside CatalogProvider');
  return ctx;
}
