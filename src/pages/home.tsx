import {useEffect, useRef, useState, type CSSProperties, type TouchEvent} from 'react';
import {Link} from 'react-router';
import {ArrowRight, ChevronLeft, ChevronRight, Handmade, Icon, Pause, Play, Retry, Store, Truck} from '@/components/glaze/icon';
import {Button} from '@/components/glaze/ui/button';
import {ProductRail} from '@/components/shop/product-rail';
import {KawungHeroWeave, ParangFrieze} from '@/components/site/parang-frieze';
import {SiteSearch} from '@/components/site/site-search';
import {IFW_COLLECTION_SLUG, totalStock, type Category} from '@/data/products';
import {useCatalog} from '@/lib/catalog';
import {useLocale} from '@/lib/i18n/locale-context';
import {useLabels} from '@/lib/i18n/use-labels';
import {cn} from '@/lib/glaze/utils';
import {buildHomeSeo} from '@shared/seo';
import {SITE_URL, usePageSeo} from '@/lib/use-seo';

const promises = [
  {title: 'home.promise1.title', text: 'home.promise1.text', icon: Handmade},
  {title: 'home.promise2.title', text: 'home.promise2.text', icon: Truck},
  {title: 'home.promise3.title', text: 'home.promise3.text', icon: Retry},
  {title: 'home.promise4.title', text: 'home.promise4.text', icon: Store},
] as const;

const fullBleed = 'mx-auto w-full max-w-288 px-4';

function HeroSearch() {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const tell = (shown: boolean) => window.dispatchEvent(new CustomEvent('brk:hero-search', {detail: shown}));
    const io = new IntersectionObserver(([entry]) => tell(entry.isIntersecting), {rootMargin: '-64px 0px 0px 0px'});
    io.observe(el);
    return () => { io.disconnect(); };
  }, []);
  return <div ref={box} className="w-full max-w-xl">
    <SiteSearch hero open={open} onOpenChange={setOpen} inputRef={input}/>
  </div>;
}

const runwaySlides = ['runway-1', 'runway-2', 'spotlight-2', 'spotlight-1'] as const;

function CampaignCarousel({slides, alt}: {slides: readonly string[]; alt: string}) {
  const {t} = useLocale();
  const maxIndex = Math.max(0, slides.length - 2);
  const totalPositions = maxIndex + 1;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const prev = () => setIndex(i => (i <= 0 ? maxIndex : i - 1));
  const next = () => setIndex(i => (i >= maxIndex ? 0 : i + 1));

  useEffect(() => {
    if (paused || hovered || maxIndex === 0) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setIndex(i => (i >= maxIndex ? 0 : i + 1)), 4000);
    return () => window.clearInterval(id);
  }, [paused, hovered, maxIndex]);

  const onTouchStart = (e: TouchEvent) => { touchStartX.current = e.touches[0]?.clientX ?? null; };
  const onTouchEnd = (e: TouchEvent) => {
    const start = touchStartX.current;
    touchStartX.current = null;
    const end = e.changedTouches[0]?.clientX;
    if (start == null || end == null) return;
    const delta = end - start;
    if (Math.abs(delta) < 40) return;
    if (delta < 0) next(); else prev();
  };

  return <div
    role="region"
    aria-roledescription="carousel"
    aria-label={t('home.carouselAria')}
    onMouseEnter={() => setHovered(true)}
    onMouseLeave={() => setHovered(false)}
    onFocus={() => setHovered(true)}
    onBlur={() => setHovered(false)}
    className="flex flex-col gap-3"
  >
    <div className="overflow-hidden rounded-panel" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div className="carousel-track" style={{'--slide': index} as CSSProperties}>
        {slides.map(name => <div key={name} className="carousel-slide aspect-3/4 overflow-hidden rounded-panel bg-field">
          <img
            src={`/images/campaign/${name}.webp`}
            alt={alt}
            width={720}
            height={1280}
            loading="lazy"
            decoding="async"
            onLoad={e => { e.currentTarget.dataset.loaded = ''; }}
            className="size-full object-cover campaign-photo opacity-0 transition-opacity duration-(--dur-slide) ease-out data-loaded:opacity-100"
          />
        </div>)}
      </div>
    </div>
    <div className="flex items-center justify-between gap-2">
      <span className="type-caption text-text-3 data" aria-live="polite">
        {String(index + 1).padStart(2, '0')} / {String(totalPositions).padStart(2, '0')}
      </span>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setPaused(p => !p)}
          aria-label={paused ? t('home.carouselPlay') : t('home.carouselPause')}
        >
          <Icon icon={paused ? Play : Pause} size={14}/>
        </Button>
        <Button variant="ghost" size="icon" onClick={prev} aria-label={t('home.carouselPrev')}>
          <Icon icon={ChevronLeft} size={16}/>
        </Button>
        <Button variant="ghost" size="icon" onClick={next} aria-label={t('home.carouselNext')}>
          <Icon icon={ChevronRight} size={16}/>
        </Button>
      </div>
    </div>
  </div>;
}

function CampaignPair({names, alt, flip = false}: {names: [string, string]; alt: string; flip?: boolean}) {
  const big = 'col-span-3 aspect-4/5';
  const small = 'col-span-2 aspect-3/5';
  return <div className="grid grid-cols-5 items-end gap-3">
    {names.map((name, i) => <div key={name} className={cn('overflow-hidden rounded-panel bg-field', (i === 0) !== flip ? big : small)}>
      <img
        src={`/images/campaign/${name}.webp`}
        alt={alt}
        width={720}
        height={1280}
        loading="lazy"
        decoding="async"
        onLoad={e => { e.currentTarget.dataset.loaded = ''; }}
        className="size-full object-cover campaign-photo opacity-0 transition-opacity duration-(--dur-slide) ease-out data-loaded:opacity-100"
      />
    </div>)}
  </div>;
}

export function HomePage() {
  const {t, locale} = useLocale();
  usePageSeo(buildHomeSeo(locale, SITE_URL));
  const labels = useLabels();
  const {products, status} = useCatalog();
  const inStock = products.filter(p => totalStock(p) > 0);
  const formal = inStock.filter(p => p.occasions.includes('formal')).slice(0, 8);
  const casual = inStock.filter(p => p.occasions.includes('kasual')).slice(0, 8);
  const categories = Object.keys(labels.category) as Category[];

  return <div className="flex flex-col gap-16 md:gap-20">
    <section className="relative">
      <KawungHeroWeave/>
      <div className="relative mx-auto flex w-full max-w-3xl flex-col items-center gap-6 px-4 pt-12 pb-6 text-center md:pt-20 md:pb-8">
        <h1 className="type-display text-text-1">{t('home.title')}</h1>
        <HeroSearch/>
        <nav aria-label={t('home.categoriesAria')} className="w-full pt-4">
          <ul className="-mx-4 flex gap-x-6 gap-y-4 overflow-x-auto px-4 pt-3 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0">
            {categories.map((category, i) => <li key={category} className="shrink-0">
              <Link to={`/katalog?kategori=${category}`} className="group flex items-center gap-3 rounded-pill pe-1 type-label-lg whitespace-nowrap text-text-1">
                <span className="relative size-14 shrink-0 transition-[scale] duration-(--dur-press) ease-out group-active:scale-97 md:size-16">
                  <span className="absolute inset-0 rounded-pill bg-field transition-[scale] duration-(--dur-slide) ease-out motion-safe:pointer-fine:group-hover:scale-104 motion-safe:pointer-fine:group-hover:duration-(--dur-spring) motion-safe:pointer-fine:group-hover:ease-(--ease-spring)"/>
                  <img src={`/images/categories/${category}.webp`} alt="" decoding="async" className={cn('absolute -top-[16%] left-[8%] h-[110%] w-[84%] origin-bottom object-contain object-bottom transition-[scale,rotate,translate] duration-(--dur-slide) ease-out motion-safe:pointer-fine:group-hover:-translate-y-1.5 motion-safe:pointer-fine:group-hover:scale-108 motion-safe:pointer-fine:group-hover:duration-(--dur-spring) motion-safe:pointer-fine:group-hover:ease-(--ease-spring)', i % 2 ? 'motion-safe:pointer-fine:group-hover:rotate-4' : 'motion-safe:pointer-fine:group-hover:-rotate-4')}/>
                </span>
                {labels.category[category]}
              </Link>
            </li>)}
          </ul>
        </nav>
      </div>
    </section>

    <section aria-label={t('home.promisesAria')} className={fullBleed}>
      <ul className="grid grid-cols-2 border-y border-line-faint md:grid-cols-4">
        {promises.map((p, i) => <li key={p.title} className={cn('row-span-3 grid grid-rows-subgrid gap-y-1.5 px-4 py-6 md:px-6', i % 2 === 1 && 'border-s border-line-faint', i > 1 && 'border-t border-line-faint md:border-t-0', i === 2 && 'md:border-s')}>
          <Icon icon={p.icon} size={20} weight="light" className="brand-sogan mb-1"/>
          <p className="type-heading-sm text-text-1">{t(p.title)}</p>
          <p className="type-body-sm text-text-2">{t(p.text)}</p>
        </li>)}
      </ul>
    </section>

    <ProductRail id="formal" title={t('home.formal')} products={formal} href="/katalog?acara=formal" loading={status === 'loading'}/>

    <section data-theme="dark">
      <ParangFrieze/>
      <div className="glaze bg-page text-text-1">
        <div className={`${fullBleed} grid items-center gap-8 py-12 md:grid-cols-12 md:gap-12 md:py-16`}>
          <div className="md:col-span-6">
            <CampaignCarousel slides={runwaySlides} alt={t('home.runwayPhoto')}/>
          </div>
          <div className="flex flex-col items-start gap-4 md:col-span-6">
            <h2 className="type-title text-text-1">{t('home.ifw')}</h2>
            <p className="max-w-measure-hint type-body text-text-2">{t('home.ifwText')}</p>
            <Button render={<Link to={`/katalog?kategori=${IFW_COLLECTION_SLUG}`}/>} nativeButton={false} size="lg" className="mt-2">{t('home.explore')}<Icon icon={ArrowRight}/></Button>
          </div>
        </div>
      </div>
    </section>

    <ProductRail id="kasual" title={t('home.casual')} products={casual} href="/katalog?acara=kasual" loading={status === 'loading'}/>

    <section className="bg-shell">
      <div className={`${fullBleed} grid items-center gap-8 py-12 md:grid-cols-12 md:gap-12 md:py-16`}>
        <div className="md:order-last md:col-span-6">
          <CampaignPair names={['spotlight-1', 'spotlight-2']} alt={t('home.spotlightPhoto')} flip/>
        </div>
        <div className="flex flex-col gap-4 md:col-span-6">
          <h2 className="type-title text-text-1">{t('home.mission')}</h2>
          <p className="max-w-measure-hint type-body text-text-2">{t('home.missionText')}</p>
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
          <dl className="mt-4 flex flex-col divide-y divide-line border-y border-line">
            <div className="flex items-baseline justify-between gap-4 py-3"><dt className="type-body-sm text-text-2">{t('home.statOutlets')}</dt><dd className="type-heading-sm text-text-1">9</dd></div>
            <div className="flex items-baseline justify-between gap-4 py-3"><dt className="type-body-sm text-text-2">{t('home.statOrigin')}</dt><dd className="type-heading-sm text-text-1">{t('home.statOriginValue')}</dd></div>
          </dl>
        </div>
      </div>
    </section>
  </div>;
}