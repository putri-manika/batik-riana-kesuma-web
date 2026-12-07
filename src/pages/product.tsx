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
import {categoryLabels, inStockSizes, occasionLabels, sizeOrder, techniqueLabels, totalStock, type Product, type Size} from '@/data/products';
import {useCart} from '@/lib/cart';
import {useCatalog} from '@/lib/catalog';
import {useDocumentTitle} from '@/lib/use-title';
import {PREORDER} from '@shared/pricing';
import {NotFoundPage} from './not-found';

const services = [
  {icon: Truck, text: 'Gratis ongkir untuk belanja minimal Rp 1.000.000'},
  {icon: Store, text: 'Bisa diambil di showroom Bintaro atau Solo'},
  {icon: Retry, text: 'Tukar ukuran dalam 7 hari'},
];

const viewLabels: Record<ProductImageView, string> = {
  full: 'Keseluruhan',
  motif: 'Detail motif',
  fabric: 'Detail kain',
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

  const pickSize = (nextSize: Size) => {
    setSize(nextSize);
    setSizeError(false);
    const maxStock = Math.max(1, product.stock[nextSize] ?? 1);
    setQuantity(q => Math.min(q ?? 1, maxStock));
  };

  const addToCart = () => {
    if (!size) {
      setSizeError(true);
      toast.warn('Pilih ukuran dulu sebelum menambah ke keranjang.');
      return;
    }
    const {added, max} = add(product.id, size, quantity ?? 1);
    if (added === 0) {
      toast.warn(`Jumlah ukuran ${size} di keranjang sudah mencapai batas stok (${max} potong).`);
      return;
    }
    toast.success(`${product.name} ukuran ${size} masuk keranjang.`, {action: {label: 'Lihat keranjang', onClick: () => navigate('/keranjang')}});
  };

  return <div className="mx-auto flex max-w-288 flex-col gap-12 px-4 pt-6">
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem><BreadcrumbLink render={<Link to="/"/>}>Beranda</BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator/>
        <BreadcrumbItem><BreadcrumbLink render={<Link to={`/katalog?kategori=${product.category}`}/>}>{categoryLabels[product.category]}</BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator/>
        <BreadcrumbItem><BreadcrumbPage>{product.name}</BreadcrumbPage></BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>

    <div className="grid gap-8 md:grid-cols-2">
      <div className="flex flex-col gap-3">
        <ProductImage
          label={`${viewLabels[view]} ${product.name}`}
          motif={product.motif}
          view={view}
          className="aspect-4/3 md:aspect-3/4"
        />
        <SegmentedControl
          size="sm"
          fill
          value={view}
          onValueChange={v => setView(v as ProductImageView)}
          aria-label="Tampilan foto"
        >
          <SegmentedControlItem value="full">{viewLabels.full}</SegmentedControlItem>
          <SegmentedControlItem value="motif">{viewLabels.motif}</SegmentedControlItem>
          <SegmentedControlItem value="fabric">{viewLabels.fabric}</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <ProductBadges product={product}/>
          <h1 className="type-title text-text-1">{product.name}</h1>
          <p className="type-body-sm text-text-2">{techniqueLabels[product.technique]}, motif {product.motif}, {product.origin}</p>
          <Rating rating={product.rating} reviews={product.reviews}/>
          <Price price={product.price} originalPrice={product.originalPrice} size="lg"/>
          <p className="max-w-measure type-body text-text-2">{product.description}</p>
        </div>

        <p className="type-body-sm text-text-2">Warna: <span className="text-text-1">{product.colours.join(', ')}</span></p>

        {soldOut
          ? <Alert status="warn">
              <AlertTitle>Stok habis untuk semua ukuran</AlertTitle>
              <AlertDescription>Bisa pre-order: {PREORDER.days}, {PREORDER.deposit}. Atau lihat produk serupa yang masih ada di bawah.</AlertDescription>
            </Alert>
          : <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <p id="size-label" className="type-label text-text-1">Ukuran</p>
                {!isOneSize && <SizeCheckDialog product={product} onPick={pickSize}/>}
              </div>
              <SegmentedControl value={size ?? ''} onValueChange={v => pickSize(v as Size)} aria-labelledby="size-label">
                {sizes.map(s => <SegmentedControlItem key={s} value={s} disabled={(product.stock[s] ?? 0) === 0} aria-label={(product.stock[s] ?? 0) === 0 ? `${s}, habis` : s}>{s}</SegmentedControlItem>)}
              </SegmentedControl>
              {sizeError && !size && <p role="alert" className="type-caption text-fail-text">Pilih ukuran dulu.</p>}
              {size && <p className="type-caption text-text-2" role="status">{stock <= 2 ? `Tinggal ${stock} potong ukuran ${size}.` : `Stok ukuran ${size} tersedia.`}</p>}
            </div>}

        {soldOut
          ? <div className="flex flex-wrap gap-2">
              <Button onClick={() => toast.success('Permintaan pre-order tercatat. Admin akan menghubungi kamu lewat WhatsApp.', {description: 'Ini prototipe, jadi belum ada pesan yang dikirim.'})}>Pre-order</Button>
              <Button variant="secondary" onClick={() => toast.success('Kami akan kabari saat produk ini tersedia lagi.')}>Kabari saat tersedia</Button>
            </div>
          : <div className="flex flex-wrap items-end gap-2">
              <Field className="w-32">
                <FieldLabel>Jumlah</FieldLabel>
                <NumberInput value={quantity} onValueChange={setQuantity} min={1} max={Math.max(1, stock)}/>
              </Field>
              <Button size="lg" className="flex-1" onClick={addToCart}>Tambah ke keranjang</Button>
            </div>}

        <ul aria-label="Layanan" className="flex flex-col gap-2">
          {services.map(s => <li key={s.text} className="flex items-center gap-2 type-body-sm text-text-2"><Icon icon={s.icon} size={16}/>{s.text}</li>)}
        </ul>

        <CollapsibleGroup>
          <Collapsible value="detail">
            <CollapsibleTrigger>Detail produk</CollapsibleTrigger>
            <CollapsibleContent>
              <DataList>
                <DataListItem><DataListLabel>Teknik</DataListLabel><DataListValue>{techniqueLabels[product.technique]}</DataListValue></DataListItem>
                <DataListItem><DataListLabel>Motif</DataListLabel><DataListValue>{product.motif}</DataListValue></DataListItem>
                <DataListItem><DataListLabel>Asal</DataListLabel><DataListValue>{product.origin}</DataListValue></DataListItem>
                <DataListItem><DataListLabel>Warna</DataListLabel><DataListValue>{product.colours.join(', ')}</DataListValue></DataListItem>
                <DataListItem><DataListLabel>Cocok untuk</DataListLabel><DataListValue>{product.occasions.map(o => occasionLabels[o]).join(', ')}</DataListValue></DataListItem>
              </DataList>
            </CollapsibleContent>
          </Collapsible>
          <Collapsible value="bahan">
            <CollapsibleTrigger>Bahan dan perawatan</CollapsibleTrigger>
            <CollapsibleContent><p className="type-body-sm text-text-2">{product.material} {product.care}</p></CollapsibleContent>
          </Collapsible>
          <Collapsible value="kirim">
            <CollapsibleTrigger>Pengiriman dan pengembalian</CollapsibleTrigger>
            <CollapsibleContent><p className="type-body-sm text-text-2">Dikirim dalam 1 sampai 2 hari kerja. Tukar ukuran atau retur dalam 7 hari selama label masih terpasang.</p></CollapsibleContent>
          </Collapsible>
        </CollapsibleGroup>
      </div>
    </div>

    <section aria-labelledby="serupa" className="flex flex-col gap-4">
      <h2 id="serupa" className="type-heading text-text-1">{soldOut ? 'Produk serupa yang masih tersedia' : 'Kamu mungkin juga suka'}</h2>
      <ProductGrid products={related} label="Produk serupa"/>
    </section>
  </div>;
}
