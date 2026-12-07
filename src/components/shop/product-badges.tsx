import {Badge} from '@/components/glaze/ui/badge';
import {discountPercent, totalStock, type Product} from '@/data/products';

export function ProductBadges({product}: {product: Product}) {
  const off = discountPercent(product);
  const soldOut = totalStock(product) === 0;
  if (!soldOut && !off && !product.isNew) return null;
  return <div className="flex flex-wrap gap-1">
    {soldOut && <Badge variant="fail">Stok habis</Badge>}
    {!soldOut && off > 0 && <Badge variant="neutral">Hemat {off}%</Badge>}
    {!soldOut && product.isNew && <Badge variant="outline">Baru</Badge>}
  </div>;
}
