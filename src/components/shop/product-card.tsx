import {useMatch} from 'react-router';
import type {Product} from '@/data/products';
import {useLocale} from '@/lib/i18n/locale-context';
import {useLabels} from '@/lib/i18n/use-labels';
import {useNavLink} from '@/lib/use-nav-link';
import {Price} from './price';
import {ProductBadges} from './product-badges';
import {ProductImage} from './product-image';

export function ProductCard({product}: {product: Product}) {
  const link = useNavLink();
  const {t} = useLocale();
  const labels = useLabels();
  const onProductPage = useMatch('/produk/:id') !== null;
  return <article className="group relative flex w-full flex-col gap-3">
    <div className="relative">
      <div data-product-photo={product.id}>
        <ProductImage id={product.id} label={t('shop.photoOf', {name: product.name})} motif={product.name}/>
      </div>
      <ProductBadges product={product} className="absolute start-2 top-2"/>
    </div>
    <div className="flex flex-col gap-1">
      <h3 className="line-clamp-2 min-h-12 type-body text-text-1">
        <a
          {...link(`/produk/${product.id}`, onProductPage ? undefined : {
            viewTransition: true,
            before: e => {
              const frame = e.currentTarget.closest('article')?.querySelector<HTMLElement>('[data-product-photo]');
              if (frame) frame.style.viewTransitionName = 'product-photo';
            },
          })}
          data-control=""
          className='after:absolute after:inset-0 after:rounded-panel after:content-[""] hover:underline hover:decoration-1 hover:underline-offset-2'
        >{product.name}</a>
      </h3>
      <p className="type-caption text-text-3">{[labels.category[product.category], product.technique && labels.technique[product.technique]].filter(Boolean).join(' · ')}</p>
      <Price price={product.price} className="pt-1"/>
    </div>
  </article>;
}

export function ProductGrid({products, label}: {products: Product[]; label: string}) {
  return <ul aria-label={label} className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-6 md:gap-y-12 lg:grid-cols-4">
    {products.map(p => <li key={p.id} className="flex"><ProductCard product={p}/></li>)}
  </ul>;
}
