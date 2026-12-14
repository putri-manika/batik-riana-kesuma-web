import {useEffect, useMemo, useState, type FormEvent, type RefObject} from 'react';
import {Link, useLocation, useNavigate, useSearchParams} from 'react-router';
import {ArrowRight, Icon, Search, Sparkle} from '@/components/glaze/icon';
import {Button} from '@/components/glaze/ui/button';
import {InputAction, InputControl, InputLeading, InputRoot, InputTrailing} from '@/components/glaze/ui/input';
import {Price} from '@/components/shop/price';
import {productPhoto} from '@/data/products';
import {useCatalog} from '@/lib/catalog';
import {overlaySurface} from '@/lib/glaze/overlay';
import {cn} from '@/lib/glaze/utils';
import {useLocale} from '@/lib/i18n/locale-context';
import {readRecent} from '@/lib/recent';

const hints = ['search.hint1', 'search.hint2', 'search.hint3', 'search.hint4'] as const;

const popular = [
  {label: 'home.popular1', q: 'Kemeja pria'},
  {label: 'home.popular2', q: 'Batik tulis'},
  {label: 'home.popular3', q: 'Sutra'},
  {label: 'home.popular4', q: 'Outer'},
] as const;

export function SiteSearch({open, onOpenChange, inputRef, hero = false}: {open: boolean; onOpenChange: (open: boolean) => void; inputRef: RefObject<HTMLInputElement | null>; hero?: boolean}) {
  const {t} = useLocale();
  const navigate = useNavigate();
  const {pathname} = useLocation();
  const [params] = useSearchParams();
  const {products} = useCatalog();
  const urlQuery = pathname === '/katalog' ? (params.get('q') ?? '') : '';
  const [draft, setDraft] = useState<{base: string; value: string} | null>(null);
  const query = draft && draft.base === urlQuery ? draft.value : urlQuery;
  const [hint, setHint] = useState(0);

  useEffect(() => {
    if (open || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setHint(h => (h + 1) % hints.length), 3000);
    return () => clearInterval(id);
  }, [open]);

  const recent = useMemo(() => (open ? readRecent() : []), [open]);
  const recentProducts = recent.flatMap(id => products.filter(p => p.id === id)).slice(0, 6);
  const q = query.trim().toLowerCase();
  const matches = q ? products.filter(p => p.name.toLowerCase().includes(q)).slice(0, 5) : [];

  const close = () => {
    onOpenChange(false);
    inputRef.current?.blur();
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setDraft(null);
    close();
    navigate(trimmed ? `/katalog?q=${encodeURIComponent(trimmed)}` : '/katalog');
  };
  const ask = () => {
    close();
    window.dispatchEvent(new Event('brk:chat'));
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
      onKeyDown={e => { if (e.key === 'Escape') close(); }}
    >
      <form role="search" onSubmit={submit}>
        <InputRoot size={hero ? 'lg' : 'default'}>
          <InputLeading><Icon icon={Search}/></InputLeading>
          <span className="relative flex h-full min-w-0 flex-1 items-center">
            <InputControl
              ref={inputRef}
              value={query}
              onChange={e => setDraft({base: urlQuery, value: e.currentTarget.value})}
              onFocus={() => onOpenChange(true)}
              onClick={() => onOpenChange(true)}
              placeholder={open ? t('search.label') : ''}
              aria-label={t('search.label')}
              type="search"
              enterKeyHint="search"
              autoComplete="off"
            />
            {!open && !query && <span aria-hidden className={cn('pointer-events-none absolute inset-y-0 start-0 flex items-center overflow-hidden text-text-3', hero ? 'type-body' : 'type-body-sm')}>
              <span key={hint} className="count-in truncate">{t(hints[hint])}</span>
            </span>}
          </span>
          <InputTrailing>
            {query
              ? <InputAction type="submit" variant="primary" aria-label={t('search.submit')}><Icon icon={ArrowRight}/></InputAction>
              : <InputAction size="text" type="button" onClick={ask}><Icon icon={Sparkle}/>{t('search.ask')}</InputAction>}
          </InputTrailing>
        </InputRoot>
      </form>

      {open && <div
        onPointerDown={e => e.preventDefault()}
        className={cn(overlaySurface, 'absolute inset-x-0 top-full mt-2 flex max-h-[70dvh] flex-col gap-5 overflow-y-auto overscroll-contain p-4 text-start transition-[opacity,translate] duration-(--dur-overlay) ease-out starting:-translate-y-1 starting:opacity-0')}
      >
        {q
          ? matches.length > 0
            ? <section className="flex flex-col gap-2">
                <h2 className="type-label text-text-2">{t('search.results')}</h2>
                <ul className="flex flex-col">
                  {matches.map(p => <li key={p.id}>
                    <Link to={`/produk/${p.id}`} onClick={close} className="flex items-center gap-3 rounded-tag p-1.5 hover:bg-hover">
                      <img src={productPhoto(p.id)} alt="" width={40} height={50} className="h-12.5 w-10 shrink-0 rounded-tag bg-field object-cover"/>
                      <span className="min-w-0 flex-1 truncate type-body-sm text-text-1">{p.name}</span>
                      <Price price={p.price}/>
                    </Link>
                  </li>)}
                </ul>
              </section>
            : <p className="type-body-sm text-text-2">{t('search.noResults')}</p>
          : <>
              {recentProducts.length > 0 && <section className="flex flex-col gap-2">
                <h2 className="type-label text-text-2">{t('search.recent')}</h2>
                <ul className="flex gap-2">
                  {recentProducts.map(p => <li key={p.id}>
                    <Link to={`/produk/${p.id}`} onClick={close} aria-label={p.name} className="block overflow-hidden rounded-panel">
                      <img src={productPhoto(p.id)} alt="" width={64} height={80} className="h-20 w-16 bg-field object-cover transition-[scale] duration-(--dur-state) ease-out hover:scale-105"/>
                    </Link>
                  </li>)}
                </ul>
              </section>}
              <section className="flex flex-col gap-2">
                <h2 className="type-label text-text-2">{t('search.popular')}</h2>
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
