import {formatPosReceiptText, type OrderPaymentMethod, type PosSale} from '@shared/pos';
import type {useLocale} from '@/lib/i18n/locale-context';

export function paymentMethodLabel(method: OrderPaymentMethod, t: ReturnType<typeof useLocale>['t']): string {
  switch (method) {
    case 'cash': return t('pos.paymentCash');
    case 'qris': return t('pos.paymentQris');
    case 'card': return t('pos.paymentCard');
    case 'transfer': return t('pos.paymentTransfer');
    case 'cod': return t('checkout.cod');
  }
}

export function posReceiptWhatsappUrl(sale: PosSale): string {
  const text = encodeURIComponent(formatPosReceiptText(sale));
  const rawPhone = sale.customer.phone?.replace(/\D/g, '') ?? '';
  const phone = rawPhone.startsWith('0') ? `62${rawPhone.slice(1)}` : rawPhone;
  return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
}
