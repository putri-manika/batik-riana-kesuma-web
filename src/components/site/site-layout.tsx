import {Suspense} from 'react';
import {Outlet, useLocation} from 'react-router';
import {Toaster} from '@/components/glaze/ui/toast';
import {ChatLauncher} from '@/components/chat/chat-launcher';
import {ErrorBoundary} from './error-boundary';
import {SiteFooter} from './site-footer';
import {SiteHeader} from './site-header';
import {useLocale} from '@/lib/i18n/locale-context';

const RouteFallback = <div className="mx-auto max-w-288 px-4 py-32"/>;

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
    <main id="main-content" className="min-h-dvh flex-1">
      <ErrorBoundary key={pathname}>
        <Suspense fallback={RouteFallback}>
          <Outlet/>
        </Suspense>
      </ErrorBoundary>
    </main>
    <SiteFooter/>
    <ChatLauncher/>
    <Toaster position="top" theme="dark" className="pointer-events-none *:pointer-events-auto"/>
  </div>;
}
