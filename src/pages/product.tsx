import {useEffect, useRef, useState} from 'react';
import {Link, useNavigate, useParams} from 'react-router';
import {Icon, Retry, Store, Truck} from '@/components/glaze/icon';
import {Alert, AlertDescription, AlertTitle} from '@/components/glaze/ui/alert';
import {Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator} from '@/components/glaze/ui/breadcrumb';
import {Button} from '@/components/glaze/ui/button';
import {DataList, DataListItem, DataListLabel, DataListValue} from '@/components/glaze/ui/data-list';
import {Field, FieldLabel} from '@/components/glaze/ui/field';
import {NumberInput} from '@/components/glaze/ui/number-input';
import {SegmentedControl, SegmentedControlItem} from '@/components/glaze/ui/segmented-control';
import {toast} from '@/components/glaze/ui/toast';
import {Price} from '@/components/shop/price';
import {addedToast} from '@/components/shop/added-toast';
import {ProductBadges} from '@/components/shop/product-badges';
import {ProductGrid} from '@/components/shop/product-card';
import {ProductImage} from '@/components/shop/product-image';
import {SizeCheckDialog} from '@/components/shop/size-check-dialog';
import {buildProductSeo} from '@shared/seo';
import {inStockSizes, productPhoto, sizeOrder, totalStock, type Product, type Size} from '@/data/products';
import {formatRupiah} from '@/lib/format';
import {useCart} from '@/lib/cart';
import {useCatalog} from '@/lib/catalog';
import {useLocale} from '@/lib/i18n/locale-context';
import {useLabels} from '@/lib/i18n/use-labels';
import {pushRecent} from '@/lib/recent';
import type {CartAddDetail} from '@/lib/fly-to-cart';
import {navigateWithViewTransition, useNavLink} from '@/lib/use-nav-link';
import {SITE_URL, usePageSeo} from '@/lib/use-seo';
import {NotFoundPage} from './not-found';

const services = [
  {icon: Truck, text: 'product.service1'},
  {icon: Store, text: 'product.service2'},
  {icon: Retry, text: 'product.service3'},
] as const;

export function ProductPage() {
  const {id = ''} = useParams();
  const {findProduct, status} = useCatalog();
  const product = findProduct(id);
  if (!product) return status === 'loading' ? null : <NotFoundPage/>;
  return <ProductView key={product.id} product={product}/>;
}

function ProductView({product}: {product: Product}) {
  const {t, locale} = useLocale();
  const labels = useLabels();
  const {add, count} = useCart();
  const navigate = useNavigate();
  const link = useNavLink();
  const soldOut = totalStock(product) === 0;
  usePageSeo(buildProductSeo({
    id: product.id,
    name: product.name,
    category: product.category,
    categoryLabel: labels.category[product.category],
    techniqueLabel: product.technique ? labels.technique[product.technique] : undefined,
    colours: product.colours.map(c => labels.colour[c] ?? c),
    occasionLabels: product.occasions.map(o => labels.occasion[o]),
    price: product.price,
    priceFormatted: formatRupiah(product.price),
    material: product.material,
    inStock: !soldOut,
    preorder: product.preorder,
    imagePath: productPhoto(product.id),
  }, {locale, homeLabel: t('nav.home')}, SITE_URL));
  useEffect(() => { pushRecent(product.id); }, [product.id]);
  const sizes = sizeOrder.filter(s => s in product.stock);
  const available = inStockSizes(product);
  const isOneSize = sizes.length === 1 && sizes[0] === 'All size';
  const sizeChart = isOneSize ? undefined : product.sizeChart;
  const [size, setSize] = useState<Size | null>(available.length === 1 ? available[0] : null);
  const [sizeError, setSizeError] = useState(false);
  const sizeRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const [quantity, setQuantity] = useState<number | null>(1);
  const stock = size ? product.stock[size] ?? 0 : 0;
  const related = useCatalog().similarTo(product);
  const colours = product.colours.map(c => labels.colour[c] ?? c).join(', ');

  const pickSize = (nextSize: Size) => {
    setSize(nextSize);
    setSizeError(false);
    const maxStock = Math.max(1, product.stock[nextSize] ?? 1);
    setQuantity(q => Math.min(q ?? 1, maxStock));
  };

  const addToCart = () => {
    if (!size) {
      setSizeError(true);
      toast.warn(t('product.pickSizeToast'));
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        sizeRef.current?.animate(
          [{transform: 'translateX(0)'}, {transform: 'translateX(-6px)'}, {transform: 'translateX(5px)'}, {transform: 'translateX(-3px)'}, {transform: 'translateX(0)'}],
          {duration: 320, easing: 'cubic-bezier(0.23, 1, 0.32, 1)'},
        );
      }
      return;
    }
    const {added, max} = add(product.id, size, quantity ?? 1);
    if (added === 0) {
      toast.warn(t('product.stockLimit', {size, max}));
      return;
    }
    const done = () => addedToast({product, size, title: t('product.addedTitle'), viewCart: t('product.viewCart'), onViewCart: () => navigateWithViewTransition(navigate, '/keranjang')});
    const img = photoRef.current?.querySelector('img');
    if (!img) return done();
    window.dispatchEvent(new CustomEvent<CartAddDetail>('brk:cart-add', {detail: {rect: img.getBoundingClientRect(), src: img.currentSrc || img.src, from: count, done}}));
  };

  return <div className="mx-auto flex max-w-288 flex-col gap-5 px-4 pt-4 md:gap-10 md:pt-6">
    <Breadcrumb>
      <BreadcrumbList className="flex-nowrap gap-x-2 type-body-sm">
        <BreadcrumbItem className="shrink-0"><BreadcrumbLink className="whitespace-nowrap" render={<a {...link('/', {viewTransition: true})}/>}>{t('nav.home')}</BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator/>
        <BreadcrumbItem className="shrink-0"><BreadcrumbLink className="whitespace-nowrap" render={<Link to={`/katalog?kategori=${product.category}`}/>}>{labels.category[product.category]}</BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator/>
        <BreadcrumbItem className="min-w-0 flex-1"><BreadcrumbPage className="min-w-0 font-medium"><span className="truncate">{product.name}</span></BreadcrumbPage></BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>

    <div className="grid gap-8 md:grid-cols-12 md:gap-14">
      <div ref={photoRef} className="self-start max-md:-mx-4 md:sticky md:top-20 md:col-span-7">
        <ProductImage
          id={product.id}
          label={t('shop.photoOf', {name: product.name})}
          motif={product.name}
          priority
          className="max-md:rounded-none [view-transition-name:product-photo]"
        />
      </div>

      <div className="flex flex-col gap-6 md:col-span-5">
        <div className="flex flex-col gap-2">
          <ProductBadges product={product}/>
          <h1 className="type-title text-balance text-text-1">{product.name}</h1>
          <Price price={product.price} size="lg"/>
        </div>

        {soldOut
          ? <Alert status="warn">
              <AlertTitle>{product.preorder ? t('product.preorderTitle') : t('product.soldOutTitle')}</AlertTitle>
              <AlertDescription>{product.preorder ? t('product.preorderInfo', {days: t('preorder.days'), deposit: t('preorder.deposit')}) : t('product.soldOutInfo')}</AlertDescription>
            </Alert>
          : <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <p id="size-label" className="type-label text-text-1">{t('product.size')}</p>
                {sizeChart && <SizeCheckDialog product={product} sizeChart={sizeChart} onPick={pickSize}/>}
              </div>
              <div ref={sizeRef}>
                <SegmentedControl value={size ?? ''} onValueChange={v => pickSize(v as Size)} aria-labelledby="size-label">
                  {sizes.map(s => <SegmentedControlItem key={s} value={s} disabled={(product.stock[s] ?? 0) === 0} aria-label={(product.stock[s] ?? 0) === 0 ? t('product.sizeSoldOut', {size: s}) : s}>{s}</SegmentedControlItem>)}
                </SegmentedControl>
              </div>
              <div className="min-h-4">
                {sizeError && !size && <p role="alert" className="type-caption text-fail-text">{t('product.sizeError')}</p>}
                {size && <p className="type-caption text-text-2" role="status">{stock <= 2 ? t('product.lowStock', {stock, size}) : t('product.inStock', {size})}</p>}
              </div>
            </div>}

        {soldOut
          ? <div className="flex flex-wrap gap-2">
              {product.preorder && <Button onClick={() => toast.success(t('product.preorderToast'), {description: t('product.preorderToastNote')})}>{t('product.preorder')}</Button>}
              <Button variant={product.preorder ? 'secondary' : 'primary'} onClick={() => toast.success(t('product.notifyToast'))}>{t('product.notify')}</Button>
            </div>
          : <div className="flex flex-wrap items-end gap-2">
              <Field className="w-32 pointer-coarse:w-40">
                <FieldLabel>{t('product.quantity')}</FieldLabel>
                <NumberInput size="lg" value={quantity} onValueChange={setQuantity} min={1} max={Math.max(1, stock)}/>
              </Field>
              <Button size="lg" className="flex-1" onClick={addToCart}>{t('product.addToCart')}</Button>
            </div>}

        <ul aria-label={t('product.servicesAria')} className="flex flex-col gap-3">
          {services.map(s => <li key={s.text} className="flex items-center gap-2 type-body-sm text-text-2"><Icon icon={s.icon} size={16}/>{t(s.text)}</li>)}
        </ul>

        <div className="flex flex-col divide-y divide-line-faint border-y border-line-faint">
          <section aria-labelledby="detail" className="flex flex-col gap-3 py-5">
            <h2 id="detail" className="type-heading-sm text-text-1">{t('product.details')}</h2>
            <DataList>
              {product.technique && <DataListItem><DataListLabel>{t('product.technique')}</DataListLabel><DataListValue>{labels.technique[product.technique]}</DataListValue></DataListItem>}
              <DataListItem><DataListLabel>{t('product.colour')}</DataListLabel><DataListValue>{colours}</DataListValue></DataListItem>
              <DataListItem><DataListLabel>{t('product.suitableFor')}</DataListLabel><DataListValue>{product.occasions.map(o => labels.occasion[o]).join(', ')}</DataListValue></DataListItem>
            </DataList>
          </section>
          <section aria-labelledby="bahan" className="flex flex-col gap-2 py-5">
            <h2 id="bahan" className="type-heading-sm text-text-1">{t('product.materialCare')}</h2>
            <p className="type-body-sm text-text-2">{product.material ? `${product.material}.` : t('product.materialUnknown')} {t('product.careGuide')}</p>
            <Link to="/panduan" className="self-start type-label-sm text-text-1 underline underline-offset-4 transition-colors duration-(--dur-state) ease-out hover:text-text-2">{t('product.guideLink')}</Link>
          </section>
          <section aria-labelledby="kirim" className="flex flex-col gap-2 py-5">
            <h2 id="kirim" className="type-heading-sm text-text-1">{t('product.shipping')}</h2>
            <p className="type-body-sm text-text-2">{t('product.shippingText')}</p>
            <Link to="/pengiriman-retur" className="self-start type-label-sm text-text-1 underline underline-offset-4 transition-colors duration-(--dur-state) ease-out hover:text-text-2">{t('product.policyLink')}</Link>
          </section>
        </div>
      </div>
    </div>

    <section aria-labelledby="serupa" className="flex flex-col gap-4">
      <h2 id="serupa" className="type-heading text-text-1">{soldOut ? t('product.similarSoldOut') : t('product.similar')}</h2>
      <ProductGrid products={related} label={t('product.similarAria')}/>
    </section>
  </div>;
}