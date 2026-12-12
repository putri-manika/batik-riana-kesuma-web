import {lazy} from 'react';
import {BrowserRouter, Route, Routes} from 'react-router';
import {SiteLayout} from '@/components/site/site-layout';
import {CartProvider} from '@/lib/cart';
import {CatalogProvider} from '@/lib/catalog';
import {GlazePortalProvider} from '@/lib/glaze/portal';
import {LocaleProvider} from '@/lib/i18n/locale-provider';
import {HomePage} from '@/pages/home';

const CatalogPage = lazy(() => import('@/pages/catalog').then(m => ({default: m.CatalogPage})));
const ProductPage = lazy(() => import('@/pages/product').then(m => ({default: m.ProductPage})));
const CartPage = lazy(() => import('@/pages/cart').then(m => ({default: m.CartPage})));
const CheckoutPage = lazy(() => import('@/pages/checkout').then(m => ({default: m.CheckoutPage})));
const NotFoundPage = lazy(() => import('@/pages/not-found').then(m => ({default: m.NotFoundPage})));

export default function App() {
  return <GlazePortalProvider>
    <LocaleProvider>
    <CatalogProvider>
    <CartProvider>
      <BrowserRouter>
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
      </BrowserRouter>
    </CartProvider>
    </CatalogProvider>
    </LocaleProvider>
  </GlazePortalProvider>;
}