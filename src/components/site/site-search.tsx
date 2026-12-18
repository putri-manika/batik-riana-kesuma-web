import {useMemo, useState, type FormEvent, type KeyboardEvent, type RefObject} from 'react';
import {Link, useLocation, useMatch, useNavigate, useSearchParams} from 'react-router';
import {filterProducts} from '@shared/catalog';
import {ArrowRight, Close, Icon, Pending, Search, Sparkle} from '@/components/glaze/icon';
import {Button} from '@/components/glaze/ui/button';
import {InputAction, InputControl, InputLeading, InputRoot, InputTrailing} from '@/components/glaze/ui/input';
import {Kbd} from '@/components/glaze/ui/kbd';
import {Price} from '@/components/shop/price';
import {BlurredSearchPlaceholder} from '@/components/site/blurred-placeholder';
import {productPhoto} from '@/data/products';
import {useCatalog} from '@/lib/catalog';
import {chatSessionKey, useChatSession} from '@/lib/chat-session';
import {overlaySurface} from '@/lib/glaze/overlay';
import {cn} from '@/lib/glaze/utils';
import {useLocale} from '@/lib/i18n/locale-context';
import {useLabels} from '@/lib/i18n/use-labels';
import {clearRecent, readRecent} from '@/lib/recent';
import {openAssistant, shouldAskAssistant} from '@/lib/search-intent';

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

const generalAskKeys = ['chat.fg1', 'chat.fg2', 'chat.fg3'] as const;
const productAskKeys = ['chat.fp1', 'chat.fp2', 'chat.fp3'] as const;

export function SiteSearch({open, onOpenChange, inputRef, hero = false, paused = false}: {open: boolean; onOpenChange: (open: boolean) => void; inputRef: RefObject<HTMLInputElement | null>; hero?: boolean; paused?: boolean}) {
  const {t, locale} = useLocale();
  const labels = useLabels();
  const navigate = useNavigate();
  const {pathname} = useLocation();
  const [params] = useSearchParams();
  const {products, findProduct} = useCatalog();
  const productId = useMatch('/produk/:id')?.params.id;
  const resolvedProduct = productId ? findProduct(productId) : undefined;
  const {pending} = useChatSession(chatSessionKey(resolvedProduct?.id, locale));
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
  const exactTitleMatch = useMemo(() => {
    if (!q || !allMatches.length) return false;
    const lower = q.toLowerCase();
    return allMatches.some(p => p.name.toLowerCase().includes(lower));
  }, [allMatches, q]);
  const willAsk = shouldAskAssistant(q, {matchCount: allMatches.length, exactTitleMatch});
  const activeIndex = activeState.query === q ? activeState.index : -1;
  const askSuggestions = (resolvedProduct ? productAskKeys : generalAskKeys).map(key => t(key));

  const close = () => {
    setActiveState({query: '', index: -1});
    onOpenChange(false);
    inputRef.current?.blur();
  };
  const ask = (prompt?: string) => {
    setDraft(null);
    close();
    openAssistant(prompt);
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
    if (willAsk) {
      ask(q);
      return;
    }
    setDraft(null);
    close();
    navigate(q ? `/katalog?q=${encodeURIComponent(q)}` : '/katalog');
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
      const next = activeIndex + 1 >= matches.length ? (willAsk ? -1 : 0) : activeIndex + 1;
      setActiveState({query: q, index: next});
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const next = activeIndex <= 0 ? (willAsk && activeIndex === 0 ? -1 : matches.length - 1) : activeIndex - 1;
      setActiveState({query: q, index: next});
    }
  };

  return <>
    {open && <div aria-hidden className="fixed inset-0 z-(--z-overlay) bg-scrim backdrop-blur-(--glass-blur) transition-[opacity,backdrop-filter] duration-(--dur-overlay) ease-out starting:opacity-0 starting:backdrop-blur-none" onPointerDown={close}/>}
    <div
      className={cn(
        'relative z-(--z-overlay) w-full',
        !hero && 'transition-[width] duration-(--dur-overlay) ease-out md:w-64 lg:w-112',
        !hero && (open ? 'max-md:fixed max-md:inset-x-3 max-md:top-2 max-md:w-auto md:w-96 lg:w-144' : 'max-md:hidden'),
      )}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onOpenChange(false); }}
      onKeyDown={onKeyDown}
    >
      <form role="search" onSubmit={submit}>
        <InputRoot size={hero ? 'lg' : 'default'}>
          <InputLeading><Icon icon={willAsk && activeIndex === -1 ? Sparkle : Search}/></InputLeading>
          <span className="relative flex h-full min-w-0 flex-1 items-center">
            <InputControl
              ref={inputRef}
              value={query}
              onChange={e => setDraft({base: urlQuery, value: e.currentTarget.value})}
              onFocus={openSearch}
              onClick={openSearch}
              placeholder=""
              aria-label={t('search.focused')}
              type="search"
              enterKeyHint={willAsk && activeIndex === -1 ? 'send' : 'search'}
              autoComplete="off"
            />
            {!query && <BlurredSearchPlaceholder
              placeholders={placeholders}
              focusedLabel={t('search.focused')}
              open={open}
              paused={paused}
              className={hero ? 'type-body' : 'type-body-sm'}
            />}
          </span>
          <InputTrailing>
            {query
              ? <>
                  <InputAction type="button" variant="ghost" aria-label={t('search.clear')} onClick={clearQuery}><Icon icon={Close}/></InputAction>
                  {willAsk && activeIndex === -1
                    ? <InputAction size="text" type="submit" variant="primary" aria-label={t('search.askWithQuery', {query: q})}><Icon icon={Sparkle}/>{t('search.ask')}</InputAction>
                    : <InputAction type="submit" variant="primary" aria-label={t('search.submit')}><Icon icon={ArrowRight}/></InputAction>}
                </>
              : <InputAction size="text" type="button" aria-label={t('chat.launcher')} onClick={() => ask()}>
                  <Icon icon={pending ? Pending : Sparkle} className={pending ? 'animate-spin motion-reduce:animate-none' : undefined}/>
                  {t('search.ask')}
                </InputAction>}
          </InputTrailing>
        </InputRoot>
      </form>

      {open && <div
        onPointerDown={e => e.preventDefault()}
        className={cn(overlaySurface, 'absolute inset-x-0 top-full mt-2 flex max-h-[70dvh] flex-col overflow-y-auto overscroll-contain text-start transition-[opacity,translate] duration-(--dur-overlay) ease-out starting:-translate-y-1 starting:opacity-0')}
      >
        {q
          ? <>
              {willAsk && <div className="p-3">
                <Button
                  type="button"
                  variant={activeIndex === -1 ? 'secondary' : 'ghost'}
                  onClick={() => ask(q)}
                  onPointerMove={() => { if (activeIndex !== -1) setActiveState({query: q, index: -1}); }}
                  className="w-full justify-between gap-3"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Icon icon={Sparkle} className="shrink-0"/>
                    <span className="truncate">{t('search.askWithQuery', {query: q})}</span>
                  </span>
                  <Kbd className="shrink-0 max-md:hidden pointer-coarse:hidden">Enter</Kbd>
                </Button>
              </div>}
              {matches.length > 0 && <>
                <section className={cn('flex flex-col gap-2 p-4', willAsk && 'border-t border-line-faint')}>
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
                  {!willAsk && <Button variant="secondary" size="sm" onClick={() => ask(q)}>
                    <Icon icon={Sparkle}/>{t('search.ask')}
                  </Button>}
                </div>
              </>}
            </>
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
              <section className="flex flex-col gap-2.5 border-t border-line-faint p-4">
                <h2 className="type-label-sm text-text-2">{t(resolvedProduct ? 'search.askSuggestionsProduct' : 'search.askSuggestions')}</h2>
                <ul className="flex flex-wrap gap-2">
                  {askSuggestions.map(prompt => <li key={prompt}>
                    <Button type="button" variant="secondary" size="sm" onClick={() => ask(prompt)}>
                      <Icon icon={Sparkle}/>{prompt}
                    </Button>
                  </li>)}
                </ul>
              </section>
            </>}
      </div>}
    </div>
  </>;
}
