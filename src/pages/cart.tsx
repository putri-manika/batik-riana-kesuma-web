import {useLayoutEffect, useRef} from 'react';
import {Link} from 'react-router';
import {Icon, Sparkle, TrashCan} from '@/components/glaze/icon';
import {Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator} from '@/components/glaze/ui/breadcrumb';
import {Button} from '@/components/glaze/ui/button';
import {Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle} from '@/components/glaze/ui/empty-state';
import {Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemLink, ItemMedia, ItemTitle} from '@/components/glaze/ui/item';
import {NumberInput} from '@/components/glaze/ui/number-input';
import {OrderSummary} from '@/components/shop/order-summary';
import {ProductGrid} from '@/components/shop/product-card';
import {ProductThumb} from '@/components/shop/product-image';
import {priceFor, type Size} from '@/data/products';
import {useCart} from '@/lib/cart';
import {useCatalog} from '@/lib/catalog';
import {completeTheLook} from '@/lib/commerce';
import {formatRupiah} from '@/lib/format';
import {useLocale} from '@/lib/i18n/locale-context';
import {useNavLink} from '@/lib/use-nav-link';
import {openAssistant} from '@/lib/search-intent';
import {buildNoIndexSeo} from '@shared/seo';
import {usePageSeo} from '@/lib/use-seo';
import {shippingFor} from '@shared/pricing';

function MobileCheckoutSheet() {
  const {t} = useLocale();
  const {subtotal} = useCart();
  const link = useNavLink();
  const sheetRef = useRef<HTMLDivElement>(null);
  const shipping = shippingFor(subtotal, false);

  useLayoutEffect(() => {
    const el = sheetRef.current;
    if (!el) return;
    const root = document.documentElement;
    const sync = () => root.style.setProperty('--cart-sheet-clearance', `${el.offsetHeight}px`);
    sync();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(sync);
    ro?.observe(el);
    return () => {
      ro?.disconnect();
      root.style.removeProperty('--cart-sheet-clearance');
    };
  }, []);

  return <div
    ref={sheetRef}
    data-cart-fixed-checkout=""
    role="region"
    aria-label={t('summary.title')}
    className="cart-sheet fixed inset-x-0 bottom-0 z-(--z-sticky) flex flex-col gap-3 rounded-t-shell border-t border-line bg-paper px-4 pt-3 md:hidden"
  >
    <dl className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-4">
        <dt className="type-body-sm text-text-2">{t('summary.shipping')}</dt>
        <dd className="type-label-sm tabular-nums text-text-1">{shipping === 0 ? t('summary.free') : formatRupiah(shipping)}</dd>
      </div>
      <div className="flex items-baseline justify-between gap-4">
        <dt className="type-label text-text-1">{t('summary.total')}</dt>
        <dd className="type-heading-sm tabular-nums text-text-1">{formatRupiah(subtotal + shipping)}</dd>
      </div>
    </dl>
    <div className="flex items-center gap-2">
      <Button render={<a {...link('/katalog', {viewTransition: true})}/>} nativeButton={false} size="lg" variant="secondary">{t('cart.continue')}</Button>
      <Button render={<Link to="/checkout"/>} nativeButton={false} size="lg" className="flex-1">{t('cart.checkout')}</Button>
    </div>
  </div>;
}

export function CartPage() {
  const {t, locale} = useLocale();
  usePageSeo(buildNoIndexSeo(t('nav.cart'), '/keranjang', locale));
  const {rows, setQuantity, remove} = useCart();
  const {products} = useCatalog();
  const pairs = completeTheLook(rows.map(r => r.product), products, 4);
  const link = useNavLink();
  const removeLine = (row: HTMLElement | null, productId: string, size: Size) => {
    if (!row || matchMedia('(prefers-reduced-motion: reduce)').matches) return remove(productId, size);
    if ('leaving' in row.dataset) return;
    let done = false;
    const finish = () => { if (!done) { done = true; remove(productId, size); } };
    row.style.height = `${row.offsetHeight}px`;
    row.getBoundingClientRect();
    row.dataset.leaving = '';
    row.addEventListener('transitionend', e => { if (e.propertyName === 'height') finish(); });
    setTimeout(finish, 400);
  };

  if (!rows.length) return <div className="mx-auto max-w-xl px-4 py-16">
    <h1 className="sr-only">{t('nav.cart')}</h1>
    <Empty>
      <EmptyHeader>
        <EmptyTitle role="heading" aria-level={2}>{t('cart.emptyTitle')}</EmptyTitle>
        <EmptyDescription>{t('cart.emptyText')}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent className="flex flex-wrap justify-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => openAssistant()}>
          <Icon icon={Sparkle}/>{t('chat.launcher')}
        </Button>
        <Button render={<a {...link('/katalog', {viewTransition: true})}/>} nativeButton={false} size="sm">{t('cart.viewCatalog')}</Button>
      </EmptyContent>
    </Empty>
  </div>;

  return <div className="cart-screen mx-auto flex max-w-288 flex-col gap-6 px-4 pt-6">
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem><BreadcrumbLink render={<a {...link('/', {viewTransition: true})}/>}>{t('nav.home')}</BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator/>
        <BreadcrumbItem><BreadcrumbPage>{t('nav.cart')}</BreadcrumbPage></BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
    <h1 className="type-title text-text-1">{t('nav.cart')}</h1>
    <div className="cart-content grid items-start gap-6 md:grid-cols-3">
      <ItemGroup aria-label={t('cart.itemsAria')} className="md:col-span-2">
        {rows.map(r => <Item key={`${r.productId}-${r.size}`} className="flex-wrap overflow-hidden transition-[height,padding-block,opacity] duration-(--dur-state) ease-out data-leaving:h-0! data-leaving:py-0 data-leaving:opacity-0">
          <ItemMedia variant="image"><ProductThumb id={r.productId} motif={r.product.name}/></ItemMedia>
          <ItemContent className="min-w-44">
            <ItemTitle><ItemLink {...link(`/produk/${r.productId}`)}>{r.product.name}</ItemLink></ItemTitle>
            <ItemDescription>
              {r.quantity > 1
                ? t('cart.lineMulti', {size: r.size, price: formatRupiah(priceFor(r.product, r.size)), total: formatRupiah(r.lineTotal)})
                : t('cart.lineSingle', {size: r.size, price: formatRupiah(priceFor(r.product, r.size))})}
            </ItemDescription>
          </ItemContent>
          <ItemActions className="ms-auto">
            <NumberInput size="sm" className="w-28 pointer-coarse:w-36" value={r.quantity} min={1} max={r.product.stock[r.size] ?? 1} aria-label={t('cart.qtyAria', {name: r.product.name})} onValueChange={v => v && setQuantity(r.productId, r.size, v)}/>
            <Button size="icon-sm" variant="ghost" aria-label={t('cart.removeAria', {name: r.product.name, size: r.size})} onClick={e => removeLine(e.currentTarget.closest<HTMLElement>('[data-slot="item"]'), r.productId, r.size)}>
              <Icon icon={TrashCan}/>
            </Button>
          </ItemActions>
        </Item>)}
      </ItemGroup>
      <div className="hidden md:block">
        <OrderSummary footer={<>
          <Button render={<Link to="/katalog"/>} nativeButton={false} size="sm" variant="secondary">{t('cart.continue')}</Button>
          <Button render={<Link to="/checkout"/>} nativeButton={false} size="sm">{t('cart.checkout')}</Button>
        </>}/>
      </div>
    </div>
    {pairs.length > 0 && <section aria-labelledby="lengkapi" className="flex flex-col gap-4 pt-6">
      <h2 id="lengkapi" className="type-heading text-text-1">{t('shop.completeLook')}</h2>
      <ProductGrid products={pairs} label={t('shop.completeLook')}/>
    </section>}
    <MobileCheckoutSheet/>
  </div>;
}