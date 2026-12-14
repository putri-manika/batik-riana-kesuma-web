import {Suspense, lazy, useEffect, useRef, useState} from 'react';
import {useMatch} from 'react-router';
import {Icon, Sparkle, WhatsApp} from '@/components/glaze/icon';
import {Button} from '@/components/glaze/ui/button';
import {Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle, SheetTrigger} from '@/components/glaze/ui/sheet';
import {Skeleton, SkeletonText} from '@/components/glaze/ui/skeleton';
import {coarsePointer} from '@/lib/glaze/portal';
import {useLocale} from '@/lib/i18n/locale-context';
import {whatsappUrl} from '@/lib/social';

const ChatPanel = lazy(() => import('./chat-panel').then(m => ({default: m.ChatPanel})));

export function ChatLauncher() {
  const {t, locale} = useLocale();
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  // On a product page the question carries that product, so answers can refer to it.
  const productId = useMatch('/produk/:id')?.params.id;

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) setHasOpened(true);
  };

  useEffect(() => {
    const open = () => { setOpen(true); setHasOpened(true); };
    window.addEventListener('brk:chat', open);
    return () => window.removeEventListener('brk:chat', open);
  }, []);

  return <Sheet open={open} onOpenChange={handleOpenChange}>
    <div className="fixed end-4 bottom-4 z-(--z-sticky) flex items-center gap-2">
      <Button
        render={<a href={whatsappUrl(t('social.waGreeting'))} target="_blank" rel="noreferrer"/>}
        nativeButton={false}
        variant="secondary"
        size="icon"
        aria-label={t('social.whatsappAria')}
      >
        <Icon icon={WhatsApp} size={16}/>
      </Button>
      <SheetTrigger render={<Button/>}>
        <Icon icon={Sparkle}/>{t('chat.launcher')}
      </SheetTrigger>
    </div>
    <SheetContent
      ref={sheetRef}
      side="end"
      initialFocus={() => (
        coarsePointer()
          ? sheetRef.current
          : sheetRef.current?.querySelector<HTMLElement>('[contenteditable="true"]') ?? sheetRef.current
      )}
    >
      <SheetHeader>
        <SheetTitle>{t('chat.agent')}</SheetTitle>
      </SheetHeader>
      <SheetBody className="flex flex-col">
        {hasOpened && <Suspense fallback={<div className="flex flex-col gap-3 py-2"><Skeleton className="h-4 w-48"/><SkeletonText lines={3}/></div>}>
          <ChatPanel key={`${productId ?? 'umum'}-${locale}`} productId={productId} onNavigate={() => setOpen(false)}/>
        </Suspense>}
      </SheetBody>
    </SheetContent>
  </Sheet>;
}