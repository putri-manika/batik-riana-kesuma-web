import {Link} from 'react-router';
import {buildStaticPageSeo} from '@shared/seo';
import {ArrowRight, ArrowUpRight, Icon} from '@/components/glaze/icon';
import {Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator} from '@/components/glaze/ui/breadcrumb';
import {Button} from '@/components/glaze/ui/button';
import {DataList, DataListItem, DataListLabel, DataListValue} from '@/components/glaze/ui/data-list';
import {showroomMapsUrl, showrooms} from '@/data/showrooms';
import {useLocale} from '@/lib/i18n/locale-context';
import {useNavLink} from '@/lib/use-nav-link';
import {SITE_URL, usePageSeo} from '@/lib/use-seo';

export function AboutPage() {
  const {t, locale} = useLocale();
  const link = useNavLink();

  usePageSeo(buildStaticPageSeo({
    title: t('about.title'),
    description: t('about.seoDesc'),
    path: '/tentang',
    pageType: 'AboutPage',
    locale,
    homeLabel: t('nav.home'),
  }, SITE_URL));

  return <div className="mx-auto flex max-w-288 flex-col gap-12 px-4 pt-6 md:gap-16">
    <div className="flex flex-col gap-5">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink render={<a {...link('/', {viewTransition: true})}/>}>{t('nav.home')}</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator/>
          <BreadcrumbItem><BreadcrumbPage>{t('nav.about')}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <h1 className="type-title text-text-1">{t('about.title')}</h1>
    </div>

    <section aria-labelledby="about-story" className="grid items-center gap-8 md:grid-cols-12 md:gap-12">
      <div className="flex flex-col gap-4 md:col-span-7">
        <h2 id="about-story" className="type-heading text-text-1">{t('about.storyTitle')}</h2>
        <p className="max-w-measure type-body text-text-2">{t('about.storyP1')}</p>
        <p className="max-w-measure type-body text-text-2">{t('about.storyP2')}</p>
        <div className="cap-artifact mt-2 flex items-center gap-4">
          <div className="cap-thumb-wrap">
            <img
              src="/images/campaign/cap-brass.webp"
              alt={t('home.capAlt')}
              width={420}
              height={420}
              loading="lazy"
              decoding="async"
              className="cap-thumb"
            />
          </div>
          <p className="max-w-xs type-body-sm text-text-2">{t('home.capCaption')}</p>
        </div>
      </div>
      <div className="overflow-hidden rounded-panel bg-field md:col-span-5">
        <img
          src="/images/campaign/spotlight-1.webp"
          alt={t('home.spotlightPhoto')}
          width={720}
          height={1280}
          loading="eager"
          fetchPriority="high"
          className="aspect-4/5 size-full object-cover campaign-photo"
        />
      </div>
    </section>

    <section aria-labelledby="about-craft" className="flex flex-col gap-4 border-t border-line-faint pt-10">
      <h2 id="about-craft" className="type-heading text-text-1">{t('about.craftTitle')}</h2>
      <DataList variant="panel" className="max-w-3xl">
        <DataListItem>
          <DataListLabel>{t('about.craftTulisLabel')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('about.craftTulisValue')}</DataListValue>
        </DataListItem>
        <DataListItem>
          <DataListLabel>{t('about.craftCapLabel')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('about.craftCapValue')}</DataListValue>
        </DataListItem>
        <DataListItem>
          <DataListLabel>{t('about.craftOriginLabel')}</DataListLabel>
          <DataListValue className="type-body-sm font-normal text-text-1">{t('about.craftOriginValue')}</DataListValue>
        </DataListItem>
      </DataList>
    </section>

    <section aria-labelledby="about-showrooms" className="flex flex-col gap-4 border-t border-line-faint pt-10">
      <h2 id="about-showrooms" className="type-heading text-text-1">{t('about.showroomsTitle')}</h2>
      <p className="max-w-measure type-body text-text-2">{t('about.showroomsText')}</p>
      <ul className="border-t border-line">
        {showrooms.map(s => <li key={s.city} className="border-b border-line">
          <a
            href={showroomMapsUrl(s.place, s.city)}
            target="_blank"
            rel="noreferrer"
            className="group flex flex-wrap items-baseline gap-x-6 gap-y-1 py-4 md:py-5"
          >
            <span className="min-w-28 type-heading-sm text-text-1">{s.city}</span>
            <span className="flex-1 type-body text-text-2">{s.place}</span>
            <span className="type-body-sm text-text-2 data">{s.hours}</span>
            <span className="inline-flex items-center gap-1 type-label-sm text-text-2 transition-colors duration-(--dur-state) ease-out group-hover:text-text-1">
              <span>{t('about.openMap')}</span>
              <Icon icon={ArrowUpRight} size={14}/>
            </span>
          </a>
        </li>)}
      </ul>
      <div className="pt-2">
        <Button render={<Link to="/katalog"/>} nativeButton={false} size="lg">
          {t('about.cta')}
          <Icon icon={ArrowRight}/>
        </Button>
      </div>
    </section>
  </div>;
}
