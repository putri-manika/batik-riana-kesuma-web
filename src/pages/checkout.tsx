import {useState} from 'react';
import {Link} from 'react-router';
import {Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator} from '@/components/glaze/ui/breadcrumb';
import {Button} from '@/components/glaze/ui/button';
import {Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle} from '@/components/glaze/ui/card';
import {CopyButton} from '@/components/glaze/ui/copy-button';
import {DataList, DataListItem, DataListLabel, DataListValue} from '@/components/glaze/ui/data-list';
import {Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet, Form, FormActions, FormStatus, LabelHint} from '@/components/glaze/ui/field';
import {Input} from '@/components/glaze/ui/input';
import {RadioGroup, RadioGroupOption} from '@/components/glaze/ui/radio-group';
import {Textarea} from '@/components/glaze/ui/textarea';
import {OrderSummary} from '@/components/shop/order-summary';
import {ApiError, placeTestOrder, type CheckoutPayload, type Order} from '@/lib/api';
import {useCart} from '@/lib/cart';
import {useCatalog} from '@/lib/catalog';
import {formatRupiah} from '@/lib/format';
import {useDocumentTitle} from '@/lib/use-title';
import {CartPage} from './cart';

const requiredMin = (emptyMsg: string, min: number, shortMsg: string) => (value: unknown) => {
  const s = typeof value === 'string' ? value.trim() : '';
  if (!s) return emptyMsg;
  if (s.length < min) return shortMsg;
  return null;
};

const validateEmail = (value: unknown) => {
  const s = typeof value === 'string' ? value.trim() : '';
  if (!s) return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? null : 'Format email belum benar.';
};

export function CheckoutPage() {
  useDocumentTitle('Checkout');
  const {rows, clear} = useCart();
  const {findProduct, refresh} = useCatalog();
  const [shipping, setShipping] = useState<CheckoutPayload['shipping']>('kirim');
  const [payment, setPayment] = useState<CheckoutPayload['payment']>('transfer');
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [order, setOrder] = useState<Order | null>(null);

  if (order) return <div className="mx-auto max-w-xl px-4 py-16">
    <Card role="group" aria-labelledby="sukses">
      <CardHeader>
        <CardTitle id="sukses">Pesanan uji coba {order.id} tercatat</CardTitle>
        <CardAction>
          <CopyButton value={order.id} label="Salin nomor pesanan"/>
        </CardAction>
        <CardDescription>
          Ini checkout uji coba, jadi tidak ada tagihan dan barang tidak dikirim.
          {order.local && ' Server belum terhubung, jadi pesanan ini hanya tersimpan di perangkatmu.'}
        </CardDescription>
      </CardHeader>
      <CardContent><DataList>
        {order.items.map(i => <DataListItem key={`${i.productId}-${i.size}`}>
          <DataListLabel>{i.name}, {i.size}, {i.quantity} pcs</DataListLabel>
          <DataListValue>{formatRupiah(i.lineTotal)}</DataListValue>
        </DataListItem>)}
        <DataListItem><DataListLabel>Pengiriman</DataListLabel><DataListValue>{order.shipping === 'ambil' ? 'Ambil di showroom' : 'Kirim ke alamat'}</DataListValue></DataListItem>
        <DataListItem><DataListLabel>Pembayaran</DataListLabel><DataListValue>{order.payment === 'cod' ? 'Bayar di tempat' : 'Transfer bank'}</DataListValue></DataListItem>
        <DataListItem><DataListLabel>Ongkir</DataListLabel><DataListValue>{order.shippingFee ? formatRupiah(order.shippingFee) : 'Gratis'}</DataListValue></DataListItem>
        <DataListItem><DataListLabel>Total</DataListLabel><DataListValue>{formatRupiah(order.total)}</DataListValue></DataListItem>
      </DataList></CardContent>
      <CardFooter><Button render={<Link to="/katalog"/>} nativeButton={false} size="sm">Kembali ke katalog</Button></CardFooter>
    </Card>
  </div>;

  if (!rows.length) return <CartPage/>;

  const submit = async (values: Record<string, unknown>) => {
    setPending(true);
    setFailure(null);
    setFieldErrors({});
    try {
      const res = await placeTestOrder({
        name: String(values.name), phone: String(values.phone), email: String(values.email ?? ''),
        address: String(values.address ?? ''), city: String(values.city ?? ''), shipping, payment,
        items: rows.map(r => ({productId: r.productId, size: r.size, quantity: r.quantity})),
      }, findProduct);
      clear();
      setOrder(res);
      void refresh();
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      setFieldErrors(Object.fromEntries((apiErr?.details ?? []).map(d => [d.field, d.message])));
      setFailure(apiErr?.message ?? 'Pesanan belum tercatat. Coba lagi sebentar.');
      // Stock changed on the server: reload it so the cart shows the new limits.
      if (apiErr?.status === 409 || apiErr?.status === 422) void refresh();
    } finally {
      setPending(false);
    }
  };

  return <div className="mx-auto flex max-w-288 flex-col gap-6 px-4 pt-6">
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem><BreadcrumbLink render={<Link to="/"/>}>Beranda</BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator/>
        <BreadcrumbItem><BreadcrumbLink render={<Link to="/keranjang"/>}>Keranjang</BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator/>
        <BreadcrumbItem><BreadcrumbPage>Checkout</BreadcrumbPage></BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
    <h1 className="type-title text-text-1">Checkout</h1>
    <div className="grid items-start gap-6 md:grid-cols-3">
      <Form pending={pending} onFormSubmit={submit} errors={fieldErrors} className="flex flex-col gap-8 md:col-span-2">
        <FieldSet>
          <FieldLegend>Kontak</FieldLegend>
          <FieldGroup>
            <Field name="name" validate={requiredMin('Tulis nama penerima.', 2, 'Nama minimal 2 karakter.')}>
              <FieldLabel>Nama lengkap</FieldLabel>
              <Input autoComplete="name"/>
              <FieldError/>
            </Field>
            <Field name="phone" validate={v => (typeof v === 'string' && /^(\+62|0)8\d{7,11}$/.test(v.replace(/[\s-]/g, '')) ? null : 'Tulis nomor WhatsApp yang diawali 08 atau +62.')}>
              <FieldLabel>Nomor WhatsApp</FieldLabel>
              <Input type="tel" autoComplete="tel" placeholder="0812 3456 7890"/>
              <FieldError/>
            </Field>
            <Field name="email" validate={validateEmail}>
              <FieldLabel>Email <LabelHint>Opsional</LabelHint></FieldLabel>
              <Input type="email" autoComplete="email"/>
              <FieldError/>
            </Field>
          </FieldGroup>
        </FieldSet>

        <FieldSet>
          <FieldLegend>Pengiriman</FieldLegend>
          <RadioGroup value={shipping} onValueChange={v => setShipping(v as CheckoutPayload['shipping'])} aria-label="Cara pengiriman">
            <RadioGroupOption value="kirim" label="Kirim ke alamat" description="Sampai dalam 2 sampai 5 hari kerja."/>
            <RadioGroupOption value="ambil" label="Ambil di showroom" description="Bintaro Jaya atau Kepatihan, Solo. Gratis."/>
          </RadioGroup>
          {shipping === 'kirim' && <FieldGroup>
            <Field name="address" validate={requiredMin('Tulis alamat lengkap dengan nama jalan dan nomor rumah.', 10, 'Alamat minimal 10 karakter.')}>
              <FieldLabel>Alamat</FieldLabel>
              <Textarea autoComplete="street-address" rows={3}/>
              <FieldError/>
            </Field>
            <Field name="city" validate={requiredMin('Tulis kota tujuan.', 2, 'Kota minimal 2 karakter.')}>
              <FieldLabel>Kota</FieldLabel>
              <Input autoComplete="address-level2"/>
              <FieldError/>
            </Field>
          </FieldGroup>}
        </FieldSet>

        <FieldSet>
          <FieldLegend>Pembayaran</FieldLegend>
          <RadioGroup value={payment} onValueChange={v => setPayment(v as CheckoutPayload['payment'])} aria-label="Cara pembayaran">
            <RadioGroupOption value="transfer" label="Transfer bank" description="Nomor rekening muncul setelah pesanan dibuat."/>
            <RadioGroupOption value="cod" label="Bayar di tempat"/>
          </RadioGroup>
        </FieldSet>

        <FormActions>
          <Button type="submit" pending={pending} pendingLabel="Membuat pesanan">Buat pesanan uji coba</Button>
          {failure && <FormStatus status="fail">{failure}</FormStatus>}
        </FormActions>
      </Form>

      <OrderSummary
        pickup={shipping === 'ambil'}
        showItems
        footer={<Button render={<Link to="/keranjang"/>} nativeButton={false} size="sm" variant="secondary">Ubah keranjang</Button>}
      />
    </div>
  </div>;
}
