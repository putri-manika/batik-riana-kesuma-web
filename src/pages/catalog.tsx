import {useEffect, useMemo, useState} from 'react';
import {Link, useSearchParams} from 'react-router';
import {Alert, AlertDescription, AlertTitle} from '@/components/glaze/ui/alert';
import {Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator} from '@/components/glaze/ui/breadcrumb';
import {Button} from '@/components/glaze/ui/button';
import {Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle} from '@/components/glaze/ui/empty-state';
import {FilterBar, FilterBarClear, FilterBarSearch, FilterBarSelect, FilterToggle, useFilteredRows, type FacetField} from '@/components/glaze/ui/filter-bar';
import {SegmentedControl, SegmentedControlItem} from '@/components/glaze/ui/segmented-control';
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '@/components/glaze/ui/select';
import {ProductGrid} from '@/components/shop/product-card';
import {budgets, categoryLabels, matchesText, sizeOrder, sortProducts, totalStock, type Category, type Product, type SortKey} from '@/data/products';
import {useCatalog} from '@/lib/catalog';
import {useLocale} from '@/lib/i18n/locale-context';
import type {MessageKey} from '@/lib/i18n/messages';
import {useLabels} from '@/lib/i18n/use-labels';
import {useDocumentTitle} from '@/lib/use-title';

type Sort = SortKey;
const sortKeys: {value: Sort; label: MessageKey}[] = [
  {value: 'terbaru', label: 'catalog.sort.newest'},
  {value: 'termurah', label: 'catalog.sort.priceAsc'},
  {value: 'termahal', label: 'catalog.sort.priceDesc'},
  {value: 'rating', label: 'catalog.sort.rating'},
];

const fields: FacetField<Product>[] = [
  {id: 'acara', value: p => p.occasions},
  {id: 'ukuran', value: p => (Object.keys(p.stock) as (keyof Product['stock'])[]).filter(s => (p.stock[s] ?? 0) > 0)},
  {id: 'warna', value: p => p.colours},
  {id: 'teknik', value: p => p.technique},
  {id: 'harga', value: p => budgets.filter(b => b.test(p.price)).map(b => b.value)},
];

function CatalogCount({shown, total}: {shown: number; total: number}) {
  const {t} = useLocale();
  const f = (n: number) => n.toLocaleString('id-ID');
  const products = t('catalog.products');
  const of = t('catalog.of');
  const text = shown === total ? `${f(total)} ${products}` : `${f(shown)} ${of} ${f(total)} ${products}`;
  const [said, setSaid] = useState(text);
  useEffect(() => {
    const id = window.setTimeout(() => setSaid(text), 500);
    return () => window.clearTimeout(id);
  }, [text]);
  return <div className="ms-auto shrink-0 type-caption whitespace-nowrap text-text-2 data">
    <span aria-hidden>{shown === total ? <><span className="text-text-1">{f(total)}</span> {products}</> : <><span className="text-text-1">{f(shown)}</span> {of} {f(total)} {products}</>}</span>
    <span role="status" className="sr-only">{said}</span>
  </div>;
}

export function CatalogPage() {
  const {t} = useLocale();
  const labels = useLabels();
  const {products, status} = useCatalog();
  const allColours = useMemo(() => [...new Set(products.flatMap(p => p.colours))].sort(), [products]);
  const [params, setParams] = useSearchParams();
  const rawCat = params.get('kategori');
  const category: Category | 'semua' = rawCat && rawCat in categoryLabels ? (rawCat as Category) : 'semua';
  const search = params.get('q') ?? '';
  const inStock = params.get('stok') === '1';

  const [acara, setAcara] = useState<string[]>([]);
  const [ukuran, setUkuran] = useState<string[]>([]);
  const [warna, setWarna] = useState<string[]>([]);
  const [teknik, setTeknik] = useState<string[]>([]);
  const [harga, setHarga] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>('terbaru');

  const setSearch = (value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set('q', value); else next.delete('q');
    setParams(next, {replace: true});
  };
  const setInStock = (pressed: boolean) => {
    const next = new URLSearchParams(params);
    if (pressed) next.set('stok', '1'); else next.delete('stok');
    setParams(next, {replace: true});
  };

  const inCategory = useMemo(() => (category === 'semua' ? products : products.filter(p => p.category === category)), [category, products]);
  const where = useMemo(() => [inStock && ((p: Product) => totalStock(p) > 0)], [inStock]);
  const filters = useMemo(() => ({acara, ukuran, warna, teknik, harga: harga ? [harga] : null}), [acara, ukuran, warna, teknik, harga]);
  const {rows, counts} = useFilteredRows(inCategory, {search, match: matchesText, fields, filters, where});

  const sorted = useMemo(() => sortProducts(rows, sort), [rows, sort]);

  const anySet = !!search || inStock || acara.length > 0 || ukuran.length > 0 || warna.length > 0 || teknik.length > 0 || !!harga;
  const clear = () => {
    const next = new URLSearchParams(params);
    next.delete('q');
    next.delete('stok');
    setParams(next, {replace: true});
    setAcara([]); setUkuran([]); setWarna([]); setTeknik([]); setHarga(null);
  };
  const setCategory = (value: string) => {
    const next = new URLSearchParams(params);
    if (value === 'semua') next.delete('kategori'); else next.set('kategori', value);
    setParams(next, {replace: true});
  };
  const title = category === 'semua' ? t('nav.all') : labels.category[category];
  useDocumentTitle(title);
  const opts = (id: string, values: string[], label: (v: string) => string = v => v) => values.map(v => ({value: v, label: label(v), count: counts[id]?.[v] ?? 0}));
  const sortItems = sortKeys.map(s => ({value: s.value, label: t(s.label)}));

  return <div className="mx-auto flex max-w-288 flex-col gap-5 px-4 pt-6">
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem><BreadcrumbLink render={<Link to="/"/>}>{t('nav.home')}</BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator/>
        <BreadcrumbItem><BreadcrumbPage>{title}</BreadcrumbPage></BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>

    <h1 className="type-title text-text-1">{title}</h1>

    {status === 'offline' && <Alert status="neutral">
      <AlertTitle>{t('catalog.offlineTitle')}</AlertTitle>
      <AlertDescription>{t('catalog.offlineText')}</AlertDescription>
    </Alert>}

    <div className="-mx-4 overflow-x-auto px-4 py-1">
      <div className="w-max">
        <SegmentedControl value={category} onValueChange={setCategory} aria-label={t('catalog.categoryAria')}>
          <SegmentedControlItem value="semua">{t('catalog.all')}</SegmentedControlItem>
          {(Object.keys(labels.category) as Category[]).map(c => <SegmentedControlItem key={c} value={c}>{labels.category[c]}</SegmentedControlItem>)}
        </SegmentedControl>
      </div>
    </div>

    <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
      <FilterBar aria-label={t('catalog.filterAria')} className="min-w-0 flex-1">
        <FilterBarSearch value={search} onValueChange={setSearch} placeholder={t('catalog.searchPlaceholder')} aria-label={t('catalog.searchAria')}/>
        <FilterBarSelect label={t('catalog.occasion')} allLabel={t('catalog.all')} multiple options={opts('acara', Object.keys(labels.occasion), v => labels.occasion[v as keyof typeof labels.occasion])} value={acara} onValueChange={setAcara}/>
        <FilterBarSelect label={t('catalog.budget')} allLabel={t('catalog.all')} options={budgets.map(b => ({value: b.value, label: labels.budget[b.value], count: counts.harga?.[b.value] ?? 0}))} value={harga} onValueChange={setHarga}/>
        <FilterBarSelect label={t('catalog.size')} allLabel={t('catalog.all')} multiple options={opts('ukuran', sizeOrder)} value={ukuran} onValueChange={setUkuran}/>
        <FilterBarSelect label={t('catalog.colour')} allLabel={t('catalog.all')} multiple options={opts('warna', allColours, v => labels.colour[v] ?? v)} value={warna} onValueChange={setWarna}/>
        <FilterBarSelect label={t('catalog.technique')} allLabel={t('catalog.all')} multiple options={opts('teknik', Object.keys(labels.technique), v => labels.technique[v as keyof typeof labels.technique])} value={teknik} onValueChange={setTeknik}/>
        <FilterToggle pressed={inStock} onPressedChange={setInStock}>{t('catalog.inStock')}</FilterToggle>
        <CatalogCount shown={sorted.length} total={inCategory.length}/>
        {anySet && <FilterBarClear onClick={clear}>{t('catalog.clearAll')}</FilterBarClear>}
      </FilterBar>
      <div className="w-full sm:w-48 lg:shrink-0">
        <Select items={sortItems} value={sort} onValueChange={v => v && setSort(v as Sort)} size="sm">
          <SelectTrigger size="sm" aria-label={t('catalog.sortAria')}><SelectValue placeholder={t('catalog.sortAria')}/></SelectTrigger>
          <SelectContent>{sortItems.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>
    </div>

    {sorted.length > 0
      ? <ProductGrid products={sorted} label={title}/>
      : <Empty reason="no-results">
          <EmptyHeader>
            <EmptyTitle>{t('catalog.emptyTitle')}</EmptyTitle>
            <EmptyDescription>{t('catalog.emptyText')}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent><Button variant="secondary" size="sm" onClick={clear}>{t('catalog.emptyClear')}</Button></EmptyContent>
        </Empty>}
  </div>;
}