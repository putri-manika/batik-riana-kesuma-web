import {matchPath} from 'react-router';
import {routePage} from '@/lib/route-page';

export const CatalogPage = routePage(() => import('@/pages/catalog').then(m => m.CatalogPage));
export const ProductPage = routePage(() => import('@/pages/product').then(m => m.ProductPage));
export const CartPage = routePage(() => import('@/pages/cart').then(m => m.CartPage));
export const CheckoutPage = routePage(() => import('@/pages/checkout').then(m => m.CheckoutPage));
export const AboutPage = routePage(() => import('@/pages/about').then(m => m.AboutPage));
export const GuidePage = routePage(() => import('@/pages/guide').then(m => m.GuidePage));
export const ShippingPolicyPage = routePage(() => import('@/pages/shipping-policy').then(m => m.ShippingPolicyPage));
export const OrdersPage = routePage(() => import('@/pages/orders').then(m => m.OrdersPage));
export const FavoritesPage = routePage(() => import('@/pages/favorites').then(m => m.FavoritesPage));
export const PrivacyPage = routePage(() => import('@/pages/privacy').then(m => m.PrivacyPage));

const prerenderedPages = {
  '/katalog': CatalogPage,
  '/produk/:id': ProductPage,
  '/keranjang': CartPage,
  '/checkout': CheckoutPage,
  '/pesanan': OrdersPage,
  '/favorit': FavoritesPage,
  '/tentang': AboutPage,
  '/panduan': GuidePage,
  '/pengiriman-retur': ShippingPolicyPage,
  '/privasi': PrivacyPage,
};

export async function preloadPage(pathname: string) {
  await Object.entries(prerenderedPages).find(([path]) => matchPath(path, pathname))?.[1].preload();
}
