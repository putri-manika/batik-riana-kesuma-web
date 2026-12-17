import {lazy, useState, type ComponentType} from 'react';

export function routePage(load: () => Promise<ComponentType>) {
  let loaded: ComponentType | undefined;
  const Lazy = lazy(() => load().then(Page => ({default: Page})));
  function RoutePage() {
    const [Page] = useState<ComponentType>(() => loaded ?? Lazy);
    return <Page/>;
  }
  RoutePage.preload = async () => { loaded = await load(); };
  return RoutePage;
}
