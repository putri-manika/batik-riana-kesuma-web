import {useState} from 'react';
import {Link, useNavigate, useParams} from 'react-router';
import {Icon, Retry, Store, Truck} from '@/components/glaze/icon';
import {Alert, AlertDescription, AlertTitle} from '@/components/glaze/ui/alert';
import {Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator} from '@/components/glaze/ui/breadcrumb';
import {Button} from '@/components/glaze/ui/button';
import {Collapsible, CollapsibleContent, CollapsibleGroup, CollapsibleTrigger} from '@/components/glaze/ui/collapsible';
import {DataList, DataListItem, DataListLabel, DataListValue} from '@/components/glaze/ui/data-list';
import {Field, FieldLabel} from '@/components/glaze/ui/field';
import {NumberInput} from '@/components/glaze/ui/number-input';
import {SegmentedControl, SegmentedControlItem} from '@/components/glaze/ui/segmented-control';
import {toast} from '@/components/glaze/ui/toast';
import {Price} from '@/components/shop/price';
import {ProductBadges} from '@/components/shop/product-badges';
import {ProductGrid} from '@/components/shop/product-card';
import {ProductImage, type ProductImageView} from '@/components/shop/product-image';
import {Rating} from '@/components/shop/rating';
import {SizeCheckDialog} from '@/components/shop/size-check-dialog';
import {inStockSizes, sizeOrder, totalStock, type Product, type Size} from '@/data/products';
import {useCart} from '@/lib/cart';
import {useCatalog} from '@/lib/catalog';
import {useLocale} from '@/lib/i18n/locale-context';
import type {MessageKey} from '@/lib/i18n/messages';
import {useLabels} from '@/lib/i18n/use-labels';
import {useDocumentTitle} from '@/lib/use-title';
import {NotFoundPage} from './not-found';

const services = [
  {icon: Truck, text: 'product.service1'},
  {icon: Store, text: 'product.service2'},
  {icon: Retry, text: 'product.service3'},
] as const;

const viewKeys: Record<ProductImageView, MessageKey> = {
  full: 'product.viewFull',
  motif: 'product.viewMotif',
  fabric: 'product.viewFabric',
};

export function ProductPage() {
  const {id = ''} = useParams();
  const {findProduct, status} = useCatalog();
  const product = findProduct(id);
  useDocumentTitle(product?.name);
  if (!product) return status === 'loading' ? null : <NotFoundPage/>;
  return <ProductView key={product.id} product={product}/>;
}

function ProductView({product}: {product: Product}) {
  const {t} = useLocale();
  const labels = useLabels();
  const {add} = useCart();
  const navigate = useNavigate();
  const sizes = sizeOrder.filter(s => s in product.stock);
  const available = inStockSizes(product);
  const soldOut = totalStock(product) === 0;
  const isOneSize = sizes.length === 1 && sizes[0] === 'All size';
  const [size, setSize] = useState<Size | null>(available.length === 1 ? available[0] : null);
  const [sizeError, setSizeError] = useState(false);
  const [quantity, setQuantity] = useState<number | null>(1);
  const [view, setView] = useState<ProductImageView>('full');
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
      return;
    }
    const {added, max} = add(product.id, size, quantity ?? 1);
    if (added === 0) {
      toast.warn(t('product.stockLimit', {size, max}));
      return;
    }
    toast.success(t('product.added', {name: product.name, size}), {action: {label: t('product.viewCart'), onClick: () => navigate('/keranjang')}});
  };

  return <div className="mx-auto flex max-w-288 flex-col gap-12 px-4 pt-6">
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem><BreadcrumbLink render={<Link to="/"/>}>{t('nav.home')}</BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator/>
        <BreadcrumbItem><BreadcrumbLink render={<Link to={`/katalog?kategori=${product.category}`}/>}>{labels.category[product.category]}</BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator/>
        <BreadcrumbItem><BreadcrumbPage>{product.name}</BreadcrumbPage></BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>

    <div className="grid gap-8 md:grid-cols-2">
      <div className="flex flex-col gap-3">
        <ProductImage
          label={`${t(viewKeys[view])} ${product.name}`}
          motif={product.motif}
          view={view}
          className="aspect-4/3 md:aspect-3/4"
        />
        <SegmentedControl
          size="sm"
          fill
          value={view}
          onValueChange={v => setView(v as ProductImageView)}
          aria-label={t('product.viewAria')}
        >
          <SegmentedControlItem value="full">{t('product.viewFull')}</SegmentedControlItem>
          <SegmentedControlItem value="motif">{t('product.viewMotif')}</SegmentedControlItem>
          <SegmentedControlItem value="fabric">{t('product.viewFabric')}</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <ProductBadges product={product}/>
          <h1 className="type-title text-text-1">{product.name}</h1>
          <p className="type-body-sm text-text-2">{t('product.subtitle', {technique: labels.technique[product.technique], motif: product.motif, origin: product.origin})}</p>
          <Rating rating={product.rating} reviews={product.reviews}/>
          <Price price={product.price} originalPrice={product.originalPrice} size="lg"/>
          <p className="max-w-measure type-body text-text-2">{product.description}</p>
        </div>

        <p className="type-body-sm text-text-2">{t('product.colour')}: <span className="text-text-1">{colours}</span></p>

        {soldOut
          ? <Alert status="warn">
              <AlertTitle>{t('product.soldOutTitle')}</AlertTitle>
              <AlertDescription>{t('product.preorderInfo', {days: t('preorder.days'), deposit: t('preorder.deposit')})}</AlertDescription>
            </Alert>
          : <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <p id="size-label" className="type-label text-text-1">{t('product.size')}</p>
                {!isOneSize && <SizeCheckDialog product={product} onPick={pickSize}/>}
              </div>
              <SegmentedControl value={size ?? ''} onValueChange={v => pickSize(v as Size)} aria-labelledby="size-label">
                {sizes.map(s => <SegmentedControlItem key={s} value={s} disabled={(product.stock[s] ?? 0) === 0} aria-label={(product.stock[s] ?? 0) === 0 ? t('product.sizeSoldOut', {size: s}) : s}>{s}</SegmentedControlItem>)}
              </SegmentedControl>
              {sizeError && !size && <p role="alert" className="type-caption text-fail-text">{t('product.sizeError')}</p>}
              {size && <p className="type-caption text-text-2" role="status">{stock <= 2 ? t('product.lowStock', {stock, size}) : t('product.inStock', {size})}</p>}
            </div>}

        {soldOut
          ? <div className="flex flex-wrap gap-2">
              <Button onClick={() => toast.success(t('product.preorderToast'), {description: t('product.preorderToastNote')})}>{t('product.preorder')}</Button>
              <Button variant="secondary" onClick={() => toast.success(t('product.notifyToast'))}>{t('product.notify')}</Button>
            </div>
          : <div className="flex flex-wrap items-end gap-2">
              <Field className="w-32">
                <FieldLabel>{t('product.quantity')}</FieldLabel>
                <NumberInput value={quantity} onValueChange={setQuantity} min={1} max={Math.max(1, stock)}/>
              </Field>
              <Button size="lg" className="flex-1" onClick={addToCart}>{t('product.addToCart')}</Button>
            </div>}

        <ul aria-label={t('product.servicesAria')} className="flex flex-col gap-2">
          {services.map(s => <li key={s.text} className="flex items-center gap-2 type-body-sm text-text-2"><Icon icon={s.icon} size={16}/>{t(s.text)}</li>)}
        </ul>

        <CollapsibleGroup>
          <Collapsible value="detail">
            <CollapsibleTrigger>{t('product.details')}</CollapsibleTrigger>
            <CollapsibleContent>
              <DataList>
                <DataListItem><DataListLabel>{t('product.technique')}</DataListLabel><DataListValue>{labels.technique[product.technique]}</DataListValue></DataListItem>
                <DataListItem><DataListLabel>{t('product.motif')}</DataListLabel><DataListValue>{product.motif}</DataListValue></DataListItem>
                <DataListItem><DataListLabel>{t('product.origin')}</DataListLabel><DataListValue>{product.origin}</DataListValue></DataListItem>
                <DataListItem><DataListLabel>{t('product.colour')}</DataListLabel><DataListValue>{colours}</DataListValue></DataListItem>
                <DataListItem><DataListLabel>{t('product.suitableFor')}</DataListLabel><DataListValue>{product.occasions.map(o => labels.occasion[o]).join(', ')}</DataListValue></DataListItem>
              </DataList>
            </CollapsibleContent>
          </Collapsible>
          <Collapsible value="bahan">
            <CollapsibleTrigger>{t('product.materialCare')}</CollapsibleTrigger>
            <CollapsibleContent><p className="type-body-sm text-text-2">{product.material} {product.care}</p></CollapsibleContent>
          </Collapsible>
          <Collapsible value="kirim">
            <CollapsibleTrigger>{t('product.shipping')}</CollapsibleTrigger>
            <CollapsibleContent><p className="type-body-sm text-text-2">{t('product.shippingText')}</p></CollapsibleContent>
          </Collapsible>
        </CollapsibleGroup>
      </div>
    </div>

    <section aria-labelledby="serupa" className="flex flex-col gap-4">
      <h2 id="serupa" className="type-heading text-text-1">{soldOut ? t('product.similarSoldOut') : t('product.similar')}</h2>
      <ProductGrid products={related} label={t('product.similarAria')}/>
    </section>
  </div>;
}