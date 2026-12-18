import {Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator} from '@/components/glaze/ui/breadcrumb';
import {Button} from '@/components/glaze/ui/button';
import {Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle} from '@/components/glaze/ui/empty-state';
import {toast} from '@/components/glaze/ui/toast';
import {Icon, Store, WhatsApp} from '@/components/glaze/icon';
import {ProductGrid} from '@/components/shop/product-card';
import type {Product} from '@/data/products';
import {useCatalog} from '@/lib/catalog';
import {useLocale} from '@/lib/i18n/locale-context';
import {whatsappUrl} from '@/lib/social';
import {useNavLink} from '@/lib/use-nav-link';
import {usePageSeo} from '@/lib/use-seo';
import {restoreWishlist, toggleWishlist, useWishlist} from '@/lib/wishlist';
import {buildNoIndexSeo} from '@shared/seo';

export function FavoritesPage() {
  const {t, locale} = useLocale();
  usePageSeo(buildNoIndexSeo(t('wishlist.title'), '/favorit', locale));
  const link = useNavLink();
  const {findProduct} = useCatalog();
  const ids = useWishlist();
  const saved = ids.flatMap(id => findProduct(id) ?? []);

  const removeFavorite = (product: Product, nextSaved: boolean, button: HTMLButtonElement) => {
    if (nextSaved) {
      toggleWishlist(product.id);
      return;
    }
    const index = ids.indexOf(product.id);
    const card = button.closest<HTMLElement>('li');
    const commit = () => {
      toggleWishlist(product.id);
      toast(t('wishlist.removed', {name: product.name}), {
        action: {label: t('wishlist.undo'), onClick: () => restoreWishlist(product.id, index)},
      });
    };
    if (!card || matchMedia('(prefers-reduced-motion: reduce)').matches) return commit();
    if ('leaving' in card.dataset) return;
    let done = false;
    const finish = () => { if (!done) { done = true; commit(); } };
    card.dataset.leaving = '';
    card.addEventListener('transitionend', e => { if (e.target === card && e.propertyName === 'opacity') finish(); });
    setTimeout(finish, 200);
  };

  if (!saved.length) return <div className="fav-empty mx-auto max-w-xl px-4 py-16">
    <h1 className="sr-only">{t('wishlist.title')}</h1>
    <Empty>
      <EmptyHeader>
        <EmptyTitle role="heading" aria-level={2}>{t('wishlist.emptyTitle')}</EmptyTitle>
        <EmptyDescription>{t('wishlist.emptyText')}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent><Button render={<a {...link('/katalog', {viewTransition: true})}/>} nativeButton={false} size="sm">{t('cart.viewCatalog')}</Button></EmptyContent>
    </Empty>
  </div>;

  const list = saved.map(p => `- ${p.name} (${p.id})`).join('\n');
  return <div className="mx-auto flex max-w-288 flex-col gap-6 px-4 pt-6">
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem><BreadcrumbLink render={<a {...link('/', {viewTransition: true})}/>}>{t('nav.home')}</BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator/>
        <BreadcrumbItem><BreadcrumbPage>{t('wishlist.title')}</BreadcrumbPage></BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
    <div className="flex flex-wrap items-end justify-between gap-4">
      <h1 className="type-title text-text-1">{t('wishlist.title')}</h1>
      <div className="flex flex-wrap gap-2">
        <Button render={<a {...link('/tentang#about-showrooms')}/>} nativeButton={false} variant="secondary"><Icon icon={Store}/>{t('wishlist.tryOn')}</Button>
        <Button render={<a href={whatsappUrl(t('wishlist.wa', {list}))} target="_blank" rel="noreferrer"/>} nativeButton={false}><Icon icon={WhatsApp}/>{t('wishlist.send')}</Button>
      </div>
    </div>
    <ProductGrid products={saved} label={t('wishlist.title')} onWishlistToggle={removeFavorite} itemClassName="fav-card"/>
  </div>;
}
