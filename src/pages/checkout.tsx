import {useState} from 'react';
import {Link} from 'react-router';
import {Alert, AlertDescription, AlertTitle} from '@/components/glaze/ui/alert';
import {Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator} from '@/components/glaze/ui/breadcrumb';
import {Button} from '@/components/glaze/ui/button';
import {Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle} from '@/components/glaze/ui/card';
import {CopyButton} from '@/components/glaze/ui/copy-button';
import {Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet, Form, FormActions, FormStatus, LabelHint} from '@/components/glaze/ui/field';
import {Input} from '@/components/glaze/ui/input';
import {RadioGroup, RadioGroupOption} from '@/components/glaze/ui/radio-group';
import {Textarea} from '@/components/glaze/ui/textarea';
import {Icon, WhatsApp} from '@/components/glaze/icon';
import {LoyaltyDetails} from '@/components/shop/loyalty-details';
import {OrderDetails} from '@/components/shop/order-details';
import {OrderSummary} from '@/components/shop/order-summary';
import {ProductCard} from '@/components/shop/product-card';
import {PICKUP_LOCATIONS} from '@/data/showrooms';
import {ApiError, fetchLoyalty, placeTestOrder, type CheckoutPayload, type Order} from '@/lib/api';
import {useCart} from '@/lib/cart';
import {useCatalog} from '@/lib/catalog';
import {completeTheLook} from '@/lib/commerce';
import {pickupName} from '@/lib/orders';
import {formatRupiah} from '@/lib/format';
import {useLocale} from '@/lib/i18n/locale-context';
import {whatsappUrl} from '@/lib/social';
import {useNavLink} from '@/lib/use-nav-link';
import {RUPIAH_PER_POINT, type LoyaltySummary} from '@shared/loyalty';
import {buildNoIndexSeo} from '@shared/seo';
import {usePageSeo} from '@/lib/use-seo';
import {CartPage} from './cart';

const requiredMin = (emptyMsg: string, min: number, shortMsg: string) => (value: unknown) => {
  const s = typeof value === 'string' ? value.trim() : '';
  if (!s) return emptyMsg;
  if (s.length < min) return shortMsg;
  return null;
};

const validateEmail = (invalidMsg: string) => (value: unknown) => {
  const s = typeof value === 'string' ? value.trim() : '';
  if (!s) return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? null : invalidMsg;
};

export function CheckoutPage() {
  const {t, locale} = useLocale();
  usePageSeo(buildNoIndexSeo(t('checkout.title'), '/checkout', locale));
  const {rows, clear} = useCart();
  const link = useNavLink();
  const {findProduct, products, refresh} = useCatalog();
  const [shipping, setShipping] = useState<CheckoutPayload['shipping']>('kirim');
  const [payment, setPayment] = useState<CheckoutPayload['payment']>('transfer');
  const [pickupLocation, setPickupLocation] = useState<NonNullable<CheckoutPayload['pickupLocation']>>(PICKUP_LOCATIONS[0].id);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [order, setOrder] = useState<Order | null>(null);
  const [phone, setPhone] = useState('');
  const [loyalty, setLoyalty] = useState<LoyaltySummary | null>(null);

  if (order) {
    const delivery = order.shipping === 'ambil' ? `${t('checkout.pickup')}: ${pickupName(order)}` : t('checkout.ship');
    const summaryText = t('checkout.waSummary', {
      id: order.id,
      items: order.items.map(i => t('checkout.line', {name: i.name, size: i.size, quantity: i.quantity})).join('\n'),
      total: formatRupiah(order.total),
      delivery,
    });
    const ordered = order.items.flatMap(i => findProduct(i.productId) ?? []);
    const pairs = completeTheLook(ordered, products, 3);
    return <div className="mx-auto flex max-w-xl flex-col gap-10 px-4 py-16 transition-[opacity,translate] duration-(--dur-overlay) ease-out starting:opacity-0 motion-safe:starting:translate-y-2">
      <Card role="group" aria-labelledby="sukses">
        <CardHeader>
          <CardTitle id="sukses">{t('checkout.successTitle', {id: order.id})}</CardTitle>
          <CardAction>
            <CopyButton value={order.id} label={t('checkout.copyLabel')}/>
          </CardAction>
          <CardDescription>
            {t('checkout.successNote')}
            {order.local && ` ${t('checkout.localNote')}`}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <OrderDetails order={order}/>
          {loyalty && <section aria-labelledby="poin" className="flex flex-col gap-2">
            <h2 id="poin" className="type-heading-sm text-text-1">{t('loyalty.title')}</h2>
            <p className="type-body-sm text-text-2">{t('loyalty.proposal')}</p>
            <LoyaltyDetails summary={loyalty} earned={Math.floor(order.total / RUPIAH_PER_POINT)}/>
          </section>}
        </CardContent>
        <CardFooter className="flex-wrap">
          <Button render={<Link to="/pesanan" state={{order, phone}}/>} nativeButton={false} size="sm" variant="secondary">{t('orders.title')}</Button>
          <Button render={<a href={whatsappUrl(summaryText)} target="_blank" rel="noreferrer"/>} nativeButton={false} size="sm"><Icon icon={WhatsApp}/>{t('checkout.sendSummary')}</Button>
        </CardFooter>
      </Card>
      {pairs.length > 0 && <section aria-labelledby="lengkapi" className="flex flex-col gap-4">
        <h2 id="lengkapi" className="type-heading text-text-1">{t('shop.completeLook')}</h2>
        <ul aria-label={t('shop.completeLook')} className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3">
          {pairs.map(p => <li key={p.id} className="flex"><ProductCard product={p}/></li>)}
        </ul>
      </section>}
    </div>;
  }

  if (!rows.length) return <CartPage/>;

  const submit = async (values: Record<string, unknown>) => {
    setPending(true);
    setFailure(null);
    setFieldErrors({});
    try {
      const res = await placeTestOrder({
        name: String(values.name), phone: String(values.phone), email: String(values.email ?? ''),
        address: String(values.address ?? ''), city: String(values.city ?? ''), shipping, payment,
        ...(shipping === 'ambil' ? {pickupLocation} : {}),
        items: rows.map(r => ({productId: r.productId, size: r.size, quantity: r.quantity})),
      }, findProduct);
      clear();
      setOrder(res);
      setPhone(String(values.phone));
      fetchLoyalty(String(values.phone)).then(setLoyalty, () => {});
      void refresh();
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      setFieldErrors(Object.fromEntries((apiErr?.details ?? []).map(d => [d.field, d.message])));
      setFailure(apiErr?.message ?? t('checkout.failure'));
      // Stock changed on the server: reload it so the cart shows the new limits.
      if (apiErr?.status === 409 || apiErr?.status === 422) void refresh();
    } finally {
      setPending(false);
    }
  };

  return <div className="mx-auto flex max-w-288 flex-col gap-6 px-4 pt-6">
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem><BreadcrumbLink render={<a {...link('/', {viewTransition: true})}/>}>{t('nav.home')}</BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator/>
        <BreadcrumbItem><BreadcrumbLink render={<a {...link('/keranjang', {viewTransition: true})}/>}>{t('nav.cart')}</BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator/>
        <BreadcrumbItem><BreadcrumbPage>{t('checkout.title')}</BreadcrumbPage></BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
    <h1 className="type-title text-text-1">{t('checkout.title')}</h1>
    <div className="grid items-start gap-6 md:grid-cols-3">
      <Form pending={pending} onFormSubmit={submit} errors={fieldErrors} className="flex flex-col gap-8 md:col-span-2">
        <Alert status="neutral">
          <AlertTitle>{t('checkout.testTitle')}</AlertTitle>
          <AlertDescription>{t('checkout.testText')}</AlertDescription>
        </Alert>
        <FieldSet>
          <FieldLegend>{t('checkout.contact')}</FieldLegend>
          <FieldGroup>
            <Field name="name" validate={requiredMin(t('checkout.nameRequired'), 2, t('checkout.nameShort'))}>
              <FieldLabel>{t('checkout.fullName')}</FieldLabel>
              <Input autoComplete="name"/>
              <FieldError/>
            </Field>
            <Field name="phone" validate={v => (typeof v === 'string' && /^(\+62|0)8\d{7,11}$/.test(v.replace(/[\s-]/g, '')) ? null : t('checkout.phoneInvalid'))}>
              <FieldLabel>{t('checkout.phone')}</FieldLabel>
              <Input type="tel" autoComplete="tel" placeholder="0812 3456 7890"/>
              <FieldError/>
            </Field>
            <Field name="email" validate={validateEmail(t('checkout.emailInvalid'))}>
              <FieldLabel>{t('checkout.email')} <LabelHint>{t('checkout.optional')}</LabelHint></FieldLabel>
              <Input type="email" autoComplete="email"/>
              <FieldError/>
            </Field>
          </FieldGroup>
        </FieldSet>

        <FieldSet>
          <FieldLegend>{t('checkout.delivery')}</FieldLegend>
          <RadioGroup value={shipping} onValueChange={v => setShipping(v as CheckoutPayload['shipping'])} aria-label={t('checkout.deliveryAria')}>
            <RadioGroupOption value="kirim" label={t('checkout.ship')}/>
            <RadioGroupOption value="ambil" label={t('checkout.pickup')} description={t('checkout.pickupDesc')}/>
          </RadioGroup>
          {shipping === 'ambil' && <FieldSet>
            <FieldLegend variant="label">{t('checkout.pickupLocation')}</FieldLegend>
            <RadioGroup aria-label={t('checkout.pickupLocation')} value={pickupLocation} onValueChange={v => setPickupLocation(v as typeof pickupLocation)}>
              {PICKUP_LOCATIONS.map(l => <RadioGroupOption key={l.id} value={l.id} label={l.name}/>)}
            </RadioGroup>
          </FieldSet>}
          {shipping === 'kirim' && <FieldGroup>
            <Field name="address" validate={requiredMin(t('checkout.addressRequired'), 10, t('checkout.addressShort'))}>
              <FieldLabel>{t('checkout.address')}</FieldLabel>
              <Textarea autoComplete="street-address" rows={3}/>
              <FieldError/>
            </Field>
            <Field name="city" validate={requiredMin(t('checkout.cityRequired'), 2, t('checkout.cityShort'))}>
              <FieldLabel>{t('checkout.city')}</FieldLabel>
              <Input autoComplete="address-level2"/>
              <FieldError/>
            </Field>
          </FieldGroup>}
        </FieldSet>

        <FieldSet>
          <FieldLegend>{t('checkout.payment')}</FieldLegend>
          <RadioGroup value={payment} onValueChange={v => setPayment(v as CheckoutPayload['payment'])} aria-label={t('checkout.paymentAria')}>
            <RadioGroupOption value="transfer" label={t('checkout.transfer')} description={t('checkout.transferDesc')}/>
            <RadioGroupOption value="cod" label={t('checkout.cod')}/>
          </RadioGroup>
        </FieldSet>

        <FormActions>
          <Button type="submit" pending={pending} pendingLabel={t('checkout.pending')}>{t('checkout.submit')}</Button>
          {failure && <FormStatus status="fail">{failure}</FormStatus>}
        </FormActions>
      </Form>

      <OrderSummary
        pickup={shipping === 'ambil'}
        showItems
        footer={<Button render={<Link to="/keranjang"/>} nativeButton={false} size="sm" variant="secondary">{t('checkout.editCart')}</Button>}
      />
    </div>
  </div>;
}