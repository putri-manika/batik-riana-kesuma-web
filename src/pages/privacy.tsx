import {buildStaticPageSeo} from '@shared/seo';
import {Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator} from '@/components/glaze/ui/breadcrumb';
import {DataList, DataListItem, DataListLabel, DataListValue} from '@/components/glaze/ui/data-list';
import {useLocale} from '@/lib/i18n/locale-context';
import {useNavLink} from '@/lib/use-nav-link';
import {SITE_URL, usePageSeo} from '@/lib/use-seo';

export function PrivacyPage() {
  const {t, locale} = useLocale();
  const link = useNavLink();

  usePageSeo(buildStaticPageSeo({
    title: t('privacy.title'),
    description: t('privacy.seoDesc'),
    path: '/privasi',
    locale,
    homeLabel: t('nav.home'),
  }, SITE_URL));

  return <div className="mx-auto flex max-w-288 flex-col gap-12 px-4 pt-6 md:gap-14">
    <div className="flex flex-col gap-5">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink render={<a {...link('/', {viewTransition: true})}/>}>{t('nav.home')}</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator/>
          <BreadcrumbItem><BreadcrumbPage>{t('nav.privacy')}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <h1 className="type-title text-text-1">{t('privacy.title')}</h1>
    </div>

    <section aria-labelledby="privacy-data" className="flex flex-col gap-4">
      <h2 id="privacy-data" className="type-heading text-text-1">{t('privacy.dataTitle')}</h2>
      <DataList variant="panel" className="max-w-3xl">
        <DataListItem>
          <DataListLabel>{t('privacy.dataCheckoutLabel')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('privacy.dataCheckoutValue')}</DataListValue>
        </DataListItem>
        <DataListItem>
          <DataListLabel>{t('privacy.dataChatLabel')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('privacy.dataChatValue')}</DataListValue>
        </DataListItem>
        <DataListItem>
          <DataListLabel>{t('privacy.dataDeviceLabel')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('privacy.dataDeviceValue')}</DataListValue>
        </DataListItem>
        <DataListItem>
          <DataListLabel>{t('privacy.dataShareLabel')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('privacy.dataShareValue')}</DataListValue>
        </DataListItem>
      </DataList>
    </section>

    <section aria-labelledby="privacy-terms" className="flex flex-col gap-4 border-t border-line-faint pt-10">
      <h2 id="privacy-terms" className="type-heading text-text-1">{t('privacy.termsTitle')}</h2>
      <DataList variant="panel" className="max-w-3xl">
        <DataListItem>
          <DataListLabel>{t('privacy.termsPriceLabel')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('privacy.termsPriceValue')}</DataListValue>
        </DataListItem>
        <DataListItem>
          <DataListLabel>{t('privacy.termsStockLabel')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('privacy.termsStockValue')}</DataListValue>
        </DataListItem>
        <DataListItem>
          <DataListLabel>{t('privacy.termsContactLabel')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('privacy.termsContactValue')}</DataListValue>
        </DataListItem>
      </DataList>
    </section>
  </div>;
}
