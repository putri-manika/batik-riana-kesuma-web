import {useState, type FormEvent} from 'react';
import {Link} from 'react-router';
import {Button} from '@/components/glaze/ui/button';
import {Field, FieldLabel} from '@/components/glaze/ui/field';
import {Input} from '@/components/glaze/ui/input';
import {toast} from '@/components/glaze/ui/toast';
import {categoryLabels, type Category} from '@/data/products';

const groups = [
  {title: 'Belanja', links: (Object.keys(categoryLabels) as Category[]).map(c => ({to: `/katalog?kategori=${c}`, label: categoryLabels[c]}))},
  {title: 'Bantuan', links: [
    {to: '/katalog', label: 'Semua koleksi'},
    {to: '/katalog?stok=1', label: 'Stok tersedia'},
    {to: '/keranjang', label: 'Keranjang'},
  ]},
];

const showrooms = ['Bintaro Jaya, Tangerang', 'Kepatihan, Solo', 'Plaza Indonesia, Jakarta', 'Tunjungan Plaza, Surabaya'];

export function SiteFooter() {
  const [email, setEmail] = useState('');
  const subscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) return toast.fail('Tulis alamat email yang lengkap, misalnya nama@contoh.com.');
    toast.success('Terima kasih, kabar koleksi baru akan dikirim ke email kamu.');
    setEmail('');
  };

  return <footer className="mt-16 border-t border-line-faint bg-paper">
    <div className="mx-auto grid max-w-288 gap-8 px-4 py-10 md:grid-cols-4">
      <div className="flex flex-col gap-2">
        <p className="type-heading text-text-1">Batik Riana Kesuma</p>
      </div>
      {groups.map(g => <nav key={g.title} aria-label={g.title} className="flex flex-col gap-2">
        <p className="type-label text-text-1">{g.title}</p>
        {g.links.map(l => <Link key={l.to} to={l.to} className="type-body-sm text-text-2 hover:text-text-1">{l.label}</Link>)}
      </nav>)}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2">
          <p className="type-label text-text-1">Showroom</p>
          {showrooms.map(s => <p key={s} className="type-body-sm text-text-2">{s}</p>)}
        </div>
        <form onSubmit={subscribe} className="flex items-end gap-2">
          <Field className="flex-1">
            <FieldLabel>Kabar koleksi baru</FieldLabel>
            <Input type="email" size="sm" value={email} onValueChange={setEmail} placeholder="nama@contoh.com"/>
          </Field>
          <Button type="submit" size="sm" variant="secondary">Daftar</Button>
        </form>
      </div>
    </div>
    <div className="mx-auto max-w-288 border-t border-line-faint px-4 pt-4 pb-20 type-caption text-text-3 sm:pb-16">
      2026 Batik Riana Kesuma. Prototipe capstone Asah, belum menerima pesanan sungguhan.
    </div>
  </footer>;
}
