import {useState} from 'react';
import {Link} from 'react-router';
import sizeChart from '@shared/data/size_chart.json';
import {buildStaticPageSeo} from '@shared/seo';
import {ArrowRight, Icon} from '@/components/glaze/icon';
import {Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator} from '@/components/glaze/ui/breadcrumb';
import {Button} from '@/components/glaze/ui/button';
import {DataList, DataListItem, DataListLabel, DataListValue} from '@/components/glaze/ui/data-list';
import {SegmentedControl, SegmentedControlItem} from '@/components/glaze/ui/segmented-control';
import {useLocale} from '@/lib/i18n/locale-context';
import {useNavLink} from '@/lib/use-nav-link';
import {SITE_URL, usePageSeo} from '@/lib/use-seo';

type ChartTab = 'women' | 'men';

const formatLength = (min: number, max: number) => (min === max ? `${min} cm` : `${min}-${max} cm`);

export function GuidePage() {
  const {t, locale} = useLocale();
  const link = useNavLink();
  const [tab, setTab] = useState<ChartTab>('women');

  usePageSeo(buildStaticPageSeo({
    title: t('guide.title'),
    description: t('guide.seoDesc'),
    path: '/panduan',
    locale,
    homeLabel: t('nav.home'),
  }, SITE_URL));

  return <div className="mx-auto flex max-w-288 flex-col gap-12 px-4 pt-6 md:gap-16">
    <div className="flex flex-col gap-5">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink render={<a {...link('/', {viewTransition: true})}/>}>{t('nav.home')}</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator/>
          <BreadcrumbItem><BreadcrumbPage>{t('nav.guide')}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <h1 className="type-title text-text-1">{t('guide.title')}</h1>
    </div>

    <section aria-labelledby="guide-size" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="guide-size" className="type-heading text-text-1">{t('guide.sizeTitle')}</h2>
        <SegmentedControl value={tab} onValueChange={v => setTab(v as ChartTab)} aria-label={t('guide.sizeTitle')}>
          <SegmentedControlItem value="women">{t('guide.women')}</SegmentedControlItem>
          <SegmentedControlItem value="men">{t('guide.men')}</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <p className="max-w-measure type-body-sm text-text-2">{t('guide.sizeNote')}</p>

      <div className="overflow-x-auto rounded-panel border border-line bg-paper">
        <table className="w-full border-collapse text-start">
          <thead>
            <tr className="border-b border-line bg-shell">
              <th scope="col" className="px-3 py-2.5 text-start type-label-sm whitespace-nowrap text-text-2 md:px-4 md:py-3">{t('guide.sizeCol')}</th>
              <th scope="col" className="px-3 py-2.5 text-start type-label-sm whitespace-nowrap text-text-2 md:px-4 md:py-3">{t('guide.chestCol')}</th>
              {tab === 'women' && <>
                <th scope="col" className="px-3 py-2.5 text-start type-label-sm whitespace-nowrap text-text-2 md:px-4 md:py-3">{t('guide.waistCol')}</th>
                <th scope="col" className="px-3 py-2.5 text-start type-label-sm whitespace-nowrap text-text-2 md:px-4 md:py-3">{t('guide.hipCol')}</th>
              </>}
              <th scope="col" className="px-3 py-2.5 text-start type-label-sm whitespace-nowrap text-text-2 md:px-4 md:py-3">{t('guide.lengthCol')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line-faint">
            {(tab === 'women' ? sizeChart.women_standard : sizeChart.men_standard).map(row => <tr key={row.size_id}>
              <th scope="row" className="px-3 py-2.5 text-start type-label whitespace-nowrap text-text-1 md:px-4 md:py-3">{row.size_label}</th>
              <td className="px-3 py-2.5 type-body-sm whitespace-nowrap text-text-1 data md:px-4 md:py-3">{row.chest_cm} cm</td>
              {tab === 'women' && <>
                <td className="px-3 py-2.5 type-body-sm whitespace-nowrap text-text-2 data md:px-4 md:py-3">{row.waist_cm} cm</td>
                <td className="px-3 py-2.5 type-body-sm whitespace-nowrap text-text-2 data md:px-4 md:py-3">{row.hip_cm} cm</td>
              </>}
              <td className="px-3 py-2.5 type-body-sm whitespace-nowrap text-text-2 data md:px-4 md:py-3">{formatLength(row.length_min_cm, row.length_max_cm)}</td>
            </tr>)}
          </tbody>
        </table>
      </div>

      {tab === 'women' && <div className="flex flex-col gap-1.5 rounded-panel bg-shell p-4">
        <h3 className="type-label text-text-1">{t('guide.allSizeTitle')}</h3>
        <p className="type-body-sm text-text-2">{t('guide.allSizeArmhole')}</p>
        <p className="type-body-sm text-text-2">{t('guide.allSizeSleeves')}</p>
      </div>}
    </section>

    <section aria-labelledby="guide-care" className="flex flex-col gap-4 border-t border-line-faint pt-10">
      <h2 id="guide-care" className="type-heading text-text-1">{t('guide.careTitle')}</h2>
      <DataList variant="panel" className="max-w-3xl">
        <DataListItem>
          <DataListLabel>{t('guide.care1Label')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('guide.care1Value')}</DataListValue>
        </DataListItem>
        <DataListItem>
          <DataListLabel>{t('guide.care2Label')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('guide.care2Value')}</DataListValue>
        </DataListItem>
        <DataListItem>
          <DataListLabel>{t('guide.care3Label')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('guide.care3Value')}</DataListValue>
        </DataListItem>
        <DataListItem>
          <DataListLabel>{t('guide.care4Label')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('guide.care4Value')}</DataListValue>
        </DataListItem>
      </DataList>
      <div className="pt-2">
        <Button render={<Link to="/katalog"/>} nativeButton={false} variant="secondary" size="sm">
          {t('about.cta')}
          <Icon icon={ArrowRight}/>
        </Button>
      </div>
    </section>
  </div>;
}
