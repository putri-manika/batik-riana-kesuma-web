import {useState, type FormEvent} from 'react';
import {Link, useLocation, useNavigate, useSearchParams} from 'react-router';
import {Bag, Dark, Icon, Light, Menu, Search} from '@/components/glaze/icon';
import {Badge} from '@/components/glaze/ui/badge';
import {Button} from '@/components/glaze/ui/button';
import {Input} from '@/components/glaze/ui/input';
import {Item, ItemContent, ItemGroup, ItemLink, ItemTitle} from '@/components/glaze/ui/item';
import {Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle, SheetTrigger} from '@/components/glaze/ui/sheet';
import type {Category} from '@/data/products';
import {useCart} from '@/lib/cart';
import {useLocale} from '@/lib/i18n/locale-context';
import {useLabels} from '@/lib/i18n/use-labels';
import {useTheme} from '@/lib/theme';
import {useNavLink} from '@/lib/use-nav-link';
import {BrandLogo} from '@/components/site/brand-logo';

export function SiteHeader() {
  const {count} = useCart();
  const {theme, toggleTheme} = useTheme();
  const {t, locale, toggleLocale} = useLocale();
  const labels = useLabels();
  const navigate = useNavigate();
  const {pathname, search: locationSearch} = useLocation();
  const [params] = useSearchParams();
  const link = useNavLink();
  const [menuOpen, setMenuOpen] = useState(false);
  const urlQuery = pathname === '/katalog' ? (params.get('q') ?? '') : '';
  const [draft, setDraft] = useState<{base: string; value: string} | null>(null);
  const query = draft && draft.base === urlQuery ? draft.value : urlQuery;
  const setQuery = (value: string) => setDraft({base: urlQuery, value});

  const menuLinks: {href: string; label: string}[] = [
    {href: '/', label: t('nav.home')},
    {href: '/katalog', label: t('nav.all')},
    ...(Object.keys(labels.category) as Category[]).map(c => ({href: `/katalog?kategori=${c}`, label: labels.category[c]})),
    {href: '/keranjang', label: t('nav.cart')},
  ];

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setDraft(null);
    navigate(trimmed ? `/katalog?q=${encodeURIComponent(trimmed)}` : '/katalog');
  };

  const currentHref = `${pathname}${locationSearch}`;
  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href === '/katalog') return pathname === '/katalog' && !params.get('kategori');
    return currentHref === href;
  };

  return <header className="sticky top-0 z-(--z-sticky) border-b border-line-faint bg-page">
    <div className="mx-auto flex max-w-288 items-center gap-2 px-4 py-2">
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetTrigger render={<Button variant="ghost" size="icon" aria-label={t('nav.openMenu')}/>}>
          <Icon icon={Menu} size={16}/>
        </SheetTrigger>
        <SheetContent side="start">
          <SheetHeader>
            <SheetTitle><BrandLogo variant="wordmark" className="h-8"/></SheetTitle>
          </SheetHeader>
          <SheetBody>
            <ItemGroup aria-label={t('nav.mainMenu')} variant="plain">
              {menuLinks.map(l => <Item key={l.href} selected={isActive(l.href)}>
                <ItemContent>
                  <ItemTitle><ItemLink {...link(l.href)} onClick={e => { link(l.href).onClick(e); setMenuOpen(false); }}>{l.label}</ItemLink></ItemTitle>
                </ItemContent>
              </Item>)}
            </ItemGroup>
          </SheetBody>
        </SheetContent>
      </Sheet>

      <Link to="/" className="me-auto flex items-center"><BrandLogo variant="wordmark" className="h-9"/></Link>

      <form role="search" onSubmit={submitSearch} className="hidden w-full max-w-sm md:block">
        <Input mode="search" size="sm" value={query} onValueChange={setQuery} placeholder={t('search.label')} aria-label={t('search.label')}/>
      </form>

      <Button render={<Link to="/katalog"/>} nativeButton={false} variant="ghost" size="icon" className="md:hidden" aria-label={t('search.label')}>
        <Icon icon={Search} size={16}/>
      </Button>

      <Button
        variant="ghost"
        size="icon"
        onClick={toggleTheme}
        aria-label={theme === 'dark' ? t('theme.toLight') : t('theme.toDark')}
      >
        <Icon icon={theme === 'dark' ? Light : Dark} size={16}/>
      </Button>

      <Button variant="ghost" size="sm" onClick={toggleLocale} aria-label={t('lang.switch')}>
        {locale === 'id' ? 'EN' : 'ID'}
      </Button>

      <Button render={<Link to="/keranjang"/>} nativeButton={false} variant="ghost" size="sm" aria-label={t('nav.cartAria', {count})}>
        <Icon icon={Bag} size={16}/>
        {count > 0 && <Badge count={count} size="sm"/>}
      </Button>
    </div>
  </header>;
}