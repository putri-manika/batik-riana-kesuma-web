import type {ReactNode} from 'react';
import {Card, CardContent, CardFooter, CardHeader, CardTitle} from '@/components/glaze/ui/card';
import {DataList, DataListItem, DataListLabel, DataListValue} from '@/components/glaze/ui/data-list';
import {useCart} from '@/lib/cart';
import {formatRupiah} from '@/lib/format';
import {FREE_SHIPPING_MIN, shippingFor} from '@shared/pricing';

export function OrderSummary({pickup = false, showItems = false, footer}: {pickup?: boolean; showItems?: boolean; footer?: ReactNode}) {
  const {rows, subtotal, count} = useCart();
  const shipping = shippingFor(subtotal, pickup);
  return <Card role="group" aria-labelledby="ringkasan">
    <CardHeader><CardTitle id="ringkasan">Ringkasan belanja</CardTitle></CardHeader>
    <CardContent>
      <DataList>
        {showItems && rows.map(r => <DataListItem key={`${r.productId}-${r.size}`}>
          <DataListLabel>{r.product.name} ({r.size}, {r.quantity} pcs)</DataListLabel>
          <DataListValue>{formatRupiah(r.lineTotal)}</DataListValue>
        </DataListItem>)}
        <DataListItem><DataListLabel>Subtotal ({count} barang)</DataListLabel><DataListValue>{formatRupiah(subtotal)}</DataListValue></DataListItem>
        <DataListItem><DataListLabel>Ongkir</DataListLabel><DataListValue>{shipping === 0 ? 'Gratis' : formatRupiah(shipping)}</DataListValue></DataListItem>
        <DataListItem><DataListLabel>Total</DataListLabel><DataListValue>{formatRupiah(subtotal + shipping)}</DataListValue></DataListItem>
      </DataList>
      {!pickup && subtotal < FREE_SHIPPING_MIN && <p className="type-caption text-text-2">Tambah {formatRupiah(FREE_SHIPPING_MIN - subtotal)} lagi untuk gratis ongkir.</p>}
    </CardContent>
    {footer && <CardFooter>{footer}</CardFooter>}
  </Card>;
}
