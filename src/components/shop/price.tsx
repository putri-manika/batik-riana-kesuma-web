import {formatRupiah} from '@/lib/format';
import {cn} from '@/lib/glaze/utils';

export function Price({price, originalPrice, size = 'default', className}: {price: number; originalPrice?: number; size?: 'default' | 'lg'; className?: string}) {
  return <p className={cn('flex flex-wrap items-baseline gap-2 data', className)}>
    <span className={size === 'lg' ? 'type-heading text-text-1' : 'type-label text-text-1'}>{formatRupiah(price)}</span>
    {originalPrice && <s className="type-caption text-text-3"><span className="sr-only">Harga sebelumnya </span>{formatRupiah(originalPrice)}</s>}
  </p>;
}
