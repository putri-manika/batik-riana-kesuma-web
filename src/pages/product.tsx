import {useEffect, useRef, useState, type MouseEvent} from 'react';
import {Link, useNavigate, useParams} from 'react-router';
import {ArrowUpRight, Icon, Sparkle, Store, Truck, WhatsApp} from '@/components/glaze/icon';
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
import {WishlistButton} from '@/components/shop/wishlist-button';
import {buildProductSeo} from '@shared/seo';
import {inStockSizes, productPhoto, sizeOrder, totalStock, type Product, type Size} from '@/data/products';
import {formatRupiah} from '@/lib/format';
import {useCart} from '@/lib/cart';
import {chartSizes, useCatalog} from '@/lib/catalog';
import {completeTheLook} from '@/lib/commerce';
import {useLocale} from '@/lib/i18n/locale-context';
import {useLabels} from '@/lib/i18n/use-labels';
import {pushRecent} from '@/lib/recent';
import {openAssistant} from '@/lib/search-intent';
import {whatsappUrl} from '@/lib/social';
import type {CartAddDetail} from '@/lib/fly-to-cart';
import {navigateWithViewTransition, useNavLink} from '@/lib/use-nav-link';
import {SITE_URL, usePageSeo} from '@/lib/use-seo';
import {NotFoundPage} from './not-found';

const services = [
  {icon: Truck, text: 'product.service1'},
  {icon: Store, text: 'product.service2'},
] as const;

function WhatsAppButton({text, label, onClick}: {text: string; label: string; onClick?: (e: MouseEvent<HTMLElement>) => void}) {
  return <Button
    size="lg"
    className="flex-1"
    render={<a href={whatsappUrl(text)} target="_blank" rel="noreferrer"/>}
    nativeButton={false}
    onClick={onClick}
  >
    <Icon icon={WhatsApp}/>{label}<Icon icon={ArrowUpRight}/>
  </Button>;
}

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
  const {add, count, lines} = useCart();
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
  const madeToOrder = product.sizeMode === 'request_po';
  const sizes: string[] = madeToOrder ? (product.sizeChart ? chartSizes[product.sizeChart] : []) : sizeOrder.filter(s => s in product.stock);
  const available = inStockSizes(product);
  const isOneSize = !madeToOrder && sizes.length === 1 && sizes[0] === 'All size';
  const sizeChart = isOneSize ? undefined : product.sizeChart;
  const [size, setSize] = useState<string | null>(!madeToOrder && available.length === 1 ? available[0] : null);
  const [sizeError, setSizeError] = useState(false);
  const sizeRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const [quantity, setQuantity] = useState<number | null>(1);
  const stock = size ? product.stock[size as Size] ?? 0 : 0;
  const {similarTo, products} = useCatalog();
  const related = similarTo(product);
  const pairs = completeTheLook([product], products, 4, lines.map(l => l.productId));
  const colours = product.colours.map(c => labels.colour[c] ?? c).join(', ');
  const preorderText = t('product.poWa', {name: product.name, id: product.id, size: size ?? t('product.poSizeLater'), days: t('preorder.days'), deposit: t('preorder.deposit')});

  const pickSize = (nextSize: string) => {
    setSize(nextSize);
    setSizeError(false);
    const maxStock = Math.max(1, product.stock[nextSize as Size] ?? 1);
    setQuantity(q => Math.min(q ?? 1, maxStock));
  };

  const requireSize = () => {
    setSizeError(true);
    toast.warn(t(madeToOrder ? 'product.sizeError' : 'product.pickSizeToast'));
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      sizeRef.current?.animate(
        [{transform: 'translateX(0)'}, {transform: 'translateX(-6px)'}, {transform: 'translateX(5px)'}, {transform: 'translateX(-3px)'}, {transform: 'translateX(0)'}],
        {duration: 320, easing: 'cubic-bezier(0.23, 1, 0.32, 1)'},
      );
    }
  };

  const addToCart = () => {
    if (!size) return requireSize();
    const {added, max} = add(product.id, size as Size, quantity ?? 1);
    if (added === 0) {
      toast.warn(t('product.stockLimit', {size, max}));
      return;
    }
    const done = () => addedToast({product, size: size as Size, title: t('product.addedTitle'), viewCart: t('product.viewCart'), onViewCart: () => navigateWithViewTransition(navigate, '/keranjang')});
    const img = photoRef.current?.querySelector('img');
    if (!img) return done();
    window.dispatchEvent(new CustomEvent<CartAddDetail>('brk:cart-add', {detail: {rect: img.getBoundingClientRect(), src: img.currentSrc || img.src, from: count, done}}));
  };

  const orderMadeToOrder = (e: MouseEvent<HTMLElement>) => {
    if (sizes.length > 0 && !size) {
      e.preventDefault();
      requireSize();
    }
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
          sizes="(min-width: 1152px) 640px, (min-width: 768px) 58vw, 100vw"
          className="max-md:rounded-none [view-transition-name:product-photo]"
        />
      </div>

      <div className="flex flex-col gap-6 md:col-span-5">
        <div className="flex flex-col gap-2">
          <ProductBadges product={product}/>
          <div className="flex items-start justify-between gap-3">
            <h1 className="type-title text-balance text-text-1">{product.name}</h1>
            <WishlistButton product={product} size="icon-lg" className="shrink-0"/>
          </div>
          <Price price={product.priceFrom ?? product.price} prefix={product.priceFrom ? t('shop.from') : undefined} size="lg"/>
        </div>

        {madeToOrder && <Alert status="neutral">
          <AlertTitle>{t('product.poTitle')}</AlertTitle>
          <AlertDescription>{t('product.poInfo')}</AlertDescription>
        </Alert>}
        {!madeToOrder && soldOut && <Alert status="warn">
          <AlertTitle>{product.preorder ? t('product.preorderTitle') : t('product.soldOutTitle')}</AlertTitle>
          <AlertDescription>{product.preorder ? t('product.preorderInfo', {days: t('preorder.days'), deposit: t('preorder.deposit')}) : t('product.soldOutInfo')}</AlertDescription>
        </Alert>}

        {(madeToOrder ? sizes.length > 0 : !soldOut) && <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <p id="size-label" className="type-label text-text-1">{t('product.size')}</p>
            {sizeChart && <SizeCheckDialog product={product} sizeChart={sizeChart} madeToOrder={madeToOrder} onPick={pickSize}/>}
          </div>
          <div ref={sizeRef}>
            <SegmentedControl value={size ?? ''} onValueChange={v => pickSize(v as string)} aria-labelledby="size-label">
              {sizes.map(s => {
                const out = !madeToOrder && (product.stock[s as Size] ?? 0) === 0;
                return <SegmentedControlItem key={s} value={s} disabled={out} aria-label={out ? t('product.sizeSoldOut', {size: s}) : s}>{s}</SegmentedControlItem>;
              })}
            </SegmentedControl>
          </div>
          <div className="min-h-4">
            {sizeError && !size && <p role="alert" className="type-caption text-fail-text">{t('product.sizeError')}</p>}
            {size && !madeToOrder && <p className="type-caption text-text-2" role="status">{stock <= 2 && !product.stockSimulated ? t('product.lowStock', {stock, size}) : t('product.inStock', {size})}</p>}
          </div>
        </div>}

        {madeToOrder
          ? <div className="flex flex-wrap gap-2">
              <WhatsAppButton text={preorderText} label={t('product.poOrder')} onClick={orderMadeToOrder}/>
            </div>
          : soldOut
            ? <div className="flex flex-wrap gap-2">
                {product.preorder
                  ? <WhatsAppButton text={preorderText} label={t('product.preorder')}/>
                  : <WhatsAppButton text={t('product.notifyWa', {name: product.name, id: product.id})} label={t('product.notify')}/>}
              </div>
            : <div className="flex flex-wrap items-end gap-2">
                <Field className="w-32 pointer-coarse:w-40">
                  <FieldLabel>{t('product.quantity')}</FieldLabel>
                  <NumberInput size="lg" value={quantity} onValueChange={setQuantity} min={1} max={Math.max(1, stock)}/>
                </Field>
                <Button size="lg" className="flex-1" onClick={addToCart}>{t('product.addToCart')}</Button>
              </div>}

        <Button variant="secondary" className="w-full" onClick={() => openAssistant()}>
          <Icon icon={Sparkle}/>{t('chat.launcherProduct')}
        </Button>

        <ul aria-label={t('product.servicesAria')} className="flex flex-col gap-3">
          {services.map(s => <li key={s.text} className="flex items-center gap-2 type-body-sm text-text-2"><Icon icon={s.icon} size={16}/>{t(s.text)}</li>)}
        </ul>

        <div className="flex flex-col divide-y divide-line-faint border-y border-line-faint">
          <section aria-labelledby="detail" className="flex flex-col gap-3 py-5">
            <h2 id="detail" className="type-heading-sm text-text-1">{t('product.details')}</h2>
            {product.description && <p className="type-body-sm text-text-2">{product.description}</p>}
            <DataList>
              <DataListItem><DataListLabel>{t('product.category')}</DataListLabel><DataListValue>{labels.category[product.category]}</DataListValue></DataListItem>
              {product.technique && <DataListItem><DataListLabel>{t('product.technique')}</DataListLabel><DataListValue>{labels.technique[product.technique]}</DataListValue></DataListItem>}
              <DataListItem><DataListLabel>{t('product.material')}</DataListLabel><DataListValue>{product.material ?? t('product.materialUnknown')}</DataListValue></DataListItem>
              <DataListItem><DataListLabel>{t('product.colour')}</DataListLabel><DataListValue>{colours}</DataListValue></DataListItem>
              {product.sizeDetail && <DataListItem><DataListLabel>{t('product.size')}</DataListLabel><DataListValue>{product.sizeDetail}</DataListValue></DataListItem>}
              <DataListItem><DataListLabel>{t('product.suitableFor')}</DataListLabel><DataListValue>{product.occasions.map(o => labels.occasion[o]).join(', ')}</DataListValue></DataListItem>
              {product.priceFrom && product.variants && <DataListItem><DataListLabel>{t('product.variantPrices')}</DataListLabel><DataListValue>{product.variants.map(v => `${v.label} ${formatRupiah(v.price)}`).join(', ')}</DataListValue></DataListItem>}
            </DataList>
          </section>
          <section aria-labelledby="rawat" className="flex flex-col gap-2 py-5">
            <h2 id="rawat" className="type-heading-sm text-text-1">{t('product.care')}</h2>
            <p className="type-body-sm text-text-2">{locale === 'id' && product.care ? product.care : t('product.careGuide')}</p>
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

    {pairs.length > 0 && <section aria-labelledby="lengkapi" className="flex flex-col gap-4">
      <h2 id="lengkapi" className="type-heading text-text-1">{t('shop.completeLook')}</h2>
      <ProductGrid products={pairs} label={t('shop.completeLook')}/>
    </section>}

    <section aria-labelledby="serupa" className="flex flex-col gap-4">
      <h2 id="serupa" className="type-heading text-text-1">{soldOut ? t('product.similarSoldOut') : t('product.similar')}</h2>
      <ProductGrid products={related} label={t('product.similarAria')}/>
    </section>
  </div>;
}