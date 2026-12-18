import {useEffect, useRef, useState, type MouseEvent} from 'react';
import {useNavigate} from 'react-router';
import {Conversation, ConversationContent, ConversationError, ConversationJump, ConversationProvider, ConversationTimeline, ConversationViewport, useConversation, type ConversationRow, type ConversationStatus} from '@/components/glaze/ai/conversation';
import {FollowUps} from '@/components/glaze/ai/follow-ups';
import {AgentTurn, MessageFooter} from '@/components/glaze/ai/message';
import {PromptInput, type PromptInputHandle} from '@/components/glaze/ai/prompt-input';
import {Response} from '@/components/glaze/ai/response';
import {Add, Check, ChevronLeft, ChevronRight, Icon, Retry, Stop, WhatsApp} from '@/components/glaze/icon';
import {Button} from '@/components/glaze/ui/button';
import {CopyButton} from '@/components/glaze/ui/copy-button';
import {ScrollArea} from '@/components/glaze/ui/scroll-area';
import {Status} from '@/components/glaze/ui/status';
import {toast} from '@/components/glaze/ui/toast';
import {addedToast} from '@/components/shop/added-toast';
import {Price} from '@/components/shop/price';
import {ProductThumb} from '@/components/shop/product-image';
import {inStockSizes, type Product, type Size} from '@/data/products';
import {wakeAssistant, type ChatReply} from '@/lib/api';
import {useCart} from '@/lib/cart';
import {useCatalog} from '@/lib/catalog';
import {askAgain, CHAT_MAX, chatSessionKey, retry, sendMessage, stopRequest, useChatSession} from '@/lib/chat-session';
import {cn} from '@/lib/glaze/utils';
import {useLocale, type LocaleValue} from '@/lib/i18n/locale-context';
import {whatsappUrl} from '@/lib/social';
import {useNavLink} from '@/lib/use-nav-link';

type T = LocaleValue['t'];

const CHAR_WARN = 400;

const greetingFor = (t: T, product?: Product): ChatReply => product
  ? {
      text: t('chat.greetingProduct', {name: product.name}),
      products: [], source: 'ai',
      followUps: [t('chat.fp1'), t('chat.fp2'), t('chat.fp3')],
    }
  : {
      text: t('chat.greeting'),
      products: [], source: 'ai',
      followUps: [t('chat.fg1'), t('chat.fg2'), t('chat.fg3')],
    };

function ChatProductCard({product, onNavigate}: {product: Product; onNavigate: () => void}) {
  const {t} = useLocale();
  const {add} = useCart();
  const navigate = useNavigate();
  const link = useNavLink();
  const cardRef = useRef<HTMLLIElement>(null);
  const sizesRef = useRef<HTMLDivElement>(null);
  const addBtnRef = useRef<HTMLButtonElement>(null);
  const addedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [picking, setPicking] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const madeToOrder = product.sizeMode === 'request_po';
  const sizes = inStockSizes(product);
  const href = `/produk/${product.id}`;

  useEffect(() => () => { clearTimeout(addedTimer.current); }, []);

  useEffect(() => {
    if (!picking) return;
    requestAnimationFrame(() => { sizesRef.current?.querySelector<HTMLButtonElement>('button')?.focus(); });
    const away = (e: PointerEvent) => {
      if (cardRef.current && !cardRef.current.contains(e.target as Node)) setPicking(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setPicking(false);
      requestAnimationFrame(() => addBtnRef.current?.focus());
    };
    document.addEventListener('pointerdown', away, true);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', away, true);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [picking]);

  const open = (e: MouseEvent<HTMLAnchorElement>) => { link(href).onClick(e); onNavigate(); };
  const addSize = (size: Size) => {
    const {added, max} = add(product.id, size);
    setPicking(false);
    if (added === 0) return toast.warn(t('chat.stockLimitToast', {name: product.name, size, max}));
    setJustAdded(true);
    clearTimeout(addedTimer.current);
    addedTimer.current = setTimeout(() => setJustAdded(false), 1500);
    addedToast({product, size, title: t('product.addedTitle'), viewCart: t('product.viewCart'), onViewCart: () => { onNavigate(); navigate('/keranjang'); }});
  };

  return <li ref={cardRef} className="flex w-44 shrink-0 snap-start flex-col gap-2">
    <a {...link(href)} onClick={open} tabIndex={-1} aria-hidden className="group block aspect-4/5 overflow-hidden rounded-panel border border-line-faint bg-field">
      <ProductThumb id={product.id} motif={product.name}/>
    </a>
    <div className="flex flex-col gap-1">
      <a {...link(href)} onClick={open} className="line-clamp-2 min-h-10 type-body-sm text-text-1 hover:underline hover:decoration-1 hover:underline-offset-2">{product.name}</a>
      <Price price={product.priceFrom ?? product.price} prefix={product.priceFrom ? t('shop.from') : undefined} size="sm"/>
    </div>
    <div className="mt-auto pt-0.5">
      {madeToOrder
        ? <Button size="sm" variant="secondary" className="w-full" render={<a {...link(href)} onClick={open}/>} nativeButton={false}>{t('chat.poSize')}</Button>
        : sizes.length === 0
        ? <p className="flex h-(--control-sm) items-center type-caption text-text-3">{product.preorder ? t('shop.preorder') : t('shop.soldOut')}</p>
        : picking
          ? <div
              ref={sizesRef}
              role="group"
              aria-label={t('chat.pickSize', {name: product.name})}
              className="flex flex-wrap gap-1"
            >
              {sizes.map(size => <Button key={size} size="sm" variant="secondary" className="flex-1" aria-label={t('chat.addSize', {name: product.name, size})} onClick={() => addSize(size)}>{size}</Button>)}
            </div>
          : <Button ref={addBtnRef} size="sm" variant="secondary" className="w-full" onClick={() => (sizes.length === 1 ? addSize(sizes[0]) : setPicking(true))}>
              <Icon icon={justAdded ? Check : Add}/>{justAdded ? t('chat.added') : t('chat.add')}
            </Button>}
    </div>
  </li>;
}

function ProductRail({items, onNavigate}: {items: Product[]; onNavigate: () => void}) {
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
    sync();
    const watch = new ResizeObserver(sync);
    watch.observe(el);
    return () => watch.disconnect();
  }, [items.length]);

  const page = (dir: 1 | -1) => {
    const el = viewport.current;
    if (el) el.scrollBy({left: dir * 188, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  };

  return <div className="relative -mx-4 pt-1">
    <ScrollArea orientation="horizontal" viewportRef={viewport} onViewportScroll={sync} viewportClassName="snap-x snap-mandatory scroll-px-4 px-4 pb-2 pointer-fine:pb-3.5">
      <ul aria-label={t('chat.rowsAria')} className="flex items-stretch gap-3">
        {items.map(p => <ChatProductCard key={p.id} product={p} onNavigate={onNavigate}/>)}
      </ul>
    </ScrollArea>
    {!edge.start && <Button
      variant="secondary"
      size="icon-sm"
      aria-label={t('home.prev')}
      onClick={() => page(-1)}
      className="absolute start-2 top-24 z-(--z-raised) hidden pointer-fine:inline-flex"
    ><Icon icon={ChevronLeft}/></Button>}
    {!edge.end && <Button
      variant="secondary"
      size="icon-sm"
      aria-label={t('home.next')}
      onClick={() => page(1)}
      className="absolute end-2 top-24 z-(--z-raised) hidden pointer-fine:inline-flex"
    ><Icon icon={ChevronRight}/></Button>}
  </div>;
}

function ThinkingRow({author, label, startedAt, onStop, t}: {author: string; label: string; startedAt: number | null; onStop: () => void; t: T}) {
  const [seconds, setSeconds] = useState(() => (startedAt ? Math.floor((Date.now() - startedAt) / 1000) : 0));

  useEffect(() => {
    if (!startedAt) return;
    const tick = () => setSeconds(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [startedAt]);

  return <AgentTurn name={author} state="live" className="chat-row-in">
    <div className="flex min-h-(--control) items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2">
        <Status status="running" size="sm" className="min-w-0 text-text-2">{label}</Status>
        {seconds >= 1 && <span aria-hidden className="shrink-0 type-caption text-text-3 data">{t('chat.elapsed', {seconds})}</span>}
      </div>
      <Button variant="ghost" size="sm" className="-me-2 shrink-0" onClick={onStop}>
        <Icon icon={Stop} size={12}/>{t('chat.stop')}
      </Button>
    </div>
  </AgentTurn>;
}

const retryable = (reply: ChatReply) => reply.source === 'offline' || ['timeout', 'unreachable', 'error'].includes(reply.reason ?? '');

function noteFor(reply: ChatReply, t: T) {
  if (reply.source === 'offline') return t('chat.noteOffline');
  if (reply.source !== 'fallback') return null;
  return reply.reason === 'timeout' ? t('chat.noteSlow') : t('chat.noteFallback');
}

function turn(reply: ChatReply, onNavigate: () => void, t: T, options?: {onAskAgain?: () => void; copyable?: boolean; animate?: boolean}) {
  const note = noteFor(reply, t);
  const {onAskAgain, copyable, animate} = options ?? {};
  return <AgentTurn name={t('chat.agent')} state="done" className={animate ? 'chat-row-in' : undefined}>
    <Response>{reply.text}</Response>
    {reply.products.length > 0 && <ProductRail items={reply.products} onNavigate={onNavigate}/>}
    {reply.handoff && <div className="pt-1">
      <Button
        variant="secondary" size="sm" nativeButton={false}
        render={<a href={reply.handoff.url ?? whatsappUrl(reply.handoff.text || t('chat.waGeneral'))} target="_blank" rel="noreferrer"/>}
      ><Icon icon={WhatsApp}/>{t('chat.contactAdmin')}</Button>
    </div>}
    {note && <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 pt-0.5">
      <p className="type-caption text-text-3">{note}</p>
      {onAskAgain && <Button variant="secondary" size="sm" onClick={onAskAgain}><Icon icon={Retry}/>{t('chat.askAgain')}</Button>}
    </div>}
    {copyable && <MessageFooter className="-ms-3 -my-1.5 min-h-(--control-sm)">
      <CopyButton value={reply.text} aria-label={t('chat.copyReply')}/>
    </MessageFooter>}
  </AgentTurn>;
}

function ChatInner({product, sessionKey, onNavigate}: {product?: Product; sessionKey: string; onNavigate: () => void}) {
  const {t, locale} = useLocale();
  const {products} = useCatalog();
  const {scrollToEnd} = useConversation();
  const greeting = greetingFor(t, product);
  const agent = t('chat.agent');
  const {messages, pending, startedAt} = useChatSession(sessionKey);
  const ctx = {productId: product?.id, products, lang: locale};
  const input = useRef<PromptInputHandle>(null);
  const [initialIds] = useState(() => new Set(messages.map(m => m.id)));
  const [tooLong, setTooLong] = useState(0);
  const [charCount, setCharCount] = useState(0);

  const last = messages.at(-1);
  const lastReply = messages.findLast(m => m.role === 'assistant')?.reply;
  const lastUser = messages.findLast(m => m.role === 'user')?.text;
  const followUps = lastReply ? lastReply.followUps : greeting.followUps;

  const rows: ConversationRow[] = [{type: 'assistant', id: 'hello', content: turn(greeting, onNavigate, t)}];
  for (const m of messages) {
    const animate = !initialIds.has(m.id);
    if (m.role === 'user') rows.push({type: 'user', id: m.id, text: m.text});
    else if (m.role === 'assistant') rows.push({
      type: 'assistant',
      id: m.id,
      content: turn(m.reply, onNavigate, t, {
        onAskAgain: m === last && retryable(m.reply) ? () => askAgain(sessionKey, ctx) : undefined,
        copyable: true,
        animate,
      }),
    });
    else rows.push({type: 'error', id: m.id, kind: m.kind, message: locale === 'id' ? m.message : undefined});
  }
  if (pending) rows.push({type: 'thinking', id: 'thinking', author: agent, label: t('chat.thinking')});
  else if (last?.role === 'user') rows.push({type: 'error', id: 'unanswered', kind: 'server'});

  const submit = (text: string) => {
    if (text.length > CHAT_MAX) {
      setTooLong(text.length);
      setCharCount(text.length);
      setTimeout(() => input.current?.insert(text));
      return;
    }
    setTooLong(0);
    setCharCount(0);
    sendMessage(sessionKey, text, ctx);
    requestAnimationFrame(() => scrollToEnd('smooth'));
  };

  const recallLast = () => {
    if (!lastUser) return false;
    input.current?.insert(lastUser);
    return true;
  };

  return <div className="flex min-h-0 flex-1 flex-col">
    {product && <div className="flex shrink-0 items-center gap-3 border-b border-line-faint px-4 py-3">
      <span className="h-12.5 w-10 shrink-0 overflow-hidden rounded-tag border border-line-faint bg-field"><ProductThumb id={product.id} motif={product.name}/></span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate type-label text-text-1">{product.name}</span>
        <Price price={product.priceFrom ?? product.price} prefix={product.priceFrom ? t('shop.from') : undefined} size="sm" muted/>
      </span>
    </div>}
    <Conversation className="min-h-0 flex-1">
      <ConversationViewport
        className="[scrollbar-gutter:auto]"
        aria-label={t('chat.conversationAria')}
        labels={{complete: t('chat.complete'), stopped: t('chat.stopped'), failed: t('chat.failed')}}
      >
        <ConversationContent className="justify-start gap-2 py-3">
          <ConversationTimeline
            rows={rows}
            onRetry={() => { retry(sessionKey, ctx); requestAnimationFrame(() => scrollToEnd('smooth')); }}
            renderRow={row => {
              if (row.type === 'thinking') {
                return <ThinkingRow author={row.author ?? agent} label={row.label ?? t('chat.thinking')} startedAt={startedAt} onStop={() => stopRequest(sessionKey)} t={t}/>;
              }
              if (row.id === 'unanswered') {
                return <ConversationError kind="server" onRetry={() => { retry(sessionKey, ctx); requestAnimationFrame(() => scrollToEnd('smooth')); }} labels={{retry: t('chat.retry'), errors: {server: t('chat.unanswered')}}}/>;
              }
              return undefined;
            }}
            labels={{
              you: t('chat.you'), agent, thinking: t('chat.thinking'), retry: t('chat.retry'),
              errors: {network: t('chat.errNetwork'), server: t('chat.errServer'), 'rate-limit': t('chat.errRate')},
            }}
          />
          {!pending && followUps.length > 0 && <FollowUps className="gap-2 px-4 pt-1" suggestions={followUps} onSelect={s => submit(s)} labels={{group: t('chat.followUpsGroup')}}/>}
        </ConversationContent>
      </ConversationViewport>
      <ConversationJump threshold={160} labels={{latest: t('chat.latest')}}/>
    </Conversation>
    <div className="chat-dock flex shrink-0 flex-col gap-2 border-t border-line-faint px-4 pt-3">
      <PromptInput
        ref={input}
        layout="inline"
        draftKey={`brk-chat-${sessionKey}`}
        maxLength={CHAT_MAX}
        placeholder={t('chat.placeholder')}
        label={t('chat.promptLabel')}
        meta={charCount >= CHAR_WARN
          ? <span aria-live="polite" className={cn('px-1.5 type-caption data', charCount > CHAT_MAX ? 'text-fail-text' : 'text-text-3')}>{charCount}/{CHAT_MAX}</span>
          : undefined}
        onEditQueued={recallLast}
        labels={{
          send: t('chat.send'), undo: t('chat.undo'), clickToExpand: t('chat.clickToExpand'),
          pasted: (_lines, count) => t('chat.pasted', {count}), expanded: () => t('chat.pasteExpanded'), removed: () => t('chat.pasteRemoved'),
          tooLong: count => t('chat.pasteTooLong', {count, max: CHAT_MAX}),
        }}
        onValueChange={value => {
          setCharCount(value.text.length);
          if (value.text.length <= CHAT_MAX) setTooLong(0);
        }}
        onSubmit={value => submit(value.text)}
      />
      {tooLong > 0 && <p role="alert" className="type-caption text-fail-text">{t('chat.tooLong', {count: tooLong, max: CHAT_MAX})}</p>}
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 flex-1 type-caption text-text-3">{t('chat.disclaimer')}</p>
        <Button
          variant="ghost" size="sm" nativeButton={false} className="-me-2 shrink-0"
          render={<a href={whatsappUrl(product ? t('chat.waProduct', {name: product.name}) : t('chat.waGeneral'))} target="_blank" rel="noreferrer"/>}
        ><Icon icon={WhatsApp}/>{t('chat.contactAdmin')}</Button>
      </div>
    </div>
  </div>;
}

export function ChatPanel({productId, onNavigate}: {productId?: string; onNavigate: () => void}) {
  const {locale} = useLocale();
  const {findProduct} = useCatalog();
  const product = productId ? findProduct(productId) : undefined;
  const sessionKey = chatSessionKey(product?.id, locale);
  const {messages, pending} = useChatSession(sessionKey);
  const last = messages.at(-1);
  useEffect(wakeAssistant, []);
  const status: ConversationStatus = pending ? 'streaming' : last?.role === 'error' ? 'error' : 'idle';

  return <ConversationProvider status={status}>
    <ChatInner product={product} sessionKey={sessionKey} onNavigate={onNavigate}/>
  </ConversationProvider>;
}
