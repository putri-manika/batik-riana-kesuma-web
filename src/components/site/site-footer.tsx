import {useState, type FormEvent} from 'react';
import {Link} from 'react-router';
import {Button} from '@/components/glaze/ui/button';
import {Field, FieldLabel} from '@/components/glaze/ui/field';
import {Input} from '@/components/glaze/ui/input';
import {toast} from '@/components/glaze/ui/toast';
import type {Category} from '@/data/products';
import {useLocale} from '@/lib/i18n/locale-context';
import {useLabels} from '@/lib/i18n/use-labels';
import {BrandLogo} from '@/components/site/brand-logo';

const showrooms = ['Bintaro Jaya, Tangerang', 'Kepatihan, Solo', 'Plaza Indonesia, Jakarta', 'Tunjungan Plaza, Surabaya'];

export function SiteFooter() {
  const {t} = useLocale();
  const labels = useLabels();
  const [email, setEmail] = useState('');

  const groups = [
    {title: t('footer.shop'), links: (Object.keys(labels.category) as Category[]).map(c => ({to: `/katalog?kategori=${c}`, label: labels.category[c]}))},
    {title: t('footer.help'), links: [
      {to: '/katalog', label: t('nav.all')},
      {to: '/katalog?stok=1', label: t('footer.inStock')},
      {to: '/keranjang', label: t('nav.cart')},
    ]},
  ];

  const subscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) return toast.fail(t('footer.emailInvalid'));
    toast.success(t('footer.thanks'));
    setEmail('');
  };

  return <footer className="mt-16 border-t border-line-faint bg-paper">
    <div className="mx-auto grid max-w-288 gap-8 px-4 py-10 md:grid-cols-4">
      <div className="flex flex-col gap-2">
        <BrandLogo className="h-auto w-full max-w-61 self-start"/>
      </div>
      {groups.map(g => <nav key={g.title} aria-label={g.title} className="flex flex-col gap-2">
        <p className="type-label text-text-1">{g.title}</p>
        {g.links.map(l => <Link key={l.to} to={l.to} className="type-body-sm text-text-2 hover:text-text-1">{l.label}</Link>)}
      </nav>)}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2">
          <p className="type-label text-text-1">{t('footer.showroom')}</p>
          {showrooms.map(s => <p key={s} className="type-body-sm text-text-2">{s}</p>)}
        </div>
        <form onSubmit={subscribe} className="flex items-end gap-2">
          <Field className="flex-1">
            <FieldLabel>{t('footer.newsletter')}</FieldLabel>
            <Input type="email" size="sm" value={email} onValueChange={setEmail} placeholder={t('footer.emailPlaceholder')}/>
          </Field>
          <Button type="submit" size="sm" variant="secondary">{t('footer.subscribe')}</Button>
        </form>
      </div>
    </div>
    <div className="mx-auto max-w-288 border-t border-line-faint px-4 pt-4 pb-20 type-caption text-text-3 sm:pb-16">
      {t('footer.legal')}
    </div>
  </footer>;
}