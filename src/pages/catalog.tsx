import {useEffect, useMemo, useState} from 'react';
import {useSearchParams} from 'react-router';
import {Filter, Icon, Sparkle} from '@/components/glaze/icon';
import {Alert, AlertDescription, AlertTitle} from '@/components/glaze/ui/alert';
import {Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator} from '@/components/glaze/ui/breadcrumb';
import {Button} from '@/components/glaze/ui/button';
import {Chip, ChipGroup} from '@/components/glaze/ui/chip';
import {Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle} from '@/components/glaze/ui/empty-state';
import {FilterBar, FilterBarClear, FilterBarSearch, FilterBarSelect, FilterToggle, useFilteredRows, type FacetField} from '@/components/glaze/ui/filter-bar';
import {ScrollArea} from '@/components/glaze/ui/scroll-area';
import {SegmentedControl, SegmentedControlItem} from '@/components/glaze/ui/segmented-control';
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '@/components/glaze/ui/select';
import {Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetSection, SheetTitle} from '@/components/glaze/ui/sheet';
import {ProductGrid} from '@/components/shop/product-card';
import {budgets, categoryLabels, IFW_COLLECTION_SLUG, isIfwProduct, matchesText, sizeOrder, sortKeys as validSortKeys, sortProducts, totalStock, type Category, type Product, type SortKey} from '@/data/products';
import {useCatalog} from '@/lib/catalog';
import {useLocale} from '@/lib/i18n/locale-context';
import type {MessageKey} from '@/lib/i18n/messages';
import {useLabels} from '@/lib/i18n/use-labels';
import {useNavLink} from '@/lib/use-nav-link';
import {openAssistant} from '@/lib/search-intent';
import {buildCatalogSeo} from '@shared/seo';
import {SITE_URL, usePageSeo} from '@/lib/use-seo';

type Sort = SortKey;
const sortKeys: {value: Sort; label: MessageKey}[] = [
  {value: 'terbaru', label: 'catalog.sort.newest'},
  {value: 'termurah', label: 'catalog.sort.priceAsc'},
  {value: 'termahal', label: 'catalog.sort.priceDesc'},
];

const materialOf = (p: Product) => (p.material ? [p.material.replace(/ \(.*\)$/, '')] : []);

const fields: FacetField<Product>[] = [
  {id: 'acara', value: p => p.occasions},
  {id: 'ukuran', value: p => (Object.keys(p.stock) as (keyof Product['stock'])[]).filter(s => (p.stock[s] ?? 0) > 0)},
  {id: 'warna', value: p => p.colours},
  {id: 'bahan', value: materialOf},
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
  const {t, locale} = useLocale();
  const labels = useLabels();
  const link = useNavLink();
  const {products, status} = useCatalog();
  const allColours = useMemo(() => [...new Set(products.flatMap(p => p.colours))].sort(), [products]);
  const allMaterials = useMemo(() => [...new Set(products.flatMap(materialOf))].sort(), [products]);
  const [params, setParams] = useSearchParams();
  const rawCat = params.get('kategori');
  const isIfw = rawCat === IFW_COLLECTION_SLUG;
  const category: Category | typeof IFW_COLLECTION_SLUG | 'semua' = isIfw
    ? IFW_COLLECTION_SLUG
    : rawCat && rawCat in categoryLabels ? (rawCat as Category) : 'semua';
  const search = params.get('q') ?? '';
  const inStock = params.get('stok') === '1';

  const acaraKey = params.getAll('acara').join(',');
  const acara = useMemo(() => (acaraKey ? acaraKey.split(',') : []), [acaraKey]);
  const ukuranKey = params.getAll('ukuran').join(',');
  const ukuran = useMemo(() => (ukuranKey ? ukuranKey.split(',') : []), [ukuranKey]);
  const warnaKey = params.getAll('warna').join(',');
  const warna = useMemo(() => (warnaKey ? warnaKey.split(',') : []), [warnaKey]);
  const bahanKey = params.getAll('bahan').join(',');
  const bahan = useMemo(() => (bahanKey ? bahanKey.split(',') : []), [bahanKey]);
  const rawHarga = params.get('harga');
  const harga = rawHarga && budgets.some(b => b.value === rawHarga) ? rawHarga : null;
  const rawSort = params.get('urut');
  const sort: Sort = rawSort && (validSortKeys as string[]).includes(rawSort) ? (rawSort as Sort) : 'terbaru';
  const [filterOpen, setFilterOpen] = useState(false);

  const toggleItem = (list: string[], value: string) => (list.includes(value) ? list.filter(x => x !== value) : [...list, value]);

  const setListParam = (key: string, values: string[]) => {
    const next = new URLSearchParams(params);
    next.delete(key);
    for (const v of values) next.append(key, v);
    setParams(next, {replace: true});
  };
  const setSearch = (value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set('q', value); else next.delete('q');
    setParams(next, {replace: true});
  };
  const setAcara = (values: string[]) => setListParam('acara', values);
  const setUkuran = (values: string[]) => setListParam('ukuran', values);
  const setWarna = (values: string[]) => setListParam('warna', values);
  const setBahan = (values: string[]) => setListParam('bahan', values);
  const setHarga = (value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set('harga', value); else next.delete('harga');
    setParams(next, {replace: true});
  };
  const setSort = (value: Sort) => {
    const next = new URLSearchParams(params);
    if (value === 'terbaru') next.delete('urut'); else next.set('urut', value);
    setParams(next, {replace: true});
  };
  const setInStock = (pressed: boolean) => {
    const next = new URLSearchParams(params);
    if (pressed) next.set('stok', '1'); else next.delete('stok');
    setParams(next, {replace: true});
  };

  const inCategory = useMemo(() => {
    if (category === 'semua') return products;
    if (category === IFW_COLLECTION_SLUG) return products.filter(isIfwProduct);
    return products.filter(p => p.category === category);
  }, [category, products]);
  const where = useMemo(() => [inStock && ((p: Product) => totalStock(p) > 0)], [inStock]);
  const filters = useMemo(() => ({acara, ukuran, warna, bahan, harga: harga ? [harga] : null}), [acara, ukuran, warna, bahan, harga]);
  const {rows, counts} = useFilteredRows(inCategory, {search, match: matchesText, fields, filters, where});

  const sorted = useMemo(() => sortProducts(rows, sort), [rows, sort]);

  const activeFilterCount = (inStock ? 1 : 0) + acara.length + ukuran.length + warna.length + bahan.length + (harga ? 1 : 0);
  const anySet = !!search || activeFilterCount > 0;
  const clear = () => {
    const next = new URLSearchParams(params);
    next.delete('q');
    next.delete('stok');
    next.delete('acara');
    next.delete('ukuran');
    next.delete('warna');
    next.delete('bahan');
    next.delete('harga');
    setParams(next, {replace: true});
  };
  const setCategory = (value: string) => {
    const next = new URLSearchParams(params);
    if (value === 'semua') next.delete('kategori'); else next.set('kategori', value);
    setParams(next, {replace: true});
  };
  const title = category === 'semua'
    ? t('nav.all')
    : category === IFW_COLLECTION_SLUG
      ? t('catalog.ifwTitle')
      : labels.category[category];
  usePageSeo(buildCatalogSeo({
    title,
    categorySlug: category === 'semua' ? undefined : category,
    totalCount: inCategory.length,
    hasSearchOrFilters: anySet,
    locale,
    homeLabel: t('nav.home'),
  }, SITE_URL));
  const opts = (id: string, values: string[], label: (v: string) => string = v => v) => values.map(v => ({value: v, label: label(v), count: counts[id]?.[v] ?? 0}));
  const sortItems = sortKeys.map(s => ({value: s.value, label: t(s.label)}));

  return <div className="mx-auto flex max-w-288 flex-col gap-5 px-4 pt-6">
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem><BreadcrumbLink render={<a {...link('/', {viewTransition: true})}/>}>{t('nav.home')}</BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator/>
        <BreadcrumbItem><BreadcrumbPage>{title}</BreadcrumbPage></BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>

    <div className="flex items-baseline justify-between gap-3">
      <h1 className="type-title text-text-1">{title}</h1>
      <CatalogCount shown={sorted.length} total={inCategory.length}/>
    </div>

    {status === 'offline' && <Alert status="neutral">
      <AlertTitle>{t('catalog.offlineTitle')}</AlertTitle>
      <AlertDescription>{t('catalog.offlineText')}</AlertDescription>
    </Alert>}

    <ScrollArea orientation="horizontal" className="-mx-4" viewportClassName="px-4 pt-1 pb-1 pointer-fine:pb-3">
      <div className="w-max">
        <SegmentedControl value={category} onValueChange={setCategory} aria-label={t('catalog.categoryAria')}>
          <SegmentedControlItem value="semua">{t('catalog.all')}</SegmentedControlItem>
          <SegmentedControlItem value={IFW_COLLECTION_SLUG}>{t('catalog.ifwTab')}</SegmentedControlItem>
          {(Object.keys(labels.category) as Category[]).map(c => <SegmentedControlItem key={c} value={c}>{labels.category[c]}</SegmentedControlItem>)}
        </SegmentedControl>
      </div>
    </ScrollArea>

    <div className="flex flex-col gap-2 md:flex-row md:items-start md:gap-3">
      <FilterBar aria-label={t('catalog.filterAria')} className="min-w-0 flex-1">
        <FilterBarSearch value={search} onValueChange={setSearch} placeholder={t('catalog.searchPlaceholder')} aria-label={t('catalog.searchAria')}/>

        <div className="hidden md:contents">
          <FilterBarSelect label={t('catalog.occasion')} allLabel={t('catalog.all')} multiple options={opts('acara', Object.keys(labels.occasion), v => labels.occasion[v as keyof typeof labels.occasion])} value={acara} onValueChange={setAcara}/>
          <FilterBarSelect label={t('catalog.budget')} allLabel={t('catalog.all')} options={budgets.map(b => ({value: b.value, label: labels.budget[b.value], count: counts.harga?.[b.value] ?? 0}))} value={harga} onValueChange={setHarga}/>
          <FilterBarSelect label={t('catalog.size')} allLabel={t('catalog.all')} multiple options={opts('ukuran', sizeOrder)} value={ukuran} onValueChange={setUkuran}/>
          <FilterBarSelect label={t('catalog.colour')} allLabel={t('catalog.all')} multiple options={opts('warna', allColours, v => labels.colour[v] ?? v)} value={warna} onValueChange={setWarna}/>
          <FilterBarSelect label={t('catalog.material')} allLabel={t('catalog.all')} multiple options={opts('bahan', allMaterials)} value={bahan} onValueChange={setBahan}/>
          <FilterToggle pressed={inStock} onPressedChange={setInStock}>{t('catalog.inStock')}</FilterToggle>
          {anySet && <FilterBarClear onClick={clear}>{t('catalog.clearAll')}</FilterBarClear>}
        </div>
      </FilterBar>

      <div className="flex items-center justify-between gap-2 md:block md:w-44 md:shrink-0">
        <div className="flex items-center gap-1.5 md:hidden">
          <Button variant="secondary" size="sm" onClick={() => setFilterOpen(true)}>
            <Icon icon={Filter}/>
            {t('catalog.filterButton')}
            {activeFilterCount > 0 && <span className="data">({activeFilterCount})</span>}
          </Button>
          {anySet && <Button variant="ghost" size="sm" onClick={clear}>{t('catalog.clearAll')}</Button>}
        </div>
        <div className="ms-auto w-auto shrink-0 md:ms-0 md:w-full">
          <Select items={sortItems} value={sort} onValueChange={v => v && setSort(v as Sort)} size="sm">
            <SelectTrigger size="sm" aria-label={t('catalog.sortAria')}><SelectValue placeholder={t('catalog.sortAria')}/></SelectTrigger>
            <SelectContent>{sortItems.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>

      {activeFilterCount > 0 && <ChipGroup className="gap-1.5 md:hidden">
        {acara.map(v => {
          const label = labels.occasion[v as keyof typeof labels.occasion] ?? v;
          return <Chip key={`acara-${v}`} onRemove={() => setAcara(toggleItem(acara, v))} removeLabel={t('catalog.removeFilter', {label})}>{label}</Chip>;
        })}
        {harga && <Chip
          onRemove={() => setHarga(null)}
          removeLabel={t('catalog.removeFilter', {label: labels.budget[harga as keyof typeof labels.budget] ?? harga})}
        >{labels.budget[harga as keyof typeof labels.budget] ?? harga}</Chip>}
        {ukuran.map(v => {
          const label = `${t('catalog.size')} ${v}`;
          return <Chip key={`ukuran-${v}`} onRemove={() => setUkuran(toggleItem(ukuran, v))} removeLabel={t('catalog.removeFilter', {label})}>{label}</Chip>;
        })}
        {warna.map(v => {
          const label = labels.colour[v] ?? v;
          return <Chip key={`warna-${v}`} onRemove={() => setWarna(toggleItem(warna, v))} removeLabel={t('catalog.removeFilter', {label})}>{label}</Chip>;
        })}
        {bahan.map(v => <Chip key={`bahan-${v}`} onRemove={() => setBahan(toggleItem(bahan, v))} removeLabel={t('catalog.removeFilter', {label: v})}>{v}</Chip>)}
        {inStock && <Chip onRemove={() => setInStock(false)} removeLabel={t('catalog.removeFilter', {label: t('catalog.inStock')})}>{t('catalog.inStock')}</Chip>}
      </ChipGroup>}
    </div>

    <Sheet open={filterOpen} onOpenChange={setFilterOpen}>
      <SheetContent side="bottom">
        <SheetHeader>
          <SheetTitle>{t('catalog.filterAria')}</SheetTitle>
        </SheetHeader>
        <SheetBody className="flex flex-col gap-4">
          <SheetSection title={t('catalog.occasion')}>
            <ChipGroup>
              {opts('acara', Object.keys(labels.occasion), v => labels.occasion[v as keyof typeof labels.occasion]).map(o => <Chip
                key={o.value}
                pressed={acara.includes(o.value)}
                onPressedChange={() => setAcara(toggleItem(acara, o.value))}
                count={o.count}
              >{o.label}</Chip>)}
            </ChipGroup>
          </SheetSection>
          <SheetSection title={t('catalog.budget')}>
            <ChipGroup>
              {budgets.map(b => <Chip
                key={b.value}
                pressed={harga === b.value}
                onPressedChange={() => setHarga(harga === b.value ? null : b.value)}
                count={counts.harga?.[b.value] ?? 0}
              >{labels.budget[b.value]}</Chip>)}
            </ChipGroup>
          </SheetSection>
          <SheetSection title={t('catalog.size')}>
            <ChipGroup>
              {opts('ukuran', sizeOrder).map(o => <Chip
                key={o.value}
                pressed={ukuran.includes(o.value)}
                onPressedChange={() => setUkuran(toggleItem(ukuran, o.value))}
                count={o.count}
              >{o.label}</Chip>)}
            </ChipGroup>
          </SheetSection>
          <SheetSection title={t('catalog.colour')}>
            <ChipGroup>
              {opts('warna', allColours, v => labels.colour[v] ?? v).map(o => <Chip
                key={o.value}
                pressed={warna.includes(o.value)}
                onPressedChange={() => setWarna(toggleItem(warna, o.value))}
                count={o.count}
              >{o.label}</Chip>)}
            </ChipGroup>
          </SheetSection>
          <SheetSection title={t('catalog.material')}>
            <ChipGroup>
              {opts('bahan', allMaterials).map(o => <Chip
                key={o.value}
                pressed={bahan.includes(o.value)}
                onPressedChange={() => setBahan(toggleItem(bahan, o.value))}
                count={o.count}
              >{o.label}</Chip>)}
            </ChipGroup>
          </SheetSection>
          <div className="border-t border-line-faint pt-3">
            <Chip pressed={inStock} onPressedChange={setInStock}>{t('catalog.inStock')}</Chip>
          </div>
        </SheetBody>
        <SheetFooter>
          {anySet && <Button variant="secondary" size="sm" onClick={clear}>{t('catalog.clearAll')}</Button>}
          <Button size="sm" onClick={() => setFilterOpen(false)}>{t('catalog.showResults', {count: sorted.length})}</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>

    <h2 className="sr-only">{t('catalog.products')}</h2>
    {sorted.length > 0
      ? <ProductGrid products={sorted} label={title} priority/>
      : <Empty reason="no-results">
          <EmptyHeader>
            <EmptyTitle>{t('catalog.emptyTitle')}</EmptyTitle>
            <EmptyDescription>{t('catalog.emptyText')}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent className="flex flex-wrap justify-center gap-2">
            <Button variant="secondary" size="sm" onClick={clear}>{t('catalog.emptyClear')}</Button>
            <Button size="sm" onClick={() => openAssistant(search || undefined)}>
              <Icon icon={Sparkle}/>{search ? t('search.askWithQuery', {query: search}) : t('chat.launcher')}
            </Button>
          </EmptyContent>
        </Empty>}
  </div>;
}