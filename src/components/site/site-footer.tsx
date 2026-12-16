import {useState, type FormEvent} from 'react';
import {Link, useLocation} from 'react-router';
import {ArrowRight, ArrowUpRight, Icon, Instagram, WhatsApp} from '@/components/glaze/icon';
import {InputAction, InputControl, InputRoot, InputTrailing} from '@/components/glaze/ui/input';
import {toast} from '@/components/glaze/ui/toast';
import {IFW_COLLECTION_SLUG, type Category} from '@/data/products';
import {showroomMapsUrl, STORE_LOCATIONS} from '@/data/showrooms';
import {useLocale} from '@/lib/i18n/locale-context';
import {useLabels} from '@/lib/i18n/use-labels';
import {cn} from '@/lib/glaze/utils';
import {INSTAGRAM_HANDLE, INSTAGRAM_URL, WHATSAPP_DISPLAY, whatsappUrl} from '@/lib/social';
import {BrandLogo} from '@/components/site/brand-logo';
import {ParangFrieze} from '@/components/site/parang-frieze';

export function SiteFooter() {
  const {t} = useLocale();
  const labels = useLabels();
  const {pathname} = useLocation();
  const [email, setEmail] = useState('');

  const groups = [
    {title: t('footer.shop'), links: [
      {to: `/katalog?kategori=${IFW_COLLECTION_SLUG}`, label: t('catalog.ifwTab')},
      ...(Object.keys(labels.category) as Category[]).map(c => ({to: `/katalog?kategori=${c}`, label: labels.category[c]})),
    ]},
    {title: t('footer.help'), links: [
      {to: '/katalog', label: t('nav.all')},
      {to: '/katalog?stok=1', label: t('footer.inStock')},
      {to: '/tentang', label: t('nav.about')},
      {to: '/panduan', label: t('nav.guide')},
      {to: '/pengiriman-retur', label: t('nav.policy')},
      {to: '/privasi', label: t('nav.privacy')},
    ]},
  ];
  const socialLinks = [
    {href: INSTAGRAM_URL, label: INSTAGRAM_HANDLE, aria: t('social.instagramAria'), icon: Instagram},
    {href: whatsappUrl(t('social.waGreeting')), label: WHATSAPP_DISPLAY, aria: t('social.whatsappAria'), icon: WhatsApp},
  ];

  const subscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) return toast.fail(t('footer.emailInvalid'));
    toast.success(t('footer.thanks'));
    setEmail('');
  };

  return <footer data-theme="dark" className={cn(pathname !== '/' && 'mt-16')}>
    <ParangFrieze/>
    <div className="glaze bg-page text-text-1">
      <div className="mx-auto flex max-w-288 flex-col gap-14 px-4 pt-14 pb-20 sm:pb-16 md:gap-20 md:pt-20">
        <div className="grid gap-14 md:grid-cols-12 md:gap-16">
          <form onSubmit={subscribe} className="flex flex-col gap-5 md:col-span-5">
            <h2 id="footer-news" className="type-title text-text-1">{t('footer.newsletter')}</h2>
            <InputRoot size="lg">
              <InputControl type="email" value={email} onChange={e => setEmail(e.currentTarget.value)} placeholder={t('footer.emailPlaceholder')} aria-labelledby="footer-news" autoComplete="email"/>
              <InputTrailing>
                <InputAction type="submit" variant="primary" aria-label={t('footer.subscribe')}><Icon icon={ArrowRight}/></InputAction>
              </InputTrailing>
            </InputRoot>
          </form>

          <section aria-labelledby="footer-showroom" className="flex flex-col gap-3 md:col-span-7">
            <h2 id="footer-showroom" className="type-label text-text-2">{t('footer.showroom')}</h2>
            <ul className="border-t border-line">
              {STORE_LOCATIONS.map(s => <li key={s.id} className="border-b border-line">
                <a href={showroomMapsUrl(s.name, s.city)} target="_blank" rel="noreferrer" className="group flex items-baseline gap-4 py-3">
                  <span className="w-24 shrink-0 type-body-sm text-text-2">{s.city}</span>
                  <span className="flex-1 type-body text-text-1">{s.type === 'counter' ? t('store.counter', {name: s.name}) : s.name}</span>
                  <Icon icon={ArrowUpRight} className="self-center text-text-3 transition-[translate,color] duration-(--dur-state) ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-text-1"/>
                  <span className="sr-only">{t('footer.map')}</span>
                </a>
              </li>)}
            </ul>
          </section>
        </div>

        <div className="grid grid-cols-2 gap-8 md:grid-cols-12">
          {groups.map(g => <nav key={g.title} aria-label={g.title} className="flex flex-col gap-2 md:col-span-3">
            <p className="type-label text-text-2">{g.title}</p>
            {g.links.map(l => <Link key={l.to} to={l.to} className="type-body text-text-1 transition-colors duration-(--dur-state) ease-out hover:text-text-2 pointer-coarse:flex pointer-coarse:min-h-11 pointer-coarse:items-center">{l.label}</Link>)}
          </nav>)}
          <nav aria-label={t('footer.connect')} className="col-span-2 flex flex-col gap-2 md:col-span-4">
            <p className="type-label text-text-2">{t('footer.connect')}</p>
            {socialLinks.map(s => <a key={s.href} href={s.href} target="_blank" rel="noreferrer" aria-label={s.aria} className="group inline-flex items-center gap-2 type-body text-text-1 transition-colors duration-(--dur-state) ease-out hover:text-text-2 pointer-coarse:min-h-11">
              <Icon icon={s.icon} size={16} className="text-text-2 transition-colors duration-(--dur-state) ease-out group-hover:text-text-1"/>
              <span>{s.label}</span>
              <Icon icon={ArrowUpRight} size={14} className="text-text-3 transition-[translate,color] duration-(--dur-state) ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-text-1"/>
            </a>)}
          </nav>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-line pt-6">
          <BrandLogo variant="full" className="h-10"/>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link to="/privasi" className="type-caption text-text-3 transition-colors duration-(--dur-state) ease-out hover:text-text-1">{t('nav.privacy')}</Link>
            <Link to="/pos" className="type-caption text-text-3 transition-colors duration-(--dur-state) ease-out hover:text-text-1">{t('pos.title')}</Link>
            <p className="type-caption text-text-3">{t('footer.legal')}</p>
          </div>
        </div>
      </div>
    </div>
  </footer>;
}
