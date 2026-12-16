import {formatRupiah} from '@/lib/format';
import {cn} from '@/lib/glaze/utils';

export function Price({price, size = 'default', muted = false, className}: {price: number; size?: 'sm' | 'default' | 'lg'; muted?: boolean; className?: string}) {
  const tone = muted ? 'text-text-2' : 'text-text-1';
  const type = size === 'lg' ? 'type-heading' : size === 'sm' ? (muted ? 'type-body-sm' : 'type-label') : 'type-label-lg';
  return <p className={cn('flex flex-wrap items-baseline gap-2 data', className)}>
    <span className={cn(type, tone)}>{formatRupiah(price)}</span>
  </p>;
}