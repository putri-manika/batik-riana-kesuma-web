import type {RefObject} from 'react';
import {Bag, Icon} from '@/components/glaze/icon';
import {Button} from '@/components/glaze/ui/button';
import {cn} from '@/lib/glaze/utils';
import {useLocale} from '@/lib/i18n/locale-context';
import {useNavLink} from '@/lib/use-nav-link';

type FloatingCartProps = {
  count: number;
  shown: number;
  animateCount: boolean;
  hidden: boolean;
  bouncing: boolean;
  onBounceEnd: () => void;
  targetRef: RefObject<HTMLAnchorElement | null>;
};

export function FloatingCart({count, shown, animateCount, hidden, bouncing, onBounceEnd, targetRef}: FloatingCartProps) {
  const {t} = useLocale();
  const link = useNavLink();
  const hasItems = shown > 0;
  const cartLink = link('/keranjang', {viewTransition: true});

  return <div
    data-floating-cart={hidden ? 'hidden' : hasItems ? 'shown' : 'empty'}
    data-hidden={hidden || undefined}
    className="floating-control floating-cart-wrap fixed end-4 z-(--z-sticky) flex md:hidden"
  >
    <Button
      render={<a
        {...cartLink}
        ref={targetRef}
        tabIndex={hidden ? -1 : undefined}
        aria-hidden={hidden || undefined}
        onAnimationEnd={e => { if (e.target === e.currentTarget) onBounceEnd(); }}
      />}
      nativeButton={false}
      variant={hasItems ? 'primary' : 'secondary'}
      size={hasItems ? 'lg' : 'icon-lg'}
      aria-label={t('nav.cartAria', {count})}
      className={cn('floating-cart-pill', bouncing && 'cart-bounce')}
    >
      <Icon icon={Bag} size={16}/>
      {hasItems && <span
        key={shown}
        aria-hidden
        className={cn('tabular-nums', animateCount && 'count-pop')}
      >{Math.min(shown, 99)}</span>}
    </Button>
  </div>;
}
