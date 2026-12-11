import {Badge} from '@/components/glaze/ui/badge';
import {discountPercent, totalStock, type Product} from '@/data/products';
import {useLocale} from '@/lib/i18n/locale-context';

export function ProductBadges({product}: {product: Product}) {
  const {t} = useLocale();
  const off = discountPercent(product);
  const soldOut = totalStock(product) === 0;
  if (!soldOut && !off && !product.isNew) return null;
  return <div className="flex flex-wrap gap-1">
    {soldOut && <Badge variant="fail">{t('shop.soldOut')}</Badge>}
    {!soldOut && off > 0 && <Badge variant="neutral">{t('shop.save', {percent: off})}</Badge>}
    {!soldOut && product.isNew && <Badge variant="outline">{t('shop.new')}</Badge>}
  </div>;
}