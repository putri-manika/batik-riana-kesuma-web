import {Link} from 'react-router';
import {Button} from '@/components/glaze/ui/button';
import {Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle} from '@/components/glaze/ui/empty-state';
import {useDocumentTitle} from '@/lib/use-title';

export function NotFoundPage() {
  useDocumentTitle('Halaman tidak ditemukan');
  return <div className="mx-auto max-w-xl px-4 py-16">
    <Empty>
      <EmptyHeader>
        <EmptyTitle>Halaman ini tidak ada</EmptyTitle>
        <EmptyDescription>Mungkin produknya sudah tidak dijual, atau tautannya salah ketik.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent><Button render={<Link to="/katalog"/>} nativeButton={false} size="sm">Lihat katalog</Button></EmptyContent>
    </Empty>
  </div>;
}
