import {Heart, Icon} from '@/components/glaze/icon';
import {Button} from '@/components/glaze/ui/button';
import type {Product} from '@/data/products';
import {useLocale} from '@/lib/i18n/locale-context';
import {toggleWishlist, useWishlist} from '@/lib/wishlist';

export function WishlistButton({product, size = 'icon-sm', className}: {product: Product; size?: 'icon-sm' | 'icon-lg'; className?: string}) {
  const {t} = useLocale();
  const saved = useWishlist().includes(product.id);
  return <Button
    variant="secondary"
    size={size}
    aria-pressed={saved}
    aria-label={t('wishlist.toggle', {name: product.name})}
    onClick={() => toggleWishlist(product.id)}
    className={className}
  >
    <Icon icon={Heart} fill={saved ? 'currentColor' : 'none'}/>
  </Button>;
}
