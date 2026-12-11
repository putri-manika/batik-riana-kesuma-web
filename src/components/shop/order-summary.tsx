import type {ReactNode} from 'react';
import {Card, CardContent, CardFooter, CardHeader, CardTitle} from '@/components/glaze/ui/card';
import {DataList, DataListItem, DataListLabel, DataListValue} from '@/components/glaze/ui/data-list';
import {useCart} from '@/lib/cart';
import {formatRupiah} from '@/lib/format';
import {useLocale} from '@/lib/i18n/locale-context';
import {FREE_SHIPPING_MIN, shippingFor} from '@shared/pricing';

export function OrderSummary({pickup = false, showItems = false, footer}: {pickup?: boolean; showItems?: boolean; footer?: ReactNode}) {
  const {t} = useLocale();
  const {rows, subtotal, count} = useCart();
  const shipping = shippingFor(subtotal, pickup);
  return <Card role="group" aria-labelledby="ringkasan">
    <CardHeader><CardTitle id="ringkasan">{t('summary.title')}</CardTitle></CardHeader>
    <CardContent>
      <DataList>
        {showItems && rows.map(r => <DataListItem key={`${r.productId}-${r.size}`}>
          <DataListLabel>{t('summary.line', {name: r.product.name, size: r.size, quantity: r.quantity})}</DataListLabel>
          <DataListValue>{formatRupiah(r.lineTotal)}</DataListValue>
        </DataListItem>)}
        <DataListItem><DataListLabel>{t('summary.subtotal', {count})}</DataListLabel><DataListValue>{formatRupiah(subtotal)}</DataListValue></DataListItem>
        <DataListItem><DataListLabel>{t('summary.shipping')}</DataListLabel><DataListValue>{shipping === 0 ? t('summary.free') : formatRupiah(shipping)}</DataListValue></DataListItem>
        <DataListItem><DataListLabel>{t('summary.total')}</DataListLabel><DataListValue>{formatRupiah(subtotal + shipping)}</DataListValue></DataListItem>
      </DataList>
      {!pickup && subtotal < FREE_SHIPPING_MIN && <p className="type-caption text-text-2">{t('summary.addForFree', {amount: formatRupiah(FREE_SHIPPING_MIN - subtotal)})}</p>}
    </CardContent>
    {footer && <CardFooter>{footer}</CardFooter>}
  </Card>;
}