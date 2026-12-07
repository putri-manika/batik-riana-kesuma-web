import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import '@/components/glaze/styles.css';
import {applyTheme, readStoredTheme} from '@/lib/theme';
import App from './App';

applyTheme(readStoredTheme());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App/>
  </StrictMode>,
);
