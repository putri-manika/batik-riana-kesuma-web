import {useState, type FormEvent} from 'react';
import {Link, useNavigate} from 'react-router';
import {ArrowRight, Handmade, Icon, Retry, Store, Truck} from '@/components/glaze/icon';
import {Button} from '@/components/glaze/ui/button';
import {Input} from '@/components/glaze/ui/input';
import {ProductGrid} from '@/components/shop/product-card';
import {productPhoto, totalStock, type Category} from '@/data/products';
import {useCatalog} from '@/lib/catalog';
import {useLocale} from '@/lib/i18n/locale-context';
import {useLabels} from '@/lib/i18n/use-labels';
import {useDocumentTitle} from '@/lib/use-title';

const popular = [
  {label: 'home.popular1', q: 'Kemeja pria'},
  {label: 'home.popular2', q: 'Batik tulis'},
  {label: 'home.popular3', q: 'Sutra'},
  {label: 'home.popular4', q: 'Outer'},
] as const;

const promises = [
  {icon: Handmade, title: 'home.promise1.title', text: 'home.promise1.text'},
  {icon: Truck, title: 'home.promise2.title', text: 'home.promise2.text'},
  {icon: Retry, title: 'home.promise3.title', text: 'home.promise3.text'},
  {icon: Store, title: 'home.promise4.title', text: 'home.promise4.text'},
] as const;

const fullBleed = 'mx-auto w-full max-w-288 px-4';

function SectionHead({id, title, href, linkLabel}: {id: string; title: string; href: string; linkLabel: string}) {
  return <div className="flex items-end justify-between gap-3">
    <h2 id={id} className="type-heading text-text-1">{title}</h2>
    <Button render={<Link to={href}/>} nativeButton={false} variant="ghost" size="sm">{linkLabel}<Icon icon={ArrowRight}/></Button>
  </div>;
}

export function HomePage() {
  useDocumentTitle();
  const {t} = useLocale();
  const labels = useLabels();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const {products} = useCatalog();
  const inStock = products.filter(p => totalStock(p) > 0);
  const formal = inStock.filter(p => p.occasions.includes('formal')).slice(0, 4);
  const casual = inStock.filter(p => p.occasions.includes('kasual')).slice(0, 4);
  const categoryCovers = (Object.keys(labels.category) as Category[]).flatMap(c => {
    const cover = products.find(p => p.category === c);
    return cover ? [{category: c, cover}] : [];
  });

  const search = (e: FormEvent) => {
    e.preventDefault();
    navigate(query.trim() ? `/katalog?q=${encodeURIComponent(query.trim())}` : '/katalog');
  };

  return <div className="flex flex-col gap-16 pb-8 md:gap-20">
    <section className="mx-auto flex w-full max-w-3xl flex-col items-center gap-6 px-4 pt-12 text-center md:pt-20">
      <h1 className="type-title text-text-1">{t('home.title')}</h1>
      <form role="search" onSubmit={search} className="flex w-full max-w-xl gap-2">
        <Input mode="search" value={query} onValueChange={setQuery} placeholder={t('home.searchPlaceholder')} aria-label={t('search.label')} className="flex-1"/>
        <Button type="submit">{t('home.searchButton')}</Button>
      </form>
      <nav aria-label={t('home.popularAria')} className="flex flex-wrap justify-center gap-2">
        {popular.map(p => <Button key={p.q} render={<Link to={`/katalog?q=${encodeURIComponent(p.q)}`}/>} nativeButton={false} variant="secondary" size="sm">{t(p.label)}</Button>)}
      </nav>
      <nav aria-label={t('home.categoriesAria')} className="w-full pt-4">
        <ul className="grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-6">
          {categoryCovers.map(({category, cover}) => <li key={category}>
            <Link to={`/katalog?kategori=${category}`} className="group flex flex-col items-center gap-2 rounded-panel type-label text-text-1">
              <span className="size-20 overflow-hidden rounded-pill bg-field md:size-24">
                <img src={productPhoto(cover.id)} alt="" width={720} height={720} loading="lazy" decoding="async" onLoad={e => { e.currentTarget.dataset.loaded = ''; }} className="size-full object-cover opacity-0 transition-[opacity,scale] duration-(--dur-slide) ease-out data-loaded:opacity-100 motion-safe:group-hover:scale-105"/>
              </span>
              {labels.category[category]}
            </Link>
          </li>)}
        </ul>
      </nav>
    </section>

    <section aria-label={t('home.promisesAria')} className="bg-shell">
      <ul className={`${fullBleed} grid grid-cols-2 gap-6 py-8 md:grid-cols-4`}>
        {promises.map(p => <li key={p.title} className="flex items-start gap-3">
          <Icon icon={p.icon} size={20} className="mt-0.5 shrink-0 text-text-2"/>
          <div>
            <p className="type-label text-text-1">{t(p.title)}</p>
            <p className="type-body-sm text-text-2">{t(p.text)}</p>
          </div>
        </li>)}
      </ul>
    </section>

    <section aria-labelledby="formal" className={`${fullBleed} flex flex-col gap-6`}>
      <SectionHead id="formal" title={t('home.formal')} href="/katalog" linkLabel={t('home.seeAll')}/>
      <ProductGrid products={formal} label={t('home.formal')}/>
    </section>

    <section data-theme="dark">
      <div className="glaze bg-page text-text-1">
        <div className={`${fullBleed} grid items-center gap-8 py-16 md:grid-cols-12 md:gap-16 md:py-20`}>
          <div className="grid grid-cols-2 gap-3 md:col-span-7">
            {['runway-1', 'runway-2'].map((name, i) => <img key={name} src={`/images/campaign/${name}.webp`} alt={t('home.runwayPhoto')} width={720} height={1280} loading="lazy" decoding="async" onLoad={e => { e.currentTarget.dataset.loaded = ''; }} className={`aspect-9/16 w-full rounded-panel object-cover opacity-0 transition-opacity duration-(--dur-slide) ease-out data-loaded:opacity-100 ${i === 1 ? 'mt-10' : ''}`}/>)}
          </div>
          <div className="flex flex-col items-start gap-4 md:col-span-5">
            <h2 className="type-title text-text-1">{t('home.ifw')}</h2>
            <p className="max-w-measure-hint type-body text-text-2">{t('home.ifwText')}</p>
            <Button render={<Link to="/katalog?q=sutra"/>} nativeButton={false} variant="secondary">{t('home.explore')}</Button>
          </div>
        </div>
      </div>
    </section>

    <section aria-labelledby="kasual" className={`${fullBleed} flex flex-col gap-6`}>
      <SectionHead id="kasual" title={t('home.casual')} href="/katalog" linkLabel={t('home.seeAll')}/>
      <ProductGrid products={casual} label={t('home.casual')}/>
    </section>

    <section className="bg-shell">
      <div className={`${fullBleed} grid items-center gap-8 py-16 md:grid-cols-12 md:gap-16 md:py-20`}>
        <div className="grid grid-cols-2 gap-3 md:col-span-6">
          {['spotlight-1', 'spotlight-2'].map((name, i) => <img key={name} src={`/images/campaign/${name}.webp`} alt={t('home.spotlightPhoto')} width={720} height={1280} loading="lazy" decoding="async" onLoad={e => { e.currentTarget.dataset.loaded = ''; }} className={`aspect-9/16 w-full rounded-panel object-cover opacity-0 transition-opacity duration-(--dur-slide) ease-out data-loaded:opacity-100 ${i === 1 ? 'mt-10' : ''}`}/>)}
        </div>
        <div className="flex flex-col gap-4 md:col-span-6">
          <h2 className="type-title text-text-1">{t('home.mission')}</h2>
          <p className="max-w-measure-hint type-body text-text-2">{t('home.missionText')}</p>
          <dl className="flex gap-10 pt-2">
            <div className="flex flex-col-reverse gap-1"><dt className="type-caption text-text-2">{t('home.statOutlets')}</dt><dd className="type-heading text-text-1">9</dd></div>
            <div className="flex flex-col-reverse gap-1"><dt className="type-caption text-text-2">{t('home.statOrigin')}</dt><dd className="type-heading text-text-1">{t('home.statOriginValue')}</dd></div>
          </dl>
        </div>
      </div>
    </section>
  </div>;
}