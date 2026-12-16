import {Link} from 'react-router';
import {buildStaticPageSeo} from '@shared/seo';
import {ArrowUpRight, Icon, WhatsApp} from '@/components/glaze/icon';
import {Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator} from '@/components/glaze/ui/breadcrumb';
import {Button} from '@/components/glaze/ui/button';
import {DataList, DataListItem, DataListLabel, DataListValue} from '@/components/glaze/ui/data-list';
import {useLocale} from '@/lib/i18n/locale-context';
import {whatsappUrl} from '@/lib/social';
import {useNavLink} from '@/lib/use-nav-link';
import {SITE_URL, usePageSeo} from '@/lib/use-seo';

export function ShippingPolicyPage() {
  const {t, locale} = useLocale();
  const link = useNavLink();

  usePageSeo(buildStaticPageSeo({
    title: t('policy.title'),
    description: t('policy.seoDesc'),
    path: '/pengiriman-retur',
    locale,
    homeLabel: t('nav.home'),
  }, SITE_URL));

  return <div className="mx-auto flex max-w-288 flex-col gap-12 px-4 pt-6 md:gap-14">
    <div className="flex flex-col gap-5">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink render={<a {...link('/', {viewTransition: true})}/>}>{t('nav.home')}</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator/>
          <BreadcrumbItem><BreadcrumbPage>{t('nav.policy')}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <h1 className="type-title text-text-1">{t('policy.title')}</h1>
    </div>

    <section aria-labelledby="policy-shipping" className="flex flex-col gap-4">
      <h2 id="policy-shipping" className="type-heading text-text-1">{t('policy.shippingTitle')}</h2>
      <DataList variant="panel" className="max-w-3xl">
        <DataListItem>
          <DataListLabel>{t('policy.feeLabel')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('policy.feeValue')}</DataListValue>
        </DataListItem>
        <DataListItem>
          <DataListLabel>{t('policy.pickupLabel')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('policy.pickupValue')}</DataListValue>
        </DataListItem>
        <DataListItem>
          <DataListLabel>{t('policy.cancelLabel')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('policy.cancelValue')}</DataListValue>
        </DataListItem>
      </DataList>
    </section>

    <section aria-labelledby="policy-return" className="flex flex-col gap-4 border-t border-line-faint pt-10">
      <h2 id="policy-return" className="type-heading text-text-1">{t('policy.returnTitle')}</h2>
      <DataList variant="panel" className="max-w-3xl">
        <DataListItem>
          <DataListLabel>{t('policy.returnLabel')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('policy.returnValue')}</DataListValue>
        </DataListItem>
        <DataListItem>
          <DataListLabel>{t('policy.unboxingLabel')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('policy.unboxingValue')}</DataListValue>
        </DataListItem>
      </DataList>
    </section>

    <section aria-labelledby="policy-preorder" className="flex flex-col gap-4 border-t border-line-faint pt-10">
      <h2 id="policy-preorder" className="type-heading text-text-1">{t('policy.preorderTitle')}</h2>
      <DataList variant="panel" className="max-w-3xl">
        <DataListItem>
          <DataListLabel>{t('policy.preorderHowLabel')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('policy.preorderHowValue')}</DataListValue>
        </DataListItem>
        <DataListItem>
          <DataListLabel>{t('policy.preorderPriceLabel')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('policy.preorderPriceValue')}</DataListValue>
        </DataListItem>
        <DataListItem>
          <DataListLabel>{t('policy.preorderTimeLabel')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('policy.preorderTimeValue', {days: t('preorder.days')})}</DataListValue>
        </DataListItem>
        <DataListItem>
          <DataListLabel>{t('policy.preorderPayLabel')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('policy.preorderPayValue', {deposit: t('preorder.deposit')})}</DataListValue>
        </DataListItem>
      </DataList>

      <div className="flex flex-wrap gap-2 pt-2">
        <Button render={<Link to="/panduan"/>} nativeButton={false} variant="secondary" size="sm">{t('nav.guide')}</Button>
        <Button render={<a href={whatsappUrl(t('social.waGreeting'))} target="_blank" rel="noreferrer"/>} nativeButton={false} size="sm">
          <Icon icon={WhatsApp}/>
          {t('policy.contactAdmin')}
          <Icon icon={ArrowUpRight}/>
        </Button>
      </div>
    </section>
  </div>;
}
