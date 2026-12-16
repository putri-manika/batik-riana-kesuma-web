import {Suspense} from 'react';
import {Outlet, useLocation} from 'react-router';
import {Toaster} from '@/components/glaze/ui/toast';
import {ErrorBoundary} from '@/components/site/error-boundary';

const RouteFallback = <div className="mx-auto max-w-288 px-4 py-16"/>;

export function PosLayout() {
  const {pathname} = useLocation();
  return <div className="flex min-h-dvh flex-col bg-page text-text-1">
    <ErrorBoundary key={pathname}>
      <Suspense fallback={RouteFallback}>
        <Outlet/>
      </Suspense>
    </ErrorBoundary>
    <Toaster position="top" theme="dark" className="pointer-events-none *:pointer-events-auto"/>
  </div>;
}
