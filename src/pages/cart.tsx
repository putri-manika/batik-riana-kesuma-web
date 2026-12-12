import {Link} from 'react-router';
import {Icon, TrashCan} from '@/components/glaze/icon';
import {Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator} from '@/components/glaze/ui/breadcrumb';
import {Button} from '@/components/glaze/ui/button';
import {Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle} from '@/components/glaze/ui/empty-state';
import {Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemLink, ItemMedia, ItemTitle} from '@/components/glaze/ui/item';
import {NumberInput} from '@/components/glaze/ui/number-input';
import {OrderSummary} from '@/components/shop/order-summary';
import {ProductThumb} from '@/components/shop/product-image';
import {useCart} from '@/lib/cart';
import {formatRupiah} from '@/lib/format';
import {useLocale} from '@/lib/i18n/locale-context';
import {useNavLink} from '@/lib/use-nav-link';
import {useDocumentTitle} from '@/lib/use-title';

export function CartPage() {
  const {t} = useLocale();
  useDocumentTitle(t('nav.cart'));
  const {rows, setQuantity, remove} = useCart();
  const link = useNavLink();

  if (!rows.length) return <div className="mx-auto max-w-xl px-4 py-16">
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{t('cart.emptyTitle')}</EmptyTitle>
        <EmptyDescription>{t('cart.emptyText')}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent><Button render={<Link to="/katalog"/>} nativeButton={false} size="sm">{t('cart.viewCatalog')}</Button></EmptyContent>
    </Empty>
  </div>;

  return <div className="mx-auto flex max-w-288 flex-col gap-6 px-4 pt-6">
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem><BreadcrumbLink render={<Link to="/"/>}>{t('nav.home')}</BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator/>
        <BreadcrumbItem><BreadcrumbPage>{t('nav.cart')}</BreadcrumbPage></BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
    <h1 className="type-title text-text-1">{t('nav.cart')}</h1>
    <div className="grid items-start gap-6 md:grid-cols-3">
      <ItemGroup aria-label={t('cart.itemsAria')} className="md:col-span-2">
        {rows.map(r => <Item key={`${r.productId}-${r.size}`} className="flex-wrap">
          <ItemMedia variant="image"><ProductThumb id={r.productId} motif={r.product.name}/></ItemMedia>
          <ItemContent className="min-w-44">
            <ItemTitle><ItemLink {...link(`/produk/${r.productId}`)}>{r.product.name}</ItemLink></ItemTitle>
            <ItemDescription>
              {r.quantity > 1
                ? t('cart.lineMulti', {size: r.size, price: formatRupiah(r.product.price), total: formatRupiah(r.lineTotal)})
                : t('cart.lineSingle', {size: r.size, price: formatRupiah(r.product.price)})}
            </ItemDescription>
          </ItemContent>
          <ItemActions className="ms-auto">
            <NumberInput size="sm" className="w-28" value={r.quantity} min={1} max={r.product.stock[r.size] ?? 1} aria-label={t('cart.qtyAria', {name: r.product.name})} onValueChange={v => v && setQuantity(r.productId, r.size, v)}/>
            <Button size="icon-sm" variant="ghost" aria-label={t('cart.removeAria', {name: r.product.name, size: r.size})} onClick={() => remove(r.productId, r.size)}>
              <Icon icon={TrashCan}/>
            </Button>
          </ItemActions>
        </Item>)}
      </ItemGroup>
      <OrderSummary footer={<>
        <Button render={<Link to="/katalog"/>} nativeButton={false} size="sm" variant="secondary">{t('cart.continue')}</Button>
        <Button render={<Link to="/checkout"/>} nativeButton={false} size="sm">{t('cart.checkout')}</Button>
      </>}/>
    </div>
  </div>;
}