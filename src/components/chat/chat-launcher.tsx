import {Suspense, lazy, useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {useLocation, useMatch} from 'react-router';
import {Close, Icon, Pending, Retry, Sparkle, WhatsApp} from '@/components/glaze/icon';
import {Button} from '@/components/glaze/ui/button';
import {Sheet, SheetBody, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger} from '@/components/glaze/ui/sheet';
import {Skeleton, SkeletonText} from '@/components/glaze/ui/skeleton';
import {toast} from '@/components/glaze/ui/toast';
import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger} from '@/components/glaze/ui/tooltip';
import {useCart} from '@/lib/cart';
import {useCatalog} from '@/lib/catalog';
import {clearChat, restoreChat, sendMessage, useChatSession} from '@/lib/chat-session';
import {coarsePointer} from '@/lib/glaze/portal';
import {cn} from '@/lib/glaze/utils';
import {useLocale} from '@/lib/i18n/locale-context';
import {whatsappUrl} from '@/lib/social';
import {useTheme} from '@/lib/theme';

const ChatPanel = lazy(() => import('./chat-panel').then(m => ({default: m.ChatPanel})));

const CHAT_WIDTH_DEFAULT = 480;
const CHAT_WIDTH_MIN = 380;
const CHAT_WIDTH_MAX = 720;
const CHAT_WIDTH_KEY = 'brk-chat-width';
const DRAFT_PREFIX = 'glaze:prompt-draft:';

function readChatWidth() {
  try {
    const raw = Number(sessionStorage.getItem(CHAT_WIDTH_KEY));
    if (Number.isFinite(raw) && raw >= CHAT_WIDTH_MIN && raw <= CHAT_WIDTH_MAX) return raw;
  } catch {}
  return CHAT_WIDTH_DEFAULT;
}

const desktopQuery = '(min-width: 768px)';
const subscribeDesktop = (onChange: () => void) => {
  const mql = window.matchMedia(desktopQuery);
  mql.addEventListener('change', onChange);
  return () => mql.removeEventListener('change', onChange);
};
const getDesktop = () => window.matchMedia(desktopQuery).matches;

export function ChatLauncher() {
  const {t, locale} = useLocale();
  const {theme} = useTheme();
  const {count} = useCart();
  const {products, findProduct} = useCatalog();
  const {pathname} = useLocation();
  const isDesktop = useSyncExternalStore(subscribeDesktop, getDesktop, () => true);
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [width, setWidth] = useState(readChatWidth);
  const [dragging, setDragging] = useState(false);
  const [scrollState, setScrollState] = useState<{path: string; compact: boolean}>({path: '/', compact: false});
  const [heroSearch, setHeroSearch] = useState<{path: string; shown: boolean}>({path: '/', shown: true});
  const [overDark, setOverDark] = useState(false);
  const dragStart = useRef<{x: number; w: number} | null>(null);
  const floatingRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  // On a product page the question carries that product, so answers can refer to it.
  const productId = useMatch('/produk/:id')?.params.id;
  const resolvedProduct = productId ? findProduct(productId) : undefined;
  const sessionKey = `${resolvedProduct?.id ?? 'umum'}-${locale}`;
  const {messages, pending} = useChatSession(sessionKey);

  const updateWidth = (next: number) => {
    const clamped = Math.round(Math.min(Math.max(next, CHAT_WIDTH_MIN), CHAT_WIDTH_MAX));
    setWidth(clamped);
    try { sessionStorage.setItem(CHAT_WIDTH_KEY, String(clamped)); } catch {}
  };

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) setHasOpened(true);
  };

  const resetConversation = () => {
    const snapshot = clearChat(sessionKey);
    try { localStorage.removeItem(`${DRAFT_PREFIX}brk-chat-${sessionKey}`); } catch {}
    toast(t('chat.cleared'), {
      action: {label: t('chat.undo'), onClick: () => restoreChat(sessionKey, snapshot)},
    });
    if (!coarsePointer()) {
      requestAnimationFrame(() => {
        sheetRef.current?.querySelector<HTMLElement>('[contenteditable="true"]')?.focus();
      });
    }
  };

  useEffect(() => {
    const onOpen = (e: Event) => {
      setOpen(true);
      setHasOpened(true);
      const prompt = (e as CustomEvent<{prompt?: string}>).detail?.prompt?.trim();
      if (prompt) sendMessage(sessionKey, prompt, {productId: resolvedProduct?.id, products, lang: locale});
    };
    window.addEventListener('brk:chat', onOpen);
    return () => window.removeEventListener('brk:chat', onOpen);
  }, [sessionKey, resolvedProduct?.id, products, locale]);

  useEffect(() => {
    const onHero = (e: Event) => setHeroSearch({path: '/', shown: (e as CustomEvent<boolean>).detail});
    window.addEventListener('brk:hero-search', onHero);
    return () => window.removeEventListener('brk:hero-search', onHero);
  }, []);

  useEffect(() => {
    let last = window.scrollY;
    let raf = 0;

    const checkSurface = () => {
      raf = 0;
      const box = floatingRef.current?.getBoundingClientRect();
      const midY = box && box.height > 0 ? box.top + box.height / 2 : window.innerHeight - 36;
      const darkSections = document.querySelectorAll<HTMLElement>('main [data-theme="dark"], footer[data-theme="dark"]');
      let dark = false;
      for (const el of darkSections) {
        const r = el.getBoundingClientRect();
        if (r.height > 0 && r.top <= midY && r.bottom >= midY) { dark = true; break; }
      }
      setOverDark(prev => (prev === dark ? prev : dark));
    };

    const onScroll = () => {
      const y = window.scrollY;
      if (y <= 24) {
        setScrollState({path: pathname, compact: false});
        last = y;
      } else if (Math.abs(y - last) >= 8) {
        setScrollState({path: pathname, compact: y > last && y > 96});
        last = y;
      }
      if (!raf) raf = requestAnimationFrame(checkSurface);
    };

    const onResize = () => { if (!raf) raf = requestAnimationFrame(checkSurface); };

    raf = requestAnimationFrame(checkSurface);
    window.addEventListener('scroll', onScroll, {passive: true});
    window.addEventListener('resize', onResize, {passive: true});
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, [pathname, theme]);

  const scrollCompact = scrollState.path === pathname ? scrollState.compact : false;
  const heroSearchVisible = pathname === '/' && (heroSearch.path === pathname ? heroSearch.shown : true);
  const compact = !pending && (pathname === '/checkout' || heroSearchVisible || scrollCompact);
  const invertSurface = overDark && theme !== 'dark';
  const isPrimary = isDesktop || count === 0;
  const label = isDesktop
    ? (resolvedProduct ? t('chat.launcherProduct') : t('chat.launcher'))
    : t('search.ask');

  return <Sheet open={open} onOpenChange={handleOpenChange}>
    <div
      ref={floatingRef}
      data-theme={invertSurface ? 'dark' : undefined}
      data-compact={compact || undefined}
      data-hidden={open || undefined}
      className={cn(
        'floating-control floating-chat fixed z-(--z-sticky) flex items-center gap-2 max-md:start-4 md:end-4',
        invertSurface && 'glaze',
      )}
    >
      <Button
        render={<a href={whatsappUrl(resolvedProduct ? t('chat.waProduct', {name: resolvedProduct.name}) : t('social.waGreeting'))} target="_blank" rel="noreferrer"/>}
        nativeButton={false}
        variant="secondary"
        size={isDesktop ? 'icon' : 'icon-lg'}
        aria-label={t('social.whatsappAria')}
      >
        <Icon icon={WhatsApp} size={16}/>
      </Button>
      <SheetTrigger render={<Button
        variant={isPrimary ? 'primary' : 'secondary'}
        size={isDesktop ? 'default' : 'lg'}
        aria-label={t('chat.launcher')}
        className="floating-chat-pill"
      />}>
        <Icon icon={pending ? Pending : Sparkle} className={pending ? 'animate-spin motion-reduce:animate-none' : undefined}/>
        <span className="floating-chat-label" aria-hidden><span>{label}</span></span>
      </SheetTrigger>
    </div>
    <SheetContent
      ref={sheetRef}
      side="end"
      showCloseButton={false}
      data-dragging={dragging || undefined}
      style={isDesktop ? {width: `min(${width}px, calc(100% - var(--space-10)))`} : undefined}
      className="data-dragging:transition-none data-dragging:select-none data-[side=left]:w-full data-[side=right]:w-full sm:data-[side=left]:w-[min(var(--overlay),100%-var(--space-10))] sm:data-[side=right]:w-[min(var(--overlay),100%-var(--space-10))]"
      initialFocus={() => (
        coarsePointer()
          ? sheetRef.current
          : sheetRef.current?.querySelector<HTMLElement>('[contenteditable="true"]') ?? sheetRef.current
      )}
    >
      <div
        role="separator"
        tabIndex={0}
        aria-label={t('chat.resizePanel')}
        aria-orientation="vertical"
        aria-valuenow={width}
        aria-valuemin={CHAT_WIDTH_MIN}
        aria-valuemax={CHAT_WIDTH_MAX}
        data-slot="chat-resize-handle"
        data-dragging={dragging || undefined}
        onPointerDown={event => {
          if (event.button !== 0) return;
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          dragStart.current = {x: event.clientX, w: width};
          setDragging(true);
        }}
        onPointerMove={event => {
          if (!dragStart.current) return;
          const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
          const dir = rtl ? 1 : -1;
          updateWidth(dragStart.current.w + dir * (event.clientX - dragStart.current.x));
        }}
        onPointerUp={() => { dragStart.current = null; setDragging(false); }}
        onPointerCancel={() => { dragStart.current = null; setDragging(false); }}
        onDoubleClick={() => updateWidth(CHAT_WIDTH_DEFAULT)}
        onKeyDown={event => {
          const step = event.shiftKey ? 8 : 32;
          if (event.key === 'ArrowLeft') updateWidth(width + step);
          else if (event.key === 'ArrowRight') updateWidth(width - step);
          else if (event.key === 'Home') updateWidth(CHAT_WIDTH_MIN);
          else if (event.key === 'End') updateWidth(CHAT_WIDTH_MAX);
          else if (event.key === 'Enter') updateWidth(CHAT_WIDTH_DEFAULT);
          else return;
          event.preventDefault();
        }}
        className="group/handle absolute inset-y-3 start-0 z-(--z-raised) flex w-2.5 cursor-col-resize touch-none items-center justify-start rounded-pill ps-px max-md:hidden"
      >
        <span className="h-full w-0.5 rounded-pill bg-transparent transition-colors duration-(--dur-state) ease-out group-hover/handle:bg-line-control group-focus-visible/handle:bg-ink group-data-dragging/handle:bg-ink"/>
      </div>
      <TooltipProvider>
        <SheetHeader className="min-h-14 flex-row items-center justify-between gap-2 border-b border-line-faint px-4 py-2.5 group-has-data-[slot=sheet-body]/sheet:pb-2.5">
          <SheetTitle className="truncate">{t('chat.agent')}</SheetTitle>
          <div className="-me-2 flex shrink-0 items-center gap-0.5">
            {messages.length > 0 && <Tooltip>
              <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={t('chat.newChat')} onClick={resetConversation}/>}>
                <Icon icon={Retry}/>
              </TooltipTrigger>
              <TooltipContent side="bottom">{t('chat.newChat')}</TooltipContent>
            </Tooltip>}
            <Tooltip>
              <TooltipTrigger render={<SheetClose
                data-slot="sheet-close-button"
                aria-label={t('sizeDialog.close')}
                data-dialog-action={undefined}
                render={<Button variant="ghost" size="icon-sm"/>}
              ><Icon icon={Close}/></SheetClose>}/>
              <TooltipContent side="bottom">{t('sizeDialog.close')}</TooltipContent>
            </Tooltip>
          </div>
        </SheetHeader>
      </TooltipProvider>
      <SheetBody className="flex flex-col overflow-hidden border-t-0 p-0">
        {hasOpened && <Suspense fallback={<div className="flex flex-col gap-3 p-4"><Skeleton className="h-4 w-48"/><SkeletonText lines={3}/></div>}>
          <ChatPanel key={sessionKey} productId={productId} onNavigate={() => setOpen(false)}/>
        </Suspense>}
      </SheetBody>
    </SheetContent>
  </Sheet>;
}