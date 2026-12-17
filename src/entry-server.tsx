import {StrictMode} from 'react';
import {renderToString} from 'react-dom/server';
import {StaticRouter} from 'react-router';
import App from './App';
import {preloadPage} from './prerendered-pages';

export async function render(path: string) {
  await preloadPage(path);
  return renderToString(
    <StrictMode>
      <StaticRouter location={path}><App/></StaticRouter>
    </StrictMode>,
  );
}
