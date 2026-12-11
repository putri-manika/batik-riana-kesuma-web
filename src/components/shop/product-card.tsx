import {Card, CardContent, CardLink, CardTitle} from '@/components/glaze/ui/card';
import type {Product} from '@/data/products';
import {useLocale} from '@/lib/i18n/locale-context';
import {useLabels} from '@/lib/i18n/use-labels';
import {useNavLink} from '@/lib/use-nav-link';
import {Price} from './price';
import {ProductBadges} from './product-badges';
import {ProductImage} from './product-image';
import {Rating} from './rating';

export function ProductCard({product}: {product: Product}) {
  const link = useNavLink();
  const {t} = useLocale();
  const labels = useLabels();
  return <Card className="w-full">
    <CardContent className="flex-1 gap-2">
      <ProductImage label={t('shop.photoOf', {name: product.name})} motif={product.motif}/>
      <ProductBadges product={product}/>
      <CardTitle><CardLink {...link(`/produk/${product.id}`)}>{product.name}</CardLink></CardTitle>
      <p className="type-caption text-text-2">{labels.technique[product.technique]}, {product.motif}</p>
      <Rating rating={product.rating} reviews={product.reviews}/>
      <Price price={product.price} originalPrice={product.originalPrice} className="mt-auto pt-1"/>
    </CardContent>
  </Card>;
}

export function ProductGrid({products, label}: {products: Product[]; label: string}) {
  return <ul aria-label={label} className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
    {products.map(p => <li key={p.id} className="flex"><ProductCard product={p}/></li>)}
  </ul>;
}