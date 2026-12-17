import {DataList, DataListItem, DataListLabel, DataListValue} from '@/components/glaze/ui/data-list';
import type {Order} from '@/lib/api';
import {formatRupiah} from '@/lib/format';
import {useLocale} from '@/lib/i18n/locale-context';
import {pickupName} from '@/lib/orders';

export function OrderDetails({order, status = false}: {order: Order; status?: boolean}) {
  const {t} = useLocale();
  return <DataList>
    {status && <DataListItem><DataListLabel>{t('orders.status')}</DataListLabel><DataListValue>{t(`orders.status.${order.status}`)}</DataListValue></DataListItem>}
    {order.items.map(i => <DataListItem key={`${i.productId}-${i.size}`}>
      <DataListLabel>{t('checkout.line', {name: i.name, size: i.size, quantity: i.quantity})}</DataListLabel>
      <DataListValue>{formatRupiah(i.lineTotal)}</DataListValue>
    </DataListItem>)}
    <DataListItem><DataListLabel>{t('checkout.delivery')}</DataListLabel><DataListValue>{order.shipping === 'ambil' ? t('checkout.pickup') : t('checkout.ship')}</DataListValue></DataListItem>
    {order.pickupLocation && <DataListItem><DataListLabel>{t('checkout.pickupLocation')}</DataListLabel><DataListValue>{pickupName(order)}</DataListValue></DataListItem>}
    <DataListItem><DataListLabel>{t('checkout.payment')}</DataListLabel><DataListValue>{order.payment === 'cod' ? t('checkout.cod') : t('checkout.transfer')}</DataListValue></DataListItem>
    <DataListItem><DataListLabel>{t('summary.shipping')}</DataListLabel><DataListValue>{order.shippingFee ? formatRupiah(order.shippingFee) : t('summary.free')}</DataListValue></DataListItem>
    <DataListItem><DataListLabel>{t('summary.total')}</DataListLabel><DataListValue>{formatRupiah(order.total)}</DataListValue></DataListItem>
  </DataList>;
}
