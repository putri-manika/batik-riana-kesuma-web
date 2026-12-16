import {Link, useLocation} from 'react-router';
import {buildNoIndexSeo} from '@shared/seo';
import {Button} from '@/components/glaze/ui/button';
import {Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle} from '@/components/glaze/ui/empty-state';
import {useLocale} from '@/lib/i18n/locale-context';
import {usePageSeo} from '@/lib/use-seo';

export function NotFoundPage() {
  const {t, locale} = useLocale();
  const {pathname} = useLocation();
  usePageSeo(buildNoIndexSeo(t('notFound.title'), pathname, locale));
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