import {useMemo, useState, type FormEvent, type KeyboardEvent, type RefObject} from 'react';
import {Link, useLocation, useNavigate, useSearchParams} from 'react-router';
import {filterProducts} from '@shared/catalog';
import {ArrowRight, Close, Icon, Search, Sparkle} from '@/components/glaze/icon';
import {Button} from '@/components/glaze/ui/button';
import {InputAction, InputControl, InputLeading, InputRoot, InputTrailing} from '@/components/glaze/ui/input';
import {Price} from '@/components/shop/price';
import {BlurredSearchPlaceholder} from '@/components/site/blurred-placeholder';
import {productPhoto} from '@/data/products';
import {useCatalog} from '@/lib/catalog';
import {overlaySurface} from '@/lib/glaze/overlay';
import {cn} from '@/lib/glaze/utils';
import {useLocale} from '@/lib/i18n/locale-context';
import {useLabels} from '@/lib/i18n/use-labels';
import {clearRecent, readRecent} from '@/lib/recent';

const hintKeys = [
  'search.hint1',
  'search.hint2',
  'search.hint3',
  'search.hint4',
  'search.hint5',
  'search.hint6',
  'search.hint7',
  'search.hint8',
  'search.hint9',
  'search.hint10',
  'search.hint11',
  'search.hint12',
] as const;

const popular = [
  {label: 'home.popular1', q: 'Kemeja pria'},
  {label: 'home.popular2', q: 'Batik tulis'},
  {label: 'home.popular3', q: 'Sutra'},
  {label: 'home.popular4', q: 'Outer'},
] as const;

export function SiteSearch({open, onOpenChange, inputRef, hero = false, paused = false}: {open: boolean; onOpenChange: (open: boolean) => void; inputRef: RefObject<HTMLInputElement | null>; hero?: boolean; paused?: boolean}) {
  const {t} = useLocale();
  const labels = useLabels();
  const navigate = useNavigate();
  const {pathname} = useLocation();
  const [params] = useSearchParams();
  const {products} = useCatalog();
  const urlQuery = pathname === '/katalog' ? (params.get('q') ?? '') : '';
  const [draft, setDraft] = useState<{base: string; value: string} | null>(null);
  const [cleared, setCleared] = useState(false);
  const [activeState, setActiveState] = useState<{query: string; index: number}>({query: '', index: -1});
  const query = draft && draft.base === urlQuery ? draft.value : urlQuery;
  const placeholders = useMemo(() => hintKeys.map(key => t(key)), [t]);

  const recent = open && !cleared ? readRecent() : [];
  const recentProducts = recent.flatMap(id => products.filter(p => p.id === id)).slice(0, 4);
  const q = query.trim();
  const allMatches = useMemo(() => (q ? filterProducts(products, {q}) : []), [products, q]);
  const matches = allMatches.slice(0, 5);
  const activeIndex = activeState.query === q ? activeState.index : -1;

  const close = () => {
    setActiveState({query: '', index: -1});
    onOpenChange(false);
    inputRef.current?.blur();
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && matches[activeIndex]) {
      const target = matches[activeIndex];
      setDraft(null);
      close();
      navigate(`/produk/${target.id}`);
      return;
    }
    setDraft(null);
    close();
    navigate(q ? `/katalog?q=${encodeURIComponent(q)}` : '/katalog');
  };
  const ask = (prompt?: string) => {
    close();
    window.dispatchEvent(new CustomEvent('brk:chat', {detail: prompt ? {prompt} : undefined}));
  };
  const clearQuery = () => {
    setDraft({base: urlQuery, value: ''});
    setActiveState({query: '', index: -1});
    inputRef.current?.focus();
  };
  const openSearch = () => {
    setCleared(false);
    onOpenChange(true);
  };
  const handleClearRecent = () => {
    clearRecent();
    setCleared(true);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') { close(); return; }
    if (!open || !matches.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveState({query: q, index: (activeIndex + 1) % matches.length});
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveState({query: q, index: activeIndex <= 0 ? matches.length - 1 : activeIndex - 1});
    }
  };

  return <>
    {open && <div aria-hidden className="fixed inset-0 z-(--z-overlay) bg-scrim backdrop-blur-(--glass-blur) transition-[opacity,backdrop-filter] duration-(--dur-overlay) ease-out starting:opacity-0 starting:backdrop-blur-none" onPointerDown={close}/>}
    <div
      className={cn(
        'relative z-(--z-overlay) w-full',
        !hero && 'transition-[width] duration-(--dur-overlay) ease-out md:w-96 lg:w-112',
        !hero && (open ? 'max-md:fixed max-md:inset-x-3 max-md:top-2 max-md:w-auto md:w-128 lg:w-144' : 'max-md:hidden'),
      )}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onOpenChange(false); }}
      onKeyDown={onKeyDown}
    >
      <form role="search" onSubmit={submit}>
        <InputRoot size={hero ? 'lg' : 'default'}>
          <InputLeading><Icon icon={Search}/></InputLeading>
          <span className="relative flex h-full min-w-0 flex-1 items-center">
            <InputControl
              ref={inputRef}
              value={query}
              onChange={e => setDraft({base: urlQuery, value: e.currentTarget.value})}
              onFocus={openSearch}
              onClick={openSearch}
              placeholder=""
              aria-label={t('search.label')}
              type="search"
              enterKeyHint="search"
              autoComplete="off"
            />
            {!query && <BlurredSearchPlaceholder
              placeholders={placeholders}
              focusedLabel={t('search.label')}
              open={open}
              paused={paused}
              className={hero ? 'type-body' : 'type-body-sm'}
            />}
          </span>
          <InputTrailing>
            {query
              ? <>
                  <InputAction type="button" variant="ghost" aria-label={t('search.clear')} onClick={clearQuery}><Icon icon={Close}/></InputAction>
                  <InputAction type="submit" variant="primary" aria-label={t('search.submit')}><Icon icon={ArrowRight}/></InputAction>
                </>
              : <InputAction size="text" type="button" onClick={() => ask()}><Icon icon={Sparkle}/>{t('search.ask')}</InputAction>}
          </InputTrailing>
        </InputRoot>
      </form>

      {open && <div
        onPointerDown={e => e.preventDefault()}
        className={cn(overlaySurface, 'absolute inset-x-0 top-full mt-2 flex max-h-[70dvh] flex-col overflow-y-auto overscroll-contain text-start transition-[opacity,translate] duration-(--dur-overlay) ease-out starting:-translate-y-1 starting:opacity-0')}
      >
        {q
          ? matches.length > 0
            ? <>
                <section className="flex flex-col gap-2 p-4">
                  <h2 className="type-label-sm text-text-2">{t('search.results')}</h2>
                  <ul className="-mx-2 flex flex-col">
                    {matches.map((p, index) => {
                      const meta = [labels.category[p.category], p.technique && labels.technique[p.technique]].filter(Boolean).join(' · ');
                      return <li key={p.id}>
                        <Link
                          to={`/produk/${p.id}`}
                          onClick={close}
                          onPointerMove={() => { if (activeIndex !== index) setActiveState({query: q, index}); }}
                          data-active={activeIndex === index || undefined}
                          className="flex items-center gap-3 rounded-panel px-2 py-1.5 transition-colors duration-(--dur-state) ease-out hover:bg-hover data-active:bg-hover"
                        >
                          <img src={productPhoto(p.id)} alt="" width={40} height={50} className="h-12.5 w-10 shrink-0 rounded-tag border border-line-faint bg-field object-cover"/>
                          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <span className="truncate type-body-sm text-text-1">{p.name}</span>
                            {meta && <span className="truncate type-caption text-text-3">{meta}</span>}
                          </span>
                          <Price price={p.price} size="sm" className="shrink-0"/>
                        </Link>
                      </li>;
                    })}
                  </ul>
                </section>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-faint px-4 py-2.5">
                  <Button
                    render={<Link to={`/katalog?q=${encodeURIComponent(q)}`} onClick={close}/>}
                    nativeButton={false}
                    variant="ghost"
                    size="sm"
                    className="-ms-2"
                  >
                    {t('search.seeAll', {count: allMatches.length})}
                    <Icon icon={ArrowRight}/>
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => ask(q)}>
                    <Icon icon={Sparkle}/>{t('search.ask')}
                  </Button>
                </div>
              </>
            : <div className="flex flex-col items-start gap-3 p-4">
                <p className="type-body-sm text-text-2">{t('search.noResults')}</p>
                <Button variant="secondary" size="sm" onClick={() => ask(q)}>
                  <Icon icon={Sparkle}/>{t('search.askWithQuery', {query: q})}
                </Button>
              </div>
          : <>
              {recentProducts.length > 0 && <section className="flex flex-col gap-2.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="type-label-sm text-text-2">{t('search.recent')}</h2>
                  <Button variant="ghost" size="sm" className="-me-2 -my-1.5" onClick={handleClearRecent}>{t('search.clearRecent')}</Button>
                </div>
                <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
                  {recentProducts.map(p => <li key={p.id} className="min-w-0">
                    <Link to={`/produk/${p.id}`} onClick={close} className="group flex min-w-0 flex-col gap-1.5 rounded-panel">
                      <span className="block aspect-4/5 overflow-hidden rounded-panel border border-line-faint bg-field">
                        <img
                          src={productPhoto(p.id)}
                          alt=""
                          width={160}
                          height={200}
                          className="size-full object-cover transition-[scale] duration-(--dur-state) ease-out motion-safe:pointer-fine:group-hover:scale-103"
                        />
                      </span>
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="truncate type-body-sm text-text-1 group-hover:underline group-hover:decoration-1 group-hover:underline-offset-2">{p.name}</span>
                        <Price price={p.price} size="sm" muted/>
                      </span>
                    </Link>
                  </li>)}
                </ul>
              </section>}
              <section className={cn('flex flex-col gap-2.5 p-4', recentProducts.length > 0 && 'border-t border-line-faint')}>
                <h2 className="type-label-sm text-text-2">{t('search.popular')}</h2>
                <ul className="flex flex-wrap gap-2">
                  {popular.map(p => <li key={p.q}>
                    <Button render={<Link to={`/katalog?q=${encodeURIComponent(p.q)}`} onClick={close}/>} nativeButton={false} variant="secondary" size="sm">{t(p.label)}</Button>
                  </li>)}
                </ul>
              </section>
            </>}
      </div>}
    </div>
  </>;
}
