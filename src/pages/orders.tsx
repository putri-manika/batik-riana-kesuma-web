import {useState} from 'react';
import {useLocation} from 'react-router';
import {Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator} from '@/components/glaze/ui/breadcrumb';
import {Button} from '@/components/glaze/ui/button';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '@/components/glaze/ui/card';
import {Field, FieldError, FieldGroup, FieldLabel, Form, FormActions, FormStatus} from '@/components/glaze/ui/field';
import {Input} from '@/components/glaze/ui/input';
import {LoyaltyDetails} from '@/components/shop/loyalty-details';
import {OrderDetails} from '@/components/shop/order-details';
import {ApiError, fetchLoyalty, lookupOrder, type Order} from '@/lib/api';
import {formatRupiah} from '@/lib/format';
import {useLocale} from '@/lib/i18n/locale-context';
import {useNavLink} from '@/lib/use-nav-link';
import {usePageSeo} from '@/lib/use-seo';
import {LOYALTY_TIERS, RUPIAH_PER_POINT, type LoyaltySummary} from '@shared/loyalty';
import {buildNoIndexSeo} from '@shared/seo';

const validPhone = (msg: string) => (v: unknown) => (typeof v === 'string' && /^(\+62|0)8\d{7,11}$/.test(v.replace(/[\s-]/g, '')) ? null : msg);
const required = (msg: string) => (v: unknown) => (typeof v === 'string' && v.trim() ? null : msg);

export function OrdersPage() {
  const {t, locale} = useLocale();
  usePageSeo(buildNoIndexSeo(t('orders.title'), '/pesanan', locale));
  const link = useNavLink();
  const prefill = (useLocation().state ?? {}) as {order?: Order; phone?: string};
  const [pending, setPending] = useState(false);
  const [order, setOrder] = useState<Order | null | undefined>(prefill.order);
  const [failure, setFailure] = useState<string | null>(null);
  const [pointsPending, setPointsPending] = useState(false);
  const [loyalty, setLoyalty] = useState<(LoyaltySummary & {local?: boolean}) | null>(null);
  const [pointsFailure, setPointsFailure] = useState<string | null>(null);

  const find = async (id: string, phone: string) => {
    setPending(true);
    setFailure(null);
    try {
      const found = await lookupOrder(id.trim().toUpperCase(), phone);
      setOrder(found);
      if (!found) setFailure(t('orders.notFound'));
    } catch (err) {
      setOrder(undefined);
      setFailure(err instanceof ApiError ? err.message : t('orders.failure'));
    } finally {
      setPending(false);
    }
  };

  const checkPoints = async (phone: string) => {
    setPointsPending(true);
    setPointsFailure(null);
    try {
      setLoyalty(await fetchLoyalty(phone));
    } catch (err) {
      setLoyalty(null);
      setPointsFailure(err instanceof ApiError ? err.message : t('orders.failure'));
    } finally {
      setPointsPending(false);
    }
  };

  return <div className="mx-auto flex max-w-xl flex-col gap-12 px-4 pt-6">
    <div className="flex flex-col gap-5">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink render={<a {...link('/', {viewTransition: true})}/>}>{t('nav.home')}</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator/>
          <BreadcrumbItem><BreadcrumbPage>{t('orders.title')}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <h1 className="type-title text-text-1">{t('orders.title')}</h1>
      <Form pending={pending} onFormSubmit={v => find(String(v.id), String(v.phone))}>
        <FieldGroup>
          <Field name="id" validate={required(t('orders.idRequired'))}>
            <FieldLabel>{t('orders.id')}</FieldLabel>
            <Input defaultValue={prefill.order?.id} autoComplete="off"/>
            <FieldError/>
          </Field>
          <Field name="phone" validate={validPhone(t('checkout.phoneInvalid'))}>
            <FieldLabel>{t('checkout.phone')}</FieldLabel>
            <Input type="tel" autoComplete="tel" defaultValue={prefill.phone}/>
            <FieldError/>
          </Field>
        </FieldGroup>
        <FormActions>
          <Button type="submit" pending={pending} pendingLabel={t('orders.pending')}>{t('orders.submit')}</Button>
          {failure && <FormStatus status="fail">{failure}</FormStatus>}
        </FormActions>
      </Form>
      {order && <Card role="group" aria-labelledby="hasil">
        <CardHeader>
          <CardTitle id="hasil">{t('orders.resultTitle', {id: order.id})}</CardTitle>
          {order.local && <CardDescription>{t('orders.localNote')}</CardDescription>}
        </CardHeader>
        <CardContent><OrderDetails order={order} status/></CardContent>
      </Card>}
    </div>

    <section aria-labelledby="poin" className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h2 id="poin" className="type-heading text-text-1">{t('loyalty.title')}</h2>
        <p className="max-w-measure type-body-sm text-text-2">{t('loyalty.rule', {
          amount: formatRupiah(RUPIAH_PER_POINT),
          tier2: LOYALTY_TIERS[1].name, min2: LOYALTY_TIERS[1].minPoints,
          tier3: LOYALTY_TIERS[2].name, min3: LOYALTY_TIERS[2].minPoints,
        })} {t('loyalty.proposal')}</p>
      </div>
      <Form pending={pointsPending} onFormSubmit={v => checkPoints(String(v.phone))}>
        <Field name="phone" validate={validPhone(t('checkout.phoneInvalid'))}>
          <FieldLabel>{t('checkout.phone')}</FieldLabel>
          <Input type="tel" autoComplete="tel" defaultValue={prefill.phone}/>
          <FieldError/>
        </Field>
        <FormActions>
          <Button type="submit" variant="secondary" pending={pointsPending} pendingLabel={t('orders.pending')}>{t('loyalty.submit')}</Button>
          {pointsFailure && <FormStatus status="fail">{pointsFailure}</FormStatus>}
        </FormActions>
      </Form>
      {loyalty && <div className="flex flex-col gap-2">
        {loyalty.local && <p className="type-body-sm text-text-2">{t('loyalty.localNote')}</p>}
        <LoyaltyDetails summary={loyalty}/>
      </div>}
    </section>
  </div>;
}
