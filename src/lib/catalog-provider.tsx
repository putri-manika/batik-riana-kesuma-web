import {startTransition, useCallback, useEffect, useMemo, useState, type ReactNode} from 'react';
import {seedProducts, similarProducts, totalStock, type Product} from '@/data/products';
import {api} from '@/lib/api';
import {CatalogContext, type CatalogStatus, type CatalogValue} from './catalog-context';

export function CatalogProvider({children}: {children: ReactNode}) {
  const [products, setProducts] = useState<Product[]>(seedProducts);
  const [status, setStatus] = useState<CatalogStatus>('loading');

  const refresh = useCallback(async () => {
    try {
      const res = await api.get<{items: Product[]}>('/products');
      setProducts(res.data.items);
      setStatus('live');
    } catch {
      setStatus('offline');
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get<{items: Product[]}>('/products');
        if (!cancelled) startTransition(() => {
          setProducts(res.data.items);
          setStatus('live');
        });
      } catch {
        if (!cancelled) setStatus('offline');
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const value = useMemo<CatalogValue>(() => {
    const byId = new Map(products.map(p => [p.id.toUpperCase(), p]));
    return {
      products,
      status,
      findProduct: id => byId.get(id.toUpperCase()),
      // Sold out: at most three alternatives, as the plan asks. Otherwise four.
      similarTo: p => similarProducts(p, products, totalStock(p) === 0 ? 3 : 4),
      refresh,
    };
  }, [products, status, refresh]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}
