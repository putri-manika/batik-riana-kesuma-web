import {useEffect, useRef, useState, type CSSProperties, type PointerEvent, type TouchEvent} from 'react';
import {Link} from 'react-router';
import {ArrowRight, ChevronLeft, ChevronRight, Handmade, Icon, Package, Store, Truck} from '@/components/glaze/icon';
import {Button} from '@/components/glaze/ui/button';
import {ProductRail} from '@/components/shop/product-rail';
import {KawungHeroWeave, ParangFrieze} from '@/components/site/parang-frieze';
import {SiteSearch} from '@/components/site/site-search';
import {IFW_COLLECTION_SLUG, totalStock, type Category} from '@/data/products';
import {STORE_LOCATIONS, storeCities} from '@/data/showrooms';
import {useCatalog} from '@/lib/catalog';
import {useLocale} from '@/lib/i18n/locale-context';
import {useLabels} from '@/lib/i18n/use-labels';
import {readRecent} from '@/lib/recent';
import {useHydrated} from '@/lib/use-hydrated';
import {cn} from '@/lib/glaze/utils';
import {buildHomeSeo} from '@shared/seo';
import {SITE_URL, usePageSeo} from '@/lib/use-seo';

const promises = [
  {title: 'home.promise1.title', text: 'home.promise1.text', icon: Handmade},
  {title: 'home.promise2.title', text: 'home.promise2.text', icon: Truck},
  {title: 'home.promise3.title', text: 'home.promise3.text', icon: Package},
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
  const touchStartX = useRef<number | null>(null);

  const prev = () => setIndex(i => (i <= 0 ? maxIndex : i - 1));
  const next = () => setIndex(i => (i >= maxIndex ? 0 : i + 1));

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

const SPRING_STIFFNESS = 190;
const SPRING_DAMPING = 19;
const TANH_NORM = Math.tanh(1.1);

function softClamp(value: number) {
  return Math.tanh(Math.max(-1, Math.min(1, value)) * 1.1) / TANH_NORM;
}

function CategoryChip({category, label}: {category: Category; label: string}) {
  const subjectRef = useRef<HTMLImageElement>(null);
  const discRef = useRef<HTMLSpanElement>(null);
  const animRef = useRef<{
    raf: number;
    last: number;
    x: number;
    y: number;
    r: number;
    vx: number;
    vy: number;
    vr: number;
    tx: number;
    ty: number;
    tr: number;
  }>({raf: 0, last: 0, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, tx: 0, ty: 0, tr: 0});

  useEffect(() => {
    const state = animRef.current;
    return () => {
      if (state.raf) cancelAnimationFrame(state.raf);
    };
  }, []);

  const canTrack = (el: HTMLElement) =>
    matchMedia('(hover: hover) and (pointer: fine)').matches
    && !matchMedia('(prefers-reduced-motion: reduce)').matches
    && !el.closest('[data-force-reduced-motion]');

  const startLoop = () => {
    const state = animRef.current;
    if (state.raf) return;
    state.last = performance.now();
    const step = (now: number) => {
      const dt = Math.min((now - state.last) / 1000, 0.032);
      state.last = now;

      state.vx += ((state.tx - state.x) * SPRING_STIFFNESS - state.vx * SPRING_DAMPING) * dt;
      state.vy += ((state.ty - state.y) * SPRING_STIFFNESS - state.vy * SPRING_DAMPING) * dt;
      state.vr += ((state.tr - state.r) * SPRING_STIFFNESS - state.vr * SPRING_DAMPING) * dt;
      state.x += state.vx * dt;
      state.y += state.vy * dt;
      state.r += state.vr * dt;

      const settled =
        Math.abs(state.tx - state.x) < 0.02 && Math.abs(state.vx) < 0.05
        && Math.abs(state.ty - state.y) < 0.02 && Math.abs(state.vy) < 0.05
        && Math.abs(state.tr - state.r) < 0.02 && Math.abs(state.vr) < 0.05;

      const subject = subjectRef.current;
      const disc = discRef.current;

      if (settled) {
        state.x = state.tx;
        state.y = state.ty;
        state.r = state.tr;
        state.vx = 0;
        state.vy = 0;
        state.vr = 0;
        state.raf = 0;
        const atRest = state.tx === 0 && state.ty === 0 && state.tr === 0;
        if (subject) subject.style.transform = atRest ? '' : `translate3d(${state.x.toFixed(2)}px, ${state.y.toFixed(2)}px, 0) rotate(${state.r.toFixed(2)}deg)`;
        if (disc) disc.style.transform = atRest ? '' : `translate3d(${(-state.x * 0.35).toFixed(2)}px, ${(-state.y * 0.35).toFixed(2)}px, 0)`;
        return;
      }

      if (subject) subject.style.transform = `translate3d(${state.x.toFixed(2)}px, ${state.y.toFixed(2)}px, 0) rotate(${state.r.toFixed(2)}deg)`;
      if (disc) disc.style.transform = `translate3d(${(-state.x * 0.35).toFixed(2)}px, ${(-state.y * 0.35).toFixed(2)}px, 0)`;
      state.raf = requestAnimationFrame(step);
    };
    state.raf = requestAnimationFrame(step);
  };

  const track = (e: PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== 'mouse' || !canTrack(e.currentTarget)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = softClamp((e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2));
    const ny = softClamp((e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2));
    const state = animRef.current;
    state.tx = nx * 4.5;
    state.ty = ny * 2.5;
    state.tr = nx * 5.5;
    startLoop();
  };

  const reset = () => {
    const state = animRef.current;
    if (state.tx === 0 && state.ty === 0 && state.tr === 0 && !state.raf) return;
    state.tx = 0;
    state.ty = 0;
    state.tr = 0;
    startLoop();
  };

  return <Link
    to={`/katalog?kategori=${category}`}
    onPointerEnter={track}
    onPointerMove={track}
    onPointerDown={reset}
    onPointerLeave={reset}
    onPointerCancel={reset}
    className="category-chip flex items-center gap-3 rounded-pill pe-1 type-label-lg whitespace-nowrap text-text-1"
  >
    <span className="category-badge relative size-14 shrink-0 md:size-16">
      <span ref={discRef} className="category-disc absolute inset-0 rounded-pill bg-field"/>
      <img ref={subjectRef} src={`/images/categories/${category}.webp`} alt="" decoding="async" className="category-subject absolute -top-[16%] left-[8%] h-[110%] w-[84%] object-contain object-bottom"/>
    </span>
    {label}
  </Link>;
}

export function HomePage() {
  const {t, locale} = useLocale();
  usePageSeo(buildHomeSeo(locale, SITE_URL));
  const labels = useLabels();
  const {products, findProduct} = useCatalog();
  const [recentIds] = useState(readRecent);
  const hydrated = useHydrated();
  const recent = (hydrated ? recentIds : []).flatMap(id => findProduct(id) ?? []);
  const inStock = products.filter(p => totalStock(p) > 0);
  const formal = inStock.filter(p => p.occasions.includes('formal')).slice(0, 8);
  const casual = inStock.filter(p => p.occasions.includes('kasual')).slice(0, 8);
  const categories = Object.keys(labels.category) as Category[];

  return <div className="flex flex-col">
    <div className="relative flex flex-col gap-16 pb-16 md:gap-20 md:pb-20">
      <KawungHeroWeave/>
      <section className="relative">
        <div className="relative mx-auto flex w-full max-w-3xl flex-col items-center gap-6 px-4 pt-12 pb-6 text-center md:pt-20 md:pb-8">
          <h1 className="type-display text-text-1">{t('home.title')}</h1>
          <HeroSearch/>
          <nav aria-label={t('home.categoriesAria')} className="w-full pt-4">
            <ul className="category-list -mx-4 flex gap-x-6 gap-y-5 overflow-x-auto px-4 pt-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0">
              {categories.map(category => <li key={category} className="shrink-0">
                <CategoryChip category={category} label={labels.category[category]}/>
              </li>)}
            </ul>
          </nav>
        </div>
      </section>

      <section aria-label={t('home.promisesAria')} className={`relative ${fullBleed}`}>
        <ul className="grid grid-cols-2 border-y border-line-faint md:grid-cols-4">
          {promises.map((p, i) => <li key={p.title} className={cn('row-span-3 grid grid-rows-subgrid gap-y-1.5 px-4 py-6 md:px-6', i % 2 === 1 && 'border-s border-line-faint', i > 1 && 'border-t border-line-faint md:border-t-0', i === 2 && 'md:border-s')}>
            <Icon icon={p.icon} size={20} weight="light" className="brand-sogan mb-1"/>
            <p className="type-heading-sm text-text-1">{t(p.title)}</p>
            <p className="type-body-sm text-text-2">{t(p.text, {count: STORE_LOCATIONS.length, cities: storeCities.join(', ')})}</p>
          </li>)}
        </ul>
      </section>

      {recent.length > 0 && <div className="relative">
        <ProductRail id="baru-dilihat" title={t('home.recent')} products={recent}/>
      </div>}

      <div className="relative">
        <ProductRail id="formal" title={t('home.formal')} products={formal} href="/katalog?acara=formal"/>
      </div>
    </div>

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

    <div className="flex flex-col gap-16 pt-16 md:gap-20 md:pt-20">
      <ProductRail id="kasual" title={t('home.casual')} products={casual} href="/katalog?acara=kasual"/>

      <section className="bg-shell">
        <div className={`${fullBleed} grid items-center gap-8 py-12 md:grid-cols-12 md:gap-12 md:py-16`}>
          <div className="md:order-last md:col-span-6">
            <CampaignPair names={['spotlight-1', 'spotlight-2']} alt={t('home.spotlightPhoto')} flip/>
          </div>
          <div className="flex flex-col items-start gap-4 md:col-span-6">
            <h2 className="type-title text-text-1">{t('home.mission')}</h2>
            <p className="max-w-measure-hint type-body text-text-2">{t('home.missionText')}</p>
            <dl className="mt-4 flex w-full flex-col divide-y divide-line border-y border-line">
              <div className="flex items-baseline justify-between gap-4 py-3"><dt className="type-body-sm text-text-2">{t('home.statOutlets')}</dt><dd className="type-heading-sm text-text-1">{STORE_LOCATIONS.length}</dd></div>
              <div className="flex items-baseline justify-between gap-4 py-3"><dt className="type-body-sm text-text-2">{t('home.statSince')}</dt><dd className="type-heading-sm text-text-1">2006</dd></div>
            </dl>
            <Button render={<Link to="/katalog"/>} nativeButton={false} size="lg" className="mt-2">
              {t('home.explore')}<Icon icon={ArrowRight}/>
            </Button>
          </div>
        </div>
      </section>
    </div>
  </div>;
}