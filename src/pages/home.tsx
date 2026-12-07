import {useState, type FormEvent} from 'react';
import {Link, useNavigate} from 'react-router';
import {ArrowRight, Handmade, Icon, Retry, Store, Truck} from '@/components/glaze/icon';
import {Button} from '@/components/glaze/ui/button';
import {DataList, DataListItem, DataListLabel, DataListValue} from '@/components/glaze/ui/data-list';
import {Input} from '@/components/glaze/ui/input';
import {ProductGrid} from '@/components/shop/product-card';
import {ProductImage} from '@/components/shop/product-image';
import {categoryLabels, totalStock, type Category} from '@/data/products';
import {useCatalog} from '@/lib/catalog';
import {useDocumentTitle} from '@/lib/use-title';

const popular = ['Kemeja batik pria', 'Kebaya modern', 'Batik tulis Solo', 'Selendang sutra'];

const promises = [
  {icon: Handmade, title: 'Dibuat tangan pengrajin Solo', text: 'Batik tulis dan cap asli'},
  {icon: Truck, title: 'Gratis ongkir', text: 'Belanja minimal Rp 1.000.000'},
  {icon: Retry, title: 'Tukar ukuran mudah', text: 'Dalam 7 hari'},
  {icon: Store, title: 'Showroom dan outlet', text: 'Bintaro, Solo, Jakarta, Surabaya'},
];

function SectionHead({id, title, href, linkLabel}: {id: string; title: string; href: string; linkLabel: string}) {
  return <div className="flex items-end justify-between gap-3">
    <h2 id={id} className="type-heading text-text-1">{title}</h2>
    <Button render={<Link to={href}/>} nativeButton={false} variant="ghost" size="sm">{linkLabel}<Icon icon={ArrowRight}/></Button>
  </div>;
}

export function HomePage() {
  useDocumentTitle();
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
      <h1 className="type-title text-text-1">Mau cari batik apa hari ini?</h1>
      <form role="search" onSubmit={search} className="flex w-full max-w-xl gap-2">
        <Input mode="search" value={query} onValueChange={setQuery} placeholder="Coba: kemeja batik pria untuk kondangan" aria-label="Cari batik" className="flex-1"/>
        <Button type="submit">Cari</Button>
      </form>
      <div className="flex flex-col items-center gap-3">
        <nav aria-label="Pencarian populer" className="flex flex-wrap justify-center gap-2">
          {popular.map(p => <Button key={p} render={<Link to={`/katalog?q=${encodeURIComponent(p)}`}/>} nativeButton={false} variant="secondary" size="sm">{p}</Button>)}
        </nav>
        <nav aria-label="Kategori" className="flex flex-wrap justify-center gap-2">
          {(Object.keys(categoryLabels) as Category[]).map(c => <Button key={c} render={<Link to={`/katalog?kategori=${c}`}/>} nativeButton={false} variant="ghost" size="sm">{categoryLabels[c]}</Button>)}
        </nav>
      </div>
    </section>

    <ul aria-label="Janji kami" className="mx-auto grid w-full max-w-288 grid-cols-2 gap-6 px-4 md:grid-cols-4">
      {promises.map(p => <li key={p.title} className="flex items-start gap-2">
        <Icon icon={p.icon} size={20} className="text-text-2"/>
        <div>
          <p className="type-label text-text-1">{p.title}</p>
          <p className="type-body-sm text-text-2">{p.text}</p>
        </div>
      </li>)}
    </ul>

    <section aria-labelledby="terbaru" className="mx-auto flex w-full max-w-288 flex-col gap-4 px-4">
      <SectionHead id="terbaru" title="Koleksi terbaru" href="/katalog" linkLabel="Lihat semua"/>
      <ProductGrid products={newest} label="Koleksi terbaru"/>
    </section>

    <section data-theme="dark">
      <div className="glaze border-y border-line-faint bg-page text-text-1">
        <div className="mx-auto grid max-w-288 items-center gap-8 px-4 py-12 md:grid-cols-2">
          <ProductImage label="Foto runway" motif="runway" className="aspect-16/9"/>
          <div className="flex flex-col items-start gap-3">
            <h2 className="type-title text-text-1">Indonesia Fashion Week 2026</h2>
            <p className="max-w-measure-hint type-body text-text-2">Koleksi runway kami: motif yang dipakai, inspirasinya, dan pengrajin di baliknya.</p>
            <Button render={<Link to="/katalog?q=sutra"/>} nativeButton={false} variant="secondary">Jelajahi koleksi</Button>
          </div>
        </div>
      </div>
    </section>

    <section aria-labelledby="dicari" className="mx-auto flex w-full max-w-288 flex-col gap-4 px-4">
      <SectionHead id="dicari" title="Paling banyak dicari" href="/katalog" linkLabel="Lihat semua"/>
      <ProductGrid products={loved} label="Paling banyak dicari"/>
    </section>

    <section className="mx-auto grid w-full max-w-288 items-center gap-8 px-4 md:grid-cols-2">
      <ProductImage label="Foto pengrajin" motif="pengrajin" className="aspect-4/3"/>
      <div className="flex flex-col gap-3">
        <h2 className="type-title text-text-1">Melestarikan budaya, memberdayakan pengrajin lokal.</h2>
        <p className="max-w-measure-hint type-body text-text-2">Batik Riana Kesuma menghadirkan nilai budaya dalam setiap karya, dan memberdayakan pengrajin batik lokal agar warisan ini terus hidup untuk generasi mendatang.</p>
        <DataList>
          <DataListItem><DataListLabel>Showroom dan outlet</DataListLabel><DataListValue>9</DataListValue></DataListItem>
          <DataListItem><DataListLabel>Asal pengrajin</DataListLabel><DataListValue>Solo dan Lasem</DataListValue></DataListItem>
        </DataList>
      </div>
    </section>
  </div>;
}
