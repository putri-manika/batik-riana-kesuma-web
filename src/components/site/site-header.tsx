import {useState, type FormEvent} from 'react';
import {Link, useLocation, useNavigate, useSearchParams} from 'react-router';
import {Bag, Dark, Icon, Light, Menu, Search} from '@/components/glaze/icon';
import {Badge} from '@/components/glaze/ui/badge';
import {Button} from '@/components/glaze/ui/button';
import {Input} from '@/components/glaze/ui/input';
import {Item, ItemContent, ItemGroup, ItemLink, ItemTitle} from '@/components/glaze/ui/item';
import {Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle, SheetTrigger} from '@/components/glaze/ui/sheet';
import {categoryLabels, type Category} from '@/data/products';
import {useCart} from '@/lib/cart';
import {useTheme} from '@/lib/theme';
import {useNavLink} from '@/lib/use-nav-link';

const menuLinks: {href: string; label: string}[] = [
  {href: '/', label: 'Beranda'},
  {href: '/katalog', label: 'Semua koleksi'},
  ...(Object.keys(categoryLabels) as Category[]).map(c => ({href: `/katalog?kategori=${c}`, label: categoryLabels[c]})),
  {href: '/keranjang', label: 'Keranjang'},
];

export function SiteHeader() {
  const {count} = useCart();
  const {theme, toggleTheme} = useTheme();
  const navigate = useNavigate();
  const {pathname, search: locationSearch} = useLocation();
  const [params] = useSearchParams();
  const link = useNavLink();
  const [menuOpen, setMenuOpen] = useState(false);
  const urlQuery = pathname === '/katalog' ? (params.get('q') ?? '') : '';
  const [draft, setDraft] = useState<{base: string; value: string} | null>(null);
  const query = draft && draft.base === urlQuery ? draft.value : urlQuery;
  const setQuery = (value: string) => setDraft({base: urlQuery, value});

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
        <SheetTrigger render={<Button variant="ghost" size="icon" aria-label="Buka menu"/>}>
          <Icon icon={Menu} size={16}/>
        </SheetTrigger>
        <SheetContent side="start">
          <SheetHeader>
            <SheetTitle>Batik Riana Kesuma</SheetTitle>
          </SheetHeader>
          <SheetBody>
            <ItemGroup aria-label="Menu utama" variant="plain">
              {menuLinks.map(l => <Item key={l.href} selected={isActive(l.href)}>
                <ItemContent>
                  <ItemTitle><ItemLink {...link(l.href)} onClick={e => { link(l.href).onClick(e); setMenuOpen(false); }}>{l.label}</ItemLink></ItemTitle>
                </ItemContent>
              </Item>)}
            </ItemGroup>
          </SheetBody>
        </SheetContent>
      </Sheet>

      <Link to="/" className="me-auto type-heading-sm text-text-1 whitespace-nowrap">Batik Riana Kesuma</Link>

      <form role="search" onSubmit={submitSearch} className="hidden w-full max-w-sm md:block">
        <Input mode="search" size="sm" value={query} onValueChange={setQuery} placeholder="Cari batik" aria-label="Cari batik"/>
      </form>

      <Button render={<Link to="/katalog"/>} nativeButton={false} variant="ghost" size="icon" className="md:hidden" aria-label="Cari batik">
        <Icon icon={Search} size={16}/>
      </Button>

      <Button
        variant="ghost"
        size="icon"
        onClick={toggleTheme}
        aria-label={theme === 'dark' ? 'Ubah ke tema terang' : 'Ubah ke tema gelap'}
      >
        <Icon icon={theme === 'dark' ? Light : Dark} size={16}/>
      </Button>

      <Button render={<Link to="/keranjang"/>} nativeButton={false} variant="ghost" size="sm" aria-label={`Keranjang, ${count} barang`}>
        <Icon icon={Bag} size={16}/>
        {count > 0 && <Badge count={count} size="sm"/>}
      </Button>
    </div>
  </header>;
}
