import {useRef, useState, type MouseEvent} from 'react';
import {useNavigate} from 'react-router';
import {Conversation, ConversationContent, ConversationError, ConversationJump, ConversationTimeline, ConversationViewport, type ConversationRow, type ConversationStatus} from '@/components/glaze/ai/conversation';
import {FollowUps} from '@/components/glaze/ai/follow-ups';
import {AgentTurn} from '@/components/glaze/ai/message';
import {PromptInput, type PromptInputHandle} from '@/components/glaze/ai/prompt-input';
import {Response} from '@/components/glaze/ai/response';
import {Add, Icon, Retry, WhatsApp} from '@/components/glaze/icon';
import {Button} from '@/components/glaze/ui/button';
import {ScrollArea} from '@/components/glaze/ui/scroll-area';
import {toast} from '@/components/glaze/ui/toast';
import {addedToast} from '@/components/shop/added-toast';
import {ProductThumb} from '@/components/shop/product-image';
import {Price} from '@/components/shop/price';
import {inStockSizes, type Product, type Size} from '@/data/products';
import type {ChatReply} from '@/lib/api';
import {useCart} from '@/lib/cart';
import {askAgain, CHAT_MAX, retry, sendMessage, useChatSession} from '@/lib/chat-session';
import {useCatalog} from '@/lib/catalog';
import {useLocale, type LocaleValue} from '@/lib/i18n/locale-context';
import {whatsappUrl} from '@/lib/social';
import {useNavLink} from '@/lib/use-nav-link';

type T = LocaleValue['t'];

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
  const [picking, setPicking] = useState(false);
  const sizes = inStockSizes(product);
  const href = `/produk/${product.id}`;
  const open = (e: MouseEvent<HTMLAnchorElement>) => { link(href).onClick(e); onNavigate(); };
  const addSize = (size: Size) => {
    const {added, max} = add(product.id, size);
    setPicking(false);
    if (added === 0) return toast.warn(t('chat.stockLimitToast', {name: product.name, size, max}));
    addedToast({product, size, title: t('product.addedTitle'), viewCart: t('product.viewCart'), onViewCart: () => { onNavigate(); navigate('/keranjang'); }});
  };
  return <li className="flex w-40 shrink-0 snap-start flex-col gap-2">
    <a {...link(href)} onClick={open} tabIndex={-1} aria-hidden className="block aspect-4/5 overflow-hidden rounded-panel bg-field">
      <ProductThumb id={product.id} motif={product.name}/>
    </a>
    <div className="flex flex-col gap-0.5">
      <a {...link(href)} onClick={open} className="line-clamp-2 min-h-10 type-body-sm text-text-1 hover:underline hover:decoration-1 hover:underline-offset-2">{product.name}</a>
      <Price price={product.price}/>
    </div>
    {sizes.length === 0
      ? <p className="type-caption text-text-3">{product.preorder ? t('shop.preorder') : t('shop.soldOut')}</p>
      : picking
        ? <div role="group" aria-label={t('chat.pickSize', {name: product.name})} className="flex flex-wrap gap-1">
            {sizes.map(size => <Button key={size} size="sm" variant="secondary" aria-label={t('chat.addSize', {name: product.name, size})} onClick={() => addSize(size)}>{size}</Button>)}
          </div>
        : <Button size="sm" variant="secondary" className="self-start" onClick={() => (sizes.length === 1 ? addSize(sizes[0]) : setPicking(true))}>
            <Icon icon={Add}/>{t('chat.add')}
          </Button>}
  </li>;
}

function ProductRail({items, onNavigate}: {items: Product[]; onNavigate: () => void}) {
  const {t} = useLocale();
  return <ScrollArea orientation="horizontal" className="-mx-4" viewportClassName="snap-x snap-mandatory scroll-px-4 px-4 pb-1 pointer-fine:pb-3">
    <ul aria-label={t('chat.rowsAria')} className="flex gap-3">
      {items.map(p => <ChatProductCard key={p.id} product={p} onNavigate={onNavigate}/>)}
    </ul>
  </ScrollArea>;
}

const retryable = (reply: ChatReply) => reply.source === 'offline' || ['timeout', 'unreachable', 'error'].includes(reply.reason ?? '');

function noteFor(reply: ChatReply, t: T) {
  if (reply.source === 'offline') return t('chat.noteOffline');
  if (reply.source !== 'fallback') return null;
  return reply.reason === 'timeout' ? t('chat.noteSlow') : t('chat.noteFallback');
}

function turn(reply: ChatReply, onNavigate: () => void, t: T, onAskAgain?: () => void) {
  const note = noteFor(reply, t);
  return <AgentTurn name={t('chat.agent')} state="done">
    <Response>{reply.text}</Response>
    {reply.products.length > 0 && <ProductRail items={reply.products} onNavigate={onNavigate}/>}
    {reply.handoff && <div>
      <Button
        variant="secondary" size="sm" nativeButton={false}
        render={<a href={reply.handoff.url ?? whatsappUrl(reply.handoff.text || t('chat.waGeneral'))} target="_blank" rel="noreferrer"/>}
      ><Icon icon={WhatsApp}/>{t('chat.contactAdmin')}</Button>
    </div>}
    {note && <div className="flex flex-wrap items-center gap-x-2">
      <p className="type-caption text-text-3">{note}</p>
      {onAskAgain && <Button variant="ghost" size="sm" onClick={onAskAgain}><Icon icon={Retry}/>{t('chat.askAgain')}</Button>}
    </div>}
  </AgentTurn>;
}

export function ChatPanel({productId, onNavigate}: {productId?: string; onNavigate: () => void}) {
  const {t, locale} = useLocale();
  const {products, findProduct} = useCatalog();
  const product = productId ? findProduct(productId) : undefined;
  const greeting = greetingFor(t, product);
  const agent = t('chat.agent');
  const key = `${product?.id ?? 'umum'}-${locale}`;
  const {messages, pending, slow} = useChatSession(key);
  const ctx = {productId: product?.id, products, lang: locale};
  const input = useRef<PromptInputHandle>(null);
  const [tooLong, setTooLong] = useState(0);

  const last = messages.at(-1);
  const lastReply = messages.findLast(m => m.role === 'assistant')?.reply;
  const followUps = lastReply ? lastReply.followUps : greeting.followUps;
  const status: ConversationStatus = pending ? 'streaming' : last?.role === 'error' ? 'error' : 'idle';

  const rows: ConversationRow[] = [{type: 'assistant', id: 'hello', content: turn(greeting, onNavigate, t)}];
  for (const m of messages) {
    if (m.role === 'user') rows.push({type: 'user', id: m.id, text: m.text});
    else if (m.role === 'assistant') rows.push({type: 'assistant', id: m.id, content: turn(m.reply, onNavigate, t, m === last && retryable(m.reply) ? () => askAgain(key, ctx) : undefined)});
    else rows.push({type: 'error', id: m.id, kind: m.kind, message: locale === 'id' ? m.message : undefined});
  }
  if (pending) rows.push({type: 'thinking', id: 'thinking', author: agent, label: slow ? t('chat.thinkingSlow') : t('chat.thinking')});
  else if (last?.role === 'user') rows.push({type: 'error', id: 'unanswered', kind: 'server'});

  const submit = (text: string) => {
    if (text.length > CHAT_MAX) {
      setTooLong(text.length);
      setTimeout(() => input.current?.insert(text));
      return;
    }
    setTooLong(0);
    sendMessage(key, text, ctx);
  };

  return <div className="flex min-h-0 flex-1 flex-col gap-3">
    {product && <div className="flex items-center gap-3 border-b border-line-faint pb-3">
      <span className="h-12.5 w-10 shrink-0 overflow-hidden rounded-tag bg-field"><ProductThumb id={product.id} motif={product.name}/></span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate type-label text-text-1">{product.name}</span>
        <Price price={product.price}/>
      </span>
    </div>}
    <Conversation status={status} className="min-h-0 flex-1">
      <ConversationViewport
        aria-label={t('chat.conversationAria')}
        labels={{complete: t('chat.complete'), stopped: t('chat.stopped'), failed: t('chat.failed')}}
      >
        <ConversationContent className="justify-start">
          <ConversationTimeline
            rows={rows}
            onRetry={() => retry(key, ctx)}
            renderRow={row => (row.id === 'unanswered'
              ? <ConversationError kind="server" onRetry={() => retry(key, ctx)} labels={{retry: t('chat.retry'), errors: {server: t('chat.unanswered')}}}/>
              : undefined)}
            labels={{
              you: t('chat.you'), agent, thinking: t('chat.thinking'), retry: t('chat.retry'),
              errors: {network: t('chat.errNetwork'), server: t('chat.errServer'), 'rate-limit': t('chat.errRate')},
            }}
          />
          {!pending && followUps.length > 0 && <FollowUps suggestions={followUps} onSelect={s => submit(s)} labels={{group: t('chat.followUpsGroup')}}/>}
        </ConversationContent>
      </ConversationViewport>
      <ConversationJump labels={{latest: t('chat.latest')}}/>
    </Conversation>
    <PromptInput
      ref={input}
      layout="inline"
      draftKey={`brk-chat-${key}`}
      maxLength={CHAT_MAX}
      placeholder={t('chat.placeholder')}
      label={t('chat.promptLabel')}
      labels={{
        send: t('chat.send'), undo: t('chat.undo'), clickToExpand: t('chat.clickToExpand'),
        pasted: (_lines, count) => t('chat.pasted', {count}), expanded: () => t('chat.pasteExpanded'), removed: () => t('chat.pasteRemoved'),
        tooLong: count => t('chat.pasteTooLong', {count, max: CHAT_MAX}),
      }}
      onValueChange={value => { if (value.text && value.text.length <= CHAT_MAX) setTooLong(0); }}
      onSubmit={value => submit(value.text)}
    />
    {tooLong > 0 && <p role="alert" className="type-caption text-fail-text">{t('chat.tooLong', {count: tooLong, max: CHAT_MAX})}</p>}
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="type-caption text-text-3">{t('chat.disclaimer')}</p>
      <Button
        variant="ghost" size="sm" nativeButton={false}
        render={<a href={whatsappUrl(product ? t('chat.waProduct', {name: product.name}) : t('chat.waGeneral'))} target="_blank" rel="noreferrer"/>}
      ><Icon icon={WhatsApp}/>{t('chat.contactAdmin')}</Button>
    </div>
  </div>;
}