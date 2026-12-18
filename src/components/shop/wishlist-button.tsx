import {Heart, Icon} from '@/components/glaze/icon';
import {Button} from '@/components/glaze/ui/button';
import type {Product} from '@/data/products';
import {cn} from '@/lib/glaze/utils';
import {useLocale} from '@/lib/i18n/locale-context';
import {toggleWishlist, useWishlist} from '@/lib/wishlist';

export function WishlistButton({
  product,
  size = 'icon-sm',
  className,
  onToggle,
}: {
  product: Product;
  size?: 'icon-sm' | 'icon-lg';
  className?: string;
  onToggle?: (saved: boolean, button: HTMLButtonElement) => void;
}) {
  const {t} = useLocale();
  const saved = useWishlist().includes(product.id);
  return <Button
    variant="secondary"
    size={size}
    aria-pressed={saved}
    aria-label={t('wishlist.toggle', {name: product.name})}
    onClick={e => {
      e.stopPropagation();
      if (onToggle) {
        onToggle(!saved, e.currentTarget);
      } else {
        toggleWishlist(product.id);
      }
    }}
    className={cn('wishlist-btn', className)}
  >
    <span className="wishlist-heart" data-saved={saved || undefined}>
      <Icon icon={Heart} fill="none"/>
      <Icon icon={Heart} fill="currentColor" className="wishlist-heart-fill"/>
    </span>
  </Button>;
}
