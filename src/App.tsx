import {lazy} from 'react';
import {Route, Routes} from 'react-router';
import {ErrorBoundary} from '@/components/site/error-boundary';
import {SiteLayout} from '@/components/site/site-layout';
import {CartProvider} from '@/lib/cart';
import {CatalogProvider} from '@/lib/catalog';
import {GlazePortalProvider} from '@/lib/glaze/portal';
import {LocaleProvider} from '@/lib/i18n/locale-provider';
import {ViewTransitionRouter} from '@/lib/view-transition-router';
import {HomePage} from '@/pages/home';

const CatalogPage = lazy(() => import('@/pages/catalog').then(m => ({default: m.CatalogPage})));
const ProductPage = lazy(() => import('@/pages/product').then(m => ({default: m.ProductPage})));
const CartPage = lazy(() => import('@/pages/cart').then(m => ({default: m.CartPage})));
const CheckoutPage = lazy(() => import('@/pages/checkout').then(m => ({default: m.CheckoutPage})));
const AboutPage = lazy(() => import('@/pages/about').then(m => ({default: m.AboutPage})));
const GuidePage = lazy(() => import('@/pages/guide').then(m => ({default: m.GuidePage})));
const ShippingPolicyPage = lazy(() => import('@/pages/shipping-policy').then(m => ({default: m.ShippingPolicyPage})));
const PrivacyPage = lazy(() => import('@/pages/privacy').then(m => ({default: m.PrivacyPage})));
const NotFoundPage = lazy(() => import('@/pages/not-found').then(m => ({default: m.NotFoundPage})));
const PosLayout = lazy(() => import('@/components/pos/pos-layout').then(m => ({default: m.PosLayout})));
const PosPage = lazy(() => import('@/pages/pos').then(m => ({default: m.PosPage})));
const PosLoginPage = lazy(() => import('@/pages/pos/login').then(m => ({default: m.PosLoginPage})));

export default function App() {
  return <GlazePortalProvider>
    <ErrorBoundary>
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
                  <Route path="tentang" element={<AboutPage/>}/>
                  <Route path="panduan" element={<GuidePage/>}/>
                  <Route path="pengiriman-retur" element={<ShippingPolicyPage/>}/>
                  <Route path="privasi" element={<PrivacyPage/>}/>
                  <Route path="*" element={<NotFoundPage/>}/>
                </Route>
                <Route path="pos" element={<PosLayout/>}>
                  <Route index element={<PosPage/>}/>
                  <Route path="masuk" element={<PosLoginPage/>}/>
                </Route>
              </Routes>
            </ViewTransitionRouter>
          </CartProvider>
        </CatalogProvider>
      </LocaleProvider>
    </ErrorBoundary>
  </GlazePortalProvider>;
}
