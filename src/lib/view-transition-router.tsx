import {useLayoutEffect, useRef, useState, type ReactNode} from 'react';
import {flushSync} from 'react-dom';
import {Router, UNSAFE_createBrowserHistory, type Location, type NavigationType} from 'react-router';

const scrollPositions = new Map<string, number>();

function isInViewport(el: Element) {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
}

function findVisibleProductPhoto(productId: string): HTMLElement | null {
  const candidates = document.querySelectorAll<HTMLElement>(`[data-product-photo="${CSS.escape(productId)}"]`);
  for (const el of candidates) {
    if (isInViewport(el)) return el;
  }
  return null;
}

function clearInlineProductPhotoNames() {
  document.querySelectorAll<HTMLElement>('[data-product-photo]').forEach(el => {
    if (el.style.viewTransitionName === 'product-photo') el.style.viewTransitionName = '';
  });
}

function productIdFromPath(pathname: string): string | null {
  const match = /^\/produk\/([^/]+)\/?$/.exec(pathname);
  return match ? decodeURIComponent(match[1]) : null;
}

export function ViewTransitionRouter({children}: {children: ReactNode}) {
  const [history] = useState(() => UNSAFE_createBrowserHistory({v5Compat: true}));
  const [state, setState] = useState<{action: NavigationType; location: Location}>(() => ({
    action: history.action,
    location: history.location,
  }));
  const currentRef = useRef(history.location);

  useLayoutEffect(() => {
    let activeTransition: ViewTransition | null = null;

    return history.listen(next => {
      const prev = currentRef.current;
      const prevPath = prev.pathname;
      const nextPath = next.location.pathname;
      currentRef.current = next.location;

      if (prevPath === nextPath) {
        setState(next);
        const sameUrlClick = next.action === 'REPLACE' && prev.search === next.location.search;
        if (next.action === 'PUSH' || sameUrlClick) window.scrollTo(0, 0);
        return;
      }

      scrollPositions.set(prevPath, window.scrollY);
      const leavingProductId = productIdFromPath(prevPath);
      const enteringProductId = productIdFromPath(nextPath);
      const restoreScroll = next.action === 'POP' ? (scrollPositions.get(nextPath) ?? 0) : 0;

      // On forward navigation from a card/list to a product via browser forward or plain Link,
      // try tagging a visible matching card photo before the old snapshot is taken.
      if (enteringProductId && !document.querySelector('[data-product-photo][style*="product-photo"]')) {
        const source = findVisibleProductPhoto(enteringProductId);
        if (source) source.style.viewTransitionName = 'product-photo';
      }

      const applyRoute = () => {
        flushSync(() => { setState(next); });
        window.scrollTo(0, restoreScroll);
        clearInlineProductPhotoNames();
        if (leavingProductId && !enteringProductId) {
          const target = findVisibleProductPhoto(leavingProductId);
          if (target) target.style.viewTransitionName = 'product-photo';
        }
      };

      const canTransition =
        typeof document !== 'undefined' &&
        typeof document.startViewTransition === 'function' &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (!canTransition) {
        applyRoute();
        return;
      }

      activeTransition?.skipTransition();
      const vt = document.startViewTransition(applyRoute);
      activeTransition = vt;
      vt.finished.finally(() => {
        if (activeTransition === vt) activeTransition = null;
        clearInlineProductPhotoNames();
      }).catch(() => {});
    });
  }, [history]);

  return <Router location={state.location} navigationType={state.action} navigator={history}>
    {children}
  </Router>;
}
