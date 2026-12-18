import {useMatch} from 'react-router';
import type {Product} from '@/data/products';
import {cn} from '@/lib/glaze/utils';
import {useLocale} from '@/lib/i18n/locale-context';
import {useLabels} from '@/lib/i18n/use-labels';
import {useNavLink} from '@/lib/use-nav-link';
import {Price} from './price';
import {ProductBadges} from './product-badges';
import {ProductImage} from './product-image';
import {WishlistButton} from './wishlist-button';

export function ProductCard({
  product,
  priority,
  onWishlistToggle,
}: {
  product: Product;
  priority?: boolean;
  onWishlistToggle?: (product: Product, saved: boolean, button: HTMLButtonElement) => void;
}) {
  const link = useNavLink();
  const {t} = useLocale();
  const labels = useLabels();
  const onProductPage = useMatch('/produk/:id') !== null;
  const meta = [labels.category[product.category], product.technique && labels.technique[product.technique]].filter(Boolean).join(' · ');
  return <article className="group relative flex w-full flex-col gap-2.5">
    <div className="relative">
      <div data-product-photo={product.id}>
        <ProductImage id={product.id} label={t('shop.photoOf', {name: product.name})} motif={product.name} priority={priority}/>
      </div>
      <ProductBadges product={product} className="absolute start-2 top-2"/>
      <WishlistButton
        product={product}
        onToggle={onWishlistToggle ? (saved, button) => onWishlistToggle(product, saved, button) : undefined}
        className="absolute end-2 top-2 z-(--z-raised)"
      />
    </div>
    <div className="flex flex-1 flex-col gap-1">
      <h3 className="line-clamp-2 type-label text-text-1">
        <a
          {...link(`/produk/${product.id}`, onProductPage ? undefined : {
            viewTransition: true,
            before: e => {
              const frame = e.currentTarget.closest('article')?.querySelector<HTMLElement>('[data-product-photo]');
              if (frame) frame.style.viewTransitionName = 'product-photo';
            },
          })}
          data-control=""
          className='after:absolute after:inset-0 after:rounded-panel after:content-[""] pointer-fine:group-hover:underline pointer-fine:group-hover:decoration-line-strong pointer-fine:group-hover:underline-offset-2'
        >{product.name}</a>
      </h3>
      <p className="truncate type-caption text-text-2">{meta}</p>
      <Price price={product.priceFrom ?? product.price} prefix={product.priceFrom ? t('shop.from') : undefined} size="sm" className="mt-auto pt-1"/>
    </div>
  </article>;
}

export function ProductGrid({
  products,
  label,
  priority,
  onWishlistToggle,
  itemClassName,
}: {
  products: Product[];
  label: string;
  priority?: boolean;
  onWishlistToggle?: (product: Product, saved: boolean, button: HTMLButtonElement) => void;
  itemClassName?: string;
}) {
  return <ul aria-label={label} className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 md:gap-x-5 md:gap-y-9 lg:grid-cols-4">
    {products.map((p, i) => <li key={p.id} className={cn('flex', i >= (priority ? 4 : 0) && 'product-cell-offscreen', itemClassName)}><ProductCard product={p} priority={priority && i < 2} onWishlistToggle={onWishlistToggle}/></li>)}
  </ul>;
}
