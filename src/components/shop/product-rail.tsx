import {useEffect, useRef, useState} from 'react';
import {Link} from 'react-router';
import {ArrowRight, ChevronLeft, ChevronRight, Icon} from '@/components/glaze/icon';
import {Button} from '@/components/glaze/ui/button';
import {ScrollArea} from '@/components/glaze/ui/scroll-area';
import {Skeleton, SkeletonText} from '@/components/glaze/ui/skeleton';
import type {Product} from '@/data/products';
import {useLocale} from '@/lib/i18n/locale-context';
import {ProductCard} from './product-card';

const cell = 'w-44 shrink-0 snap-start sm:w-56 lg:w-64';

export function ProductRail({id, title, products, href, loading}: {id: string; title: string; products: Product[]; href: string; loading: boolean}) {
  const {t} = useLocale();
  const viewport = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({start: true, end: true});
  const sync = () => {
    const el = viewport.current;
    if (el) setEdge({start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4});
  };
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const watch = new ResizeObserver(sync);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const page = (dir: 1 | -1) => {
    const el = viewport.current;
    if (el) el.scrollBy({left: dir * el.clientWidth * 0.85, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  };

  return <section aria-labelledby={id} className="mx-auto flex w-full max-w-288 flex-col gap-6 px-4">
    <div className="flex items-end justify-between gap-3">
      <h2 id={id} className="type-heading text-text-1">{title}</h2>
      <div className="flex items-center gap-1">
        <Button render={<Link to={href}/>} nativeButton={false} variant="ghost" size="sm">{t('home.seeAll')}<Icon icon={ArrowRight}/></Button>
        {!(edge.start && edge.end) && <span className="hidden gap-1 pointer-fine:flex">
          <Button variant="secondary" size="icon-sm" aria-label={t('home.prev')} disabled={edge.start} onClick={() => page(-1)}><Icon icon={ChevronLeft}/></Button>
          <Button variant="secondary" size="icon-sm" aria-label={t('home.next')} disabled={edge.end} onClick={() => page(1)}><Icon icon={ChevronRight}/></Button>
        </span>}
      </div>
    </div>
    <ScrollArea orientation="horizontal" className="-mx-4" viewportRef={viewport} onViewportScroll={sync} viewportClassName="snap-x snap-mandatory scroll-px-4 px-4 pb-1 pointer-fine:pb-3">
      {loading
        ? <ul aria-busy className="flex gap-3 md:gap-6">
            {[0, 1, 2, 3].map(i => <li key={i} className={`${cell} flex flex-col gap-3`}>
              <Skeleton className="aspect-4/5 w-full rounded-panel"/>
              <SkeletonText lines={2}/>
            </li>)}
          </ul>
        : <ul aria-label={title} className="flex gap-3 md:gap-6">
            {products.map(p => <li key={p.id} className={`${cell} flex`}><ProductCard product={p}/></li>)}
            <li className={cell}>
              <Link to={href} className="group flex aspect-4/5 w-full flex-col justify-end gap-3 rounded-panel bg-field p-5 text-text-1">
                <Icon icon={ArrowRight} className="transition-transform duration-(--dur-state) ease-out group-hover:translate-x-1"/>
                <span className="type-heading-sm">{t('home.seeAllIn', {title})}</span>
              </Link>
            </li>
          </ul>}
    </ScrollArea>
  </section>;
}
