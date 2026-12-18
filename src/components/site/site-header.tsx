import {useEffect, useRef, useState, type MouseEvent} from 'react';
import {useLocation, useMatch, useSearchParams} from 'react-router';
import {Bag, Dark, Heart, Icon, Light, Menu, Pending, Search, Sparkle} from '@/components/glaze/icon';
import {Button} from '@/components/glaze/ui/button';
import {Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle, SheetTrigger} from '@/components/glaze/ui/sheet';
import {IFW_COLLECTION_SLUG, type Category} from '@/data/products';
import {useCart} from '@/lib/cart';
import {useCatalog} from '@/lib/catalog';
import {chatSessionKey, useChatSession} from '@/lib/chat-session';
import {cn} from '@/lib/glaze/utils';
import {useLocale} from '@/lib/i18n/locale-context';
import {useLabels} from '@/lib/i18n/use-labels';
import {openAssistant} from '@/lib/search-intent';
import {useTheme} from '@/lib/theme';
import {useNavLink} from '@/lib/use-nav-link';
import {useHydrated} from '@/lib/use-hydrated';
import {useWishlist} from '@/lib/wishlist';
import {BrandLogo} from '@/components/site/brand-logo';
import {SiteSearch} from '@/components/site/site-search';
import {FloatingCart} from '@/components/shop/floating-cart';
import {flyToCart, type CartAddDetail} from '@/lib/fly-to-cart';

export function SiteHeader() {
  const {count} = useCart();
  const favorites = useWishlist().length;
  const {theme, toggleTheme} = useTheme();
  const {t, locale, toggleLocale} = useLocale();
  const labels = useLabels();
  const {pathname, search: locationSearch} = useLocation();
  const {findProduct} = useCatalog();
  const productId = useMatch('/produk/:id')?.params.id;
  const resolvedProduct = productId ? findProduct(productId) : undefined;
  const {pending: chatPending} = useChatSession(chatSessionKey(resolvedProduct?.id, locale));
  const [params] = useSearchParams();
  const link = useNavLink();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const [heroSearch, setHeroSearch] = useState<{path: string; shown: boolean}>({path: '/', shown: true});
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const hydrated = useHydrated();
  const [firstCount, setFirstCount] = useState<number | null>(null);
  if (hydrated && firstCount === null) setFirstCount(count);
  const [firstFavorites, setFirstFavorites] = useState<number | null>(null);
  if (hydrated && firstFavorites === null) setFirstFavorites(favorites);
  const [lastFavorites, setLastFavorites] = useState(1);
  if (favorites > 0 && lastFavorites !== favorites) setLastFavorites(favorites);
  const shownFavorites = favorites > 0 ? favorites : lastFavorites;
  const [held, setHeld] = useState<number | null>(null);
  const [bouncing, setBouncing] = useState(false);
  const shown = held ?? count;
  const headerRef = useRef<HTMLElement>(null);
  const bagRef = useRef<HTMLSpanElement>(null);
  const favRef = useRef<HTMLSpanElement>(null);
  const favAnimRef = useRef<Animation | null>(null);
  const prevFavRef = useRef<number | null>(null);
  const floatingBagRef = useRef<HTMLAnchorElement>(null);

  const pageLinks = [
    {href: '/', label: t('nav.home')},
    {href: '/katalog', label: t('nav.all')},
    {href: '/tentang', label: t('nav.about')},
    {href: '/panduan', label: t('nav.guide')},
    {href: '/favorit', label: t('wishlist.title')},
    {href: '/keranjang', label: t('nav.cart')},
    {href: '/pesanan', label: t('orders.title')},
  ];
  const categoryLinks = [
    {href: `/katalog?kategori=${IFW_COLLECTION_SLUG}`, label: t('catalog.ifwTab')},
    ...(Object.keys(labels.category) as Category[]).map(c => ({href: `/katalog?kategori=${c}`, label: labels.category[c]})),
  ];
  const menuLink = (href: string) => {
    const props = link(href, href === '/' || href === '/keranjang' || href === '/katalog' || href === '/favorit' ? {viewTransition: true} : undefined);
    return {
      ...props,
      onClick: (e: MouseEvent<HTMLAnchorElement>) => { setMenuOpen(false); props.onClick(e); },
      'aria-current': isActive(href) ? 'page' as const : undefined,
    };
  };

  const settings = <>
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
  </>;

  const currentHref = `${pathname}${locationSearch}`;
  const heroSearchVisible = heroSearch.path === pathname ? heroSearch.shown : true;
  const searchAway = pathname === '/' && heroSearchVisible && !searchOpen;
  const mobileSearchAway = searchAway || pathname === '/katalog';
  const floatingCartHidden = pathname === '/keranjang' || pathname === '/checkout' || menuOpen || searchOpen;

  useEffect(() => {
    const onAdd = (e: Event) => {
      const {rect, src, from, done} = (e as CustomEvent<CartAddDetail>).detail;
      const floating = floatingBagRef.current;
      const floatingVisible = Boolean(floating && floating.getBoundingClientRect().width > 0 && !floating.closest('[data-hidden]'));
      const desktopBag = bagRef.current;
      const desktopVisible = Boolean(desktopBag && desktopBag.getBoundingClientRect().width > 0);
      const target = floatingVisible ? floating : desktopVisible ? desktopBag : null;
      if (!floatingVisible) setHidden(false);
      if (!target || matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
      setHeld(from);
      flyToCart(rect, src, target, floatingVisible ? null : headerRef.current).then(() => {
        setHeld(null);
        if (floatingVisible) {
          setBouncing(true);
        } else {
          target.animate([{scale: '1'}, {scale: '1.2'}, {scale: '1'}], {duration: 280, easing: 'cubic-bezier(0.23, 1, 0.32, 1)'});
        }
        done();
      });
    };
    window.addEventListener('brk:cart-add', onAdd);
    return () => window.removeEventListener('brk:cart-add', onAdd);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (prevFavRef.current === null) {
      prevFavRef.current = favorites;
      return;
    }
    const grew = favorites > prevFavRef.current;
    prevFavRef.current = favorites;
    if (!grew || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if ((headerRef.current?.getBoundingClientRect().bottom ?? 0) <= 0) return;
    favAnimRef.current?.cancel();
    favAnimRef.current = favRef.current?.animate(
      [{scale: '1'}, {scale: '1.16'}, {scale: '1'}],
      {duration: 220, easing: 'cubic-bezier(0.23, 1, 0.32, 1)'},
    ) ?? null;
  }, [favorites, hydrated]);

  useEffect(() => {
    const onHero = (e: Event) => setHeroSearch({path: '/', shown: (e as CustomEvent<boolean>).detail});
    window.addEventListener('brk:hero-search', onHero);
    return () => window.removeEventListener('brk:hero-search', onHero);
  }, []);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 0);
      if (y <= 16) { setHidden(false); last = y; return; }
      if (Math.abs(y - last) < 8) return;
      setHidden(y > last && y > 96);
      last = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href === '/katalog') return pathname === '/katalog' && !params.get('kategori');
    return currentHref === href;
  };

  return <>
    <header
      ref={headerRef}
      data-hidden={(hidden && !menuOpen && !searchOpen) || undefined}
      data-scrolled={scrolled || undefined}
      className="sticky top-0 z-(--z-sticky) border-b border-transparent bg-page [view-transition-name:top-navigation] transition-[translate,border-color] duration-(--dur-overlay) ease-out data-scrolled:border-line-faint data-hidden:not-focus-within:-translate-y-full motion-reduce:transition-none"
    >
    <div className="mx-auto flex max-w-288 items-center justify-between gap-2 px-4 py-2 md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:gap-4 md:py-3">
      <div className="flex shrink-0 items-center md:justify-self-start">
        <a {...link('/', {viewTransition: true})} className="flex items-center rounded-tag"><BrandLogo variant="wordmark" className="h-7 md:h-8"/></a>
      </div>

      <div
        data-away={searchAway || undefined}
        className="flex min-w-0 flex-1 justify-center transition-[opacity,visibility] duration-(--dur-overlay) ease-out data-away:invisible data-away:opacity-0 md:flex-none md:justify-self-center"
      >
        <SiteSearch open={searchOpen} onOpenChange={setSearchOpen} inputRef={searchInput} paused={searchAway}/>
      </div>

      <div className="flex shrink-0 items-center gap-1 md:justify-self-end">
        <Button
          render={<a {...link('/katalog')} aria-current={isActive('/katalog') ? 'page' : undefined}/>}
          nativeButton={false}
          variant="ghost"
          size="sm"
          className="type-nav me-1 hidden md:inline-flex"
        >{t('nav.all')}</Button>
        <Button
          variant="ghost"
          size="icon"
          className={cn('md:hidden', mobileSearchAway && 'hidden')}
          aria-label={t('search.label')}
          onClick={() => { setSearchOpen(true); requestAnimationFrame(() => searchInput.current?.focus()); }}
        ><Icon icon={Search} size={16}/></Button>
        <Button
          variant="ghost"
          size="icon"
          className={cn('md:hidden', (searchAway || searchOpen) && 'hidden')}
          aria-label={t('chat.launcher')}
          onClick={() => openAssistant()}
        ><Icon icon={chatPending ? Pending : Sparkle} size={16} className={chatPending ? 'animate-spin motion-reduce:animate-none' : undefined}/></Button>
        <Button
          render={<a {...link('/favorit', {viewTransition: true})} aria-current={isActive('/favorit') ? 'page' : undefined}/>}
          nativeButton={false}
          variant="ghost"
          size="icon"
          className="nav-icon-btn"
          aria-label={t('nav.favoritesAria', {count: favorites})}
        >
          <span ref={favRef} className="relative inline-flex">
            <span className="wishlist-heart" data-saved={isActive('/favorit') || undefined}>
              <Icon icon={Heart} size={16} fill="none"/>
              <Icon icon={Heart} size={16} fill="currentColor" className="wishlist-heart-fill"/>
            </span>
            <span
              aria-hidden
              data-empty={favorites === 0 || undefined}
              className="nav-badge absolute -end-2.5 -top-2 flex h-5 min-w-5 items-center justify-center rounded-pill bg-ink px-1 type-caption tabular-nums text-text-inverse"
            >
              <span key={shownFavorites} className={cn(firstFavorites !== null && favorites > 0 && favorites !== firstFavorites && 'count-in')}>
                {shownFavorites}
              </span>
            </span>
          </span>
        </Button>
        <Button render={<a {...link('/keranjang', {viewTransition: true})}/>} nativeButton={false} variant="ghost" size="icon" className="hidden md:inline-flex" aria-label={t('nav.cartAria', {count})}>
          <span ref={bagRef} className="relative inline-flex">
            <Icon icon={Bag} size={16}/>
            {shown > 0 && <span
              key={shown}
              aria-hidden
              className={cn('absolute -end-2.5 -top-2 flex h-5 min-w-5 items-center justify-center rounded-pill bg-ink px-1 type-caption tabular-nums text-text-inverse', shown !== firstCount && 'count-pop')}
            >{shown}</span>}
          </span>
        </Button>
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger render={<Button variant="ghost" size="icon" aria-label={t('nav.openMenu')}/>}>
            <Icon icon={Menu} size={16}/>
          </SheetTrigger>
          <SheetContent side="end" data-theme="dark" className="glaze data-[side=right]:w-full">
            <SheetHeader className="md:px-10 md:pt-8">
              <SheetTitle><BrandLogo variant="wordmark" className="h-8"/></SheetTitle>
            </SheetHeader>
            <SheetBody className="justify-between gap-12 pb-8 md:px-10">
              <nav aria-label={t('nav.mainMenu')} className="pt-6 md:pt-16">
                <ul className="border-t border-line">
                  {pageLinks.map(l => <li key={l.href} className="border-b border-line">
                    <a
                      {...menuLink(l.href)}
                      className={cn('block py-3 md:py-4 type-menu text-text-2 transition-colors duration-(--dur-state) ease-out hover:text-text-1', isActive(l.href) && 'text-text-1')}
                    >{l.label}</a>
                  </li>)}
                </ul>
              </nav>
              <div className="flex flex-wrap items-center justify-between gap-6">
                <ul aria-label={t('nav.categories')} className="flex flex-wrap gap-x-6 gap-y-3">
                  {categoryLinks.map(l => <li key={l.href}>
                    <a
                      {...menuLink(l.href)}
                      className={cn('type-label text-text-2 transition-colors duration-(--dur-state) ease-out hover:text-text-1', isActive(l.href) && 'text-text-1 underline underline-offset-4')}
                    >{l.label}</a>
                  </li>)}
                </ul>
                <div className="flex items-center gap-2">{settings}</div>
              </div>
            </SheetBody>
          </SheetContent>
        </Sheet>
      </div>
    </div>
    </header>
    <FloatingCart
      count={count}
      shown={shown}
      animateCount={shown !== firstCount}
      hidden={floatingCartHidden}
      bouncing={bouncing}
      onBounceEnd={() => setBouncing(false)}
      targetRef={floatingBagRef}
    />
  </>;
}
