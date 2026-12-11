import {useState, type FormEvent} from 'react';
import {Link, useNavigate} from 'react-router';
import {ArrowRight, Handmade, Icon, Retry, Store, Truck} from '@/components/glaze/icon';
import {Button} from '@/components/glaze/ui/button';
import {DataList, DataListItem, DataListLabel, DataListValue} from '@/components/glaze/ui/data-list';
import {Input} from '@/components/glaze/ui/input';
import {ProductGrid} from '@/components/shop/product-card';
import {ProductImage} from '@/components/shop/product-image';
import {totalStock, type Category} from '@/data/products';
import {useCatalog} from '@/lib/catalog';
import {useLocale} from '@/lib/i18n/locale-context';
import {useLabels} from '@/lib/i18n/use-labels';
import {useDocumentTitle} from '@/lib/use-title';

const popular = [
  {label: 'home.popular1', q: 'Kemeja batik pria'},
  {label: 'home.popular2', q: 'Kebaya modern'},
  {label: 'home.popular3', q: 'Batik tulis Solo'},
  {label: 'home.popular4', q: 'Selendang sutra'},
] as const;

const promises = [
  {icon: Handmade, title: 'home.promise1.title', text: 'home.promise1.text'},
  {icon: Truck, title: 'home.promise2.title', text: 'home.promise2.text'},
  {icon: Retry, title: 'home.promise3.title', text: 'home.promise3.text'},
  {icon: Store, title: 'home.promise4.title', text: 'home.promise4.text'},
] as const;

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
  const newest = products.filter(p => totalStock(p) > 0).filter(p => p.isNew || p.originalPrice).slice(0, 4);
  const newestIds = new Set(newest.map(p => p.id));
  const loved = [...products].filter(p => totalStock(p) > 0 && !newestIds.has(p.id)).sort((a, b) => b.reviews - a.reviews).slice(0, 4);

  const search = (e: FormEvent) => {
    e.preventDefault();
    navigate(query.trim() ? `/katalog?q=${encodeURIComponent(query.trim())}` : '/katalog');
  };

  return <div className="flex flex-col gap-12 pb-8">
    <section className="mx-auto flex w-full max-w-3xl flex-col items-center gap-5 px-4 pt-10 text-center">
      <h1 className="type-title text-text-1">{t('home.title')}</h1>
      <form role="search" onSubmit={search} className="flex w-full max-w-xl gap-2">
        <Input mode="search" value={query} onValueChange={setQuery} placeholder={t('home.searchPlaceholder')} aria-label={t('search.label')} className="flex-1"/>
        <Button type="submit">{t('home.searchButton')}</Button>
      </form>
      <div className="flex flex-col items-center gap-3">
        <nav aria-label={t('home.popularAria')} className="flex flex-wrap justify-center gap-2">
          {popular.map(p => <Button key={p.q} render={<Link to={`/katalog?q=${encodeURIComponent(p.q)}`}/>} nativeButton={false} variant="secondary" size="sm">{t(p.label)}</Button>)}
        </nav>
        <nav aria-label={t('home.categoriesAria')} className="flex flex-wrap justify-center gap-2">
          {(Object.keys(labels.category) as Category[]).map(c => <Button key={c} render={<Link to={`/katalog?kategori=${c}`}/>} nativeButton={false} variant="ghost" size="sm">{labels.category[c]}</Button>)}
        </nav>
      </div>
    </section>

    <ul aria-label={t('home.promisesAria')} className="mx-auto grid w-full max-w-288 grid-cols-2 gap-6 px-4 md:grid-cols-4">
      {promises.map(p => <li key={p.title} className="flex items-start gap-2">
        <Icon icon={p.icon} size={20} className="text-text-2"/>
        <div>
          <p className="type-label text-text-1">{t(p.title)}</p>
          <p className="type-body-sm text-text-2">{t(p.text)}</p>
        </div>
      </li>)}
    </ul>

    <section aria-labelledby="terbaru" className="mx-auto flex w-full max-w-288 flex-col gap-4 px-4">
      <SectionHead id="terbaru" title={t('home.newest')} href="/katalog" linkLabel={t('home.seeAll')}/>
      <ProductGrid products={newest} label={t('home.newest')}/>
    </section>

    <section data-theme="dark">
      <div className="glaze border-y border-line-faint bg-page text-text-1">
        <div className="mx-auto grid max-w-288 items-center gap-8 px-4 py-12 md:grid-cols-2">
          <ProductImage label={t('home.runwayPhoto')} motif="runway" className="aspect-16/9"/>
          <div className="flex flex-col items-start gap-3">
            <h2 className="type-title text-text-1">{t('home.ifw')}</h2>
            <p className="max-w-measure-hint type-body text-text-2">{t('home.ifwText')}</p>
            <Button render={<Link to="/katalog?q=sutra"/>} nativeButton={false} variant="secondary">{t('home.explore')}</Button>
          </div>
        </div>
      </div>
    </section>

    <section aria-labelledby="dicari" className="mx-auto flex w-full max-w-288 flex-col gap-4 px-4">
      <SectionHead id="dicari" title={t('home.mostSearched')} href="/katalog" linkLabel={t('home.seeAll')}/>
      <ProductGrid products={loved} label={t('home.mostSearched')}/>
    </section>

    <section className="mx-auto grid w-full max-w-288 items-center gap-8 px-4 md:grid-cols-2">
      <ProductImage label={t('home.artisanPhoto')} motif="pengrajin" className="aspect-4/3"/>
      <div className="flex flex-col gap-3">
        <h2 className="type-title text-text-1">{t('home.mission')}</h2>
        <p className="max-w-measure-hint type-body text-text-2">{t('home.missionText')}</p>
        <DataList>
          <DataListItem><DataListLabel>{t('home.statOutlets')}</DataListLabel><DataListValue>9</DataListValue></DataListItem>
          <DataListItem><DataListLabel>{t('home.statOrigin')}</DataListLabel><DataListValue>{t('home.statOriginValue')}</DataListValue></DataListItem>
        </DataList>
      </div>
    </section>
  </div>;
}