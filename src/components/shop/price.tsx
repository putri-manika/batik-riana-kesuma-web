import {formatRupiah} from '@/lib/format';
import {cn} from '@/lib/glaze/utils';

export function Price({price, size = 'default', className}: {price: number; size?: 'default' | 'lg'; className?: string}) {
  return <p className={cn('flex flex-wrap items-baseline gap-2 data', className)}>
    <span className={size === 'lg' ? 'type-heading text-text-1' : 'type-label-lg text-text-1'}>{formatRupiah(price)}</span>
  </p>;
}