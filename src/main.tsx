import {StrictMode} from 'react';
import {Agentation} from 'agentation';
import {createRoot} from 'react-dom/client';
import '@/components/glaze/styles.css';
import './brand.css';
import './pos.css';
import {applyTheme, readStoredTheme} from '@/lib/theme';
import App from './App';
import {applyLocale, readStoredLocale} from '@/lib/i18n/locale';

applyTheme(readStoredTheme());
applyLocale(readStoredLocale());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App/>
    {import.meta.env.DEV && <Agentation endpoint="http://localhost:4747"/>}
  </StrictMode>,
);
