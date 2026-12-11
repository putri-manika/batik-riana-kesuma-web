import {Link} from 'react-router';
import {Button} from '@/components/glaze/ui/button';
import {Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle} from '@/components/glaze/ui/empty-state';
import {useLocale} from '@/lib/i18n/locale-context';
import {useDocumentTitle} from '@/lib/use-title';

export function NotFoundPage() {
  const {t} = useLocale();
  useDocumentTitle(t('notFound.title'));
  return <div className="mx-auto max-w-xl px-4 py-16">
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{t('notFound.heading')}</EmptyTitle>
        <EmptyDescription>{t('notFound.text')}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent><Button render={<Link to="/katalog"/>} nativeButton={false} size="sm">{t('cart.viewCatalog')}</Button></EmptyContent>
    </Empty>
  </div>;
}