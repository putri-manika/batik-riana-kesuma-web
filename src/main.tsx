import {startTransition, StrictMode} from 'react';
import {createRoot, hydrateRoot} from 'react-dom/client';
import '@/components/glaze/styles.css';
import './brand.css';
import './pos.css';
import {applyTheme, readStoredTheme} from '@/lib/theme';
import {ViewTransitionRouter} from '@/lib/view-transition-router';
import App from './App';
import {preloadPage} from './prerendered-pages';
import {applyLocale, readStoredLocale} from '@/lib/i18n/locale';

applyTheme(readStoredTheme());
applyLocale(readStoredLocale());

const html = document.documentElement;
const root = document.getElementById('root')!;
const app = <StrictMode>
  <ViewTransitionRouter><App/></ViewTransitionRouter>
</StrictMode>;

if (html.dataset.page && html.dataset.client === undefined) {
  void preloadPage(location.pathname).then(() => startTransition(() => { hydrateRoot(root, app); }));
} else {
  root.textContent = '';
  delete html.dataset.client;
  createRoot(root).render(app);
}

if (import.meta.env.DEV) {
  void import('agentation').then(({Agentation}) => {
    createRoot(document.body.appendChild(document.createElement('div'))).render(<Agentation endpoint="http://localhost:4747"/>);
  });
}
