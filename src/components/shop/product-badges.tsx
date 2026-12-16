import {Badge} from '@/components/glaze/ui/badge';
import {cn} from '@/lib/glaze/utils';
import {totalStock, type Product} from '@/data/products';
import {useLocale} from '@/lib/i18n/locale-context';

export function ProductBadges({product, className}: {product: Product; className?: string}) {
  const {t} = useLocale();
  const madeToOrder = product.sizeMode === 'request_po';
  if (!madeToOrder && totalStock(product) > 0) return null;
  return <div className={cn('flex flex-wrap gap-1', className)}>
    {madeToOrder || product.preorder ? <Badge variant="neutral">{t('shop.preorder')}</Badge> : <Badge variant="fail">{t('shop.soldOut')}</Badge>}
  </div>;
}