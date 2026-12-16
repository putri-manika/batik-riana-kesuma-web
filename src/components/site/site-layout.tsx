import {Suspense, useEffect, useState} from 'react';
import {Outlet, useLocation} from 'react-router';
import {Skeleton, SkeletonText} from '@/components/glaze/ui/skeleton';
import {Toaster} from '@/components/glaze/ui/toast';
import {ChatLauncher} from '@/components/chat/chat-launcher';
import {ErrorBoundary} from './error-boundary';
import {SiteFooter} from './site-footer';
import {SiteHeader} from './site-header';
import {useLocale} from '@/lib/i18n/locale-context';

function RouteFallback() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setShown(true), 150);
    return () => window.clearTimeout(id);
  }, []);

  if (!shown) return <div className="mx-auto max-w-288 px-4 py-32"/>;
  return <div aria-busy className="mx-auto flex max-w-288 flex-col gap-6 px-4 pt-6 pb-16">
    <Skeleton className="h-4 w-32"/>
    <Skeleton className="h-9 w-64 max-w-full"/>
    <div className="grid grid-cols-2 gap-4 pt-2 md:grid-cols-4">
      {[0, 1, 2, 3].map(i => <div key={i} className="flex flex-col gap-3">
        <Skeleton className="aspect-4/5 w-full rounded-panel"/>
        <SkeletonText lines={2}/>
      </div>)}
    </div>
  </div>;
}

export function SiteLayout() {
  const {t} = useLocale();
  const {pathname} = useLocation();
  return <div className="flex min-h-dvh flex-col bg-page text-text-1">
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-(--z-overlay) focus:rounded-pill focus:border focus:border-line focus:bg-paper focus:px-3 focus:py-2 focus:type-label focus:text-text-1"
    >
      {t('layout.skip')}
    </a>
    <SiteHeader/>
    <main id="main-content" className="flex-1">
      <ErrorBoundary key={pathname}>
        <Suspense fallback={<RouteFallback/>}>
          <Outlet/>
        </Suspense>
      </ErrorBoundary>
    </main>
    <SiteFooter/>
    <ChatLauncher/>
    <Toaster position="top" theme="dark" className="pointer-events-none *:pointer-events-auto"/>
  </div>;
}
