import type {PosSale} from '@shared/pos';
import {Alert, AlertDescription, AlertTitle} from '@/components/glaze/ui/alert';
import {Badge} from '@/components/glaze/ui/badge';
import {DataList, DataListItem, DataListLabel, DataListValue} from '@/components/glaze/ui/data-list';
import {Status} from '@/components/glaze/ui/status';
import {formatRupiah} from '@/lib/format';
import {useLocale} from '@/lib/i18n/locale-context';
import {paymentMethodLabel} from '@/lib/pos-receipt';

export function ReceiptView({sale}: {sale: PosSale}) {
  const {t, locale} = useLocale();
  const dateText = new Date(sale.createdAt).toLocaleString(locale === 'en' ? 'en-US' : 'id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const isWalkIn = !sale.customer.name || sale.customer.name === 'Tamu showroom';
  const customerLabel = isWalkIn ? t('pos.walkInGuest') : sale.customer.name;

  return <div className="pos-receipt-paper flex flex-col gap-4">
    <div className="flex flex-col items-center gap-1 border-b border-line pb-3 text-center">
      <p className="type-heading-sm text-text-1">{t('brand')}</p>
      {sale.showroom && <p className="type-caption text-text-2">{sale.showroom}</p>}
      <p className="type-caption text-text-2 data">{dateText}</p>
      <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
        <span className="type-code-sm text-text-1">{sale.id}</span>
        {sale.status === 'void' && <Status status="fail" size="sm">{t('pos.statusVoid')}</Status>}
        {sale.status === 'test' && <Status status="waiting" size="sm">{t('pos.statusTest')}</Status>}
      </div>
    </div>

    {sale.status === 'void' && <Alert status="fail">
      <AlertTitle>{t('pos.statusVoid')}</AlertTitle>
      {sale.voidReason && <AlertDescription>{sale.voidReason}</AlertDescription>}
    </Alert>}

    <DataList variant="plain">
      {sale.cashierName && <DataListItem>
        <DataListLabel>{t('pos.receiptCashier')}</DataListLabel>
        <DataListValue>{sale.cashierName}</DataListValue>
      </DataListItem>}
      <DataListItem>
        <DataListLabel>{t('pos.receiptCustomer')}</DataListLabel>
        <DataListValue>{sale.customer.phone ? `${customerLabel} (${sale.customer.phone})` : customerLabel}</DataListValue>
      </DataListItem>
      {sale.note && <DataListItem>
        <DataListLabel>{t('pos.orderNote')}</DataListLabel>
        <DataListValue>{sale.note}</DataListValue>
      </DataListItem>}
    </DataList>

    <ul className="flex flex-col divide-y divide-line-faint border-y border-line">
      {sale.items.map(item => <li key={`${item.productId}-${item.size}`} className="flex items-start justify-between gap-3 py-2">
        <div className="min-w-0 flex-1">
          <p className="type-body-sm text-text-1">{item.name}</p>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
            <Badge size="sm">{item.size}</Badge>
            <span className="type-caption text-text-2 data">{item.quantity} x {formatRupiah(item.price)}</span>
          </div>
        </div>
        <span className="shrink-0 type-label-sm text-text-1 data">{formatRupiah(item.lineTotal)}</span>
      </li>)}
    </ul>

    <DataList variant="plain">
      {(sale.discount > 0 || sale.shippingFee > 0) && <DataListItem>
        <DataListLabel>{t('pos.subtotal')}</DataListLabel>
        <DataListValue>{formatRupiah(sale.subtotal)}</DataListValue>
      </DataListItem>}
      {sale.discount > 0 && <DataListItem>
        <DataListLabel>{sale.discountReason ? `${t('pos.discount')} (${sale.discountReason})` : t('pos.discount')}</DataListLabel>
        <DataListValue className="text-ok-text">-{formatRupiah(sale.discount)}</DataListValue>
      </DataListItem>}
      {sale.shippingFee > 0 && <DataListItem>
        <DataListLabel>{t('summary.shipping')}</DataListLabel>
        <DataListValue>{formatRupiah(sale.shippingFee)}</DataListValue>
      </DataListItem>}
      <DataListItem>
        <DataListLabel className="type-label text-text-1">{t('pos.total')}</DataListLabel>
        <DataListValue className="type-label-lg text-text-1">{formatRupiah(sale.total)}</DataListValue>
      </DataListItem>
      <DataListItem>
        <DataListLabel>{t('pos.receiptPayment')}</DataListLabel>
        <DataListValue>{sale.paymentRef ? `${paymentMethodLabel(sale.payment, t)} (${sale.paymentRef})` : paymentMethodLabel(sale.payment, t)}</DataListValue>
      </DataListItem>
      {sale.payment === 'cash' && sale.amountTendered !== null && sale.changeDue !== null && <>
        <DataListItem>
          <DataListLabel>{t('pos.cashReceived')}</DataListLabel>
          <DataListValue>{formatRupiah(sale.amountTendered)}</DataListValue>
        </DataListItem>
        <DataListItem>
          <DataListLabel>{t('pos.changeDue')}</DataListLabel>
          <DataListValue className="text-ok-text">{formatRupiah(sale.changeDue)}</DataListValue>
        </DataListItem>
      </>}
    </DataList>

    <p className="border-t border-line-faint pt-3 text-center type-caption text-text-2">{t('pos.receiptCare')}</p>
  </div>;
}
