import {lazy} from 'react';
import {Route, Routes} from 'react-router';
import {SiteLayout} from '@/components/site/site-layout';
import {CartProvider} from '@/lib/cart';
import {CatalogProvider} from '@/lib/catalog';
import {GlazePortalProvider} from '@/lib/glaze/portal';
import {LocaleProvider} from '@/lib/i18n/locale-provider';
import {ViewTransitionRouter} from '@/lib/view-transition-router';
import {CartPage} from '@/pages/cart';
import {CatalogPage} from '@/pages/catalog';
import {HomePage} from '@/pages/home';
import {NotFoundPage} from '@/pages/not-found';
import {ProductPage} from '@/pages/product';

const CheckoutPage = lazy(() => import('@/pages/checkout').then(m => ({default: m.CheckoutPage})));

export default function App() {
  return <GlazePortalProvider>
    <LocaleProvider>
    <CatalogProvider>
    <CartProvider>
      <ViewTransitionRouter>
        <Routes>
          <Route element={<SiteLayout/>}>
            <Route index element={<HomePage/>}/>
            <Route path="katalog" element={<CatalogPage/>}/>
            <Route path="produk/:id" element={<ProductPage/>}/>
            <Route path="keranjang" element={<CartPage/>}/>
            <Route path="checkout" element={<CheckoutPage/>}/>
            <Route path="*" element={<NotFoundPage/>}/>
          </Route>
        </Routes>
      </ViewTransitionRouter>
    </CartProvider>
    </CatalogProvider>
    </LocaleProvider>
  </GlazePortalProvider>;
}