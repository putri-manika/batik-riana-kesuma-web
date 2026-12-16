import {useRef, useState} from 'react';
import {Conversation, ConversationContent, ConversationError, ConversationJump, ConversationTimeline, ConversationViewport, type ConversationRow, type ConversationStatus} from '@/components/glaze/ai/conversation';
import {FollowUps} from '@/components/glaze/ai/follow-ups';
import {AgentTurn} from '@/components/glaze/ai/message';
import {PromptInput, type PromptInputHandle} from '@/components/glaze/ai/prompt-input';
import {Response} from '@/components/glaze/ai/response';
import {Add, Icon, Retry, WhatsApp} from '@/components/glaze/icon';
import {Button} from '@/components/glaze/ui/button';
import {Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemLink, ItemMedia, ItemTitle} from '@/components/glaze/ui/item';
import {toast} from '@/components/glaze/ui/toast';
import {ProductThumb} from '@/components/shop/product-image';
import {inStockSizes, type Product} from '@/data/products';
import type {ChatReply} from '@/lib/api';
import {useCart} from '@/lib/cart';
import {askAgain, CHAT_MAX, retry, sendMessage, useChatSession} from '@/lib/chat-session';
import {useCatalog} from '@/lib/catalog';
import {formatRupiah} from '@/lib/format';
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

function ProductRows({items, onNavigate}: {items: Product[]; onNavigate: () => void}) {
  const {t} = useLocale();
  const {add} = useCart();
  const link = useNavLink();
  const addFirstSize = (p: Product) => {
    const size = inStockSizes(p)[0];
    if (!size) return toast.warn(t('chat.soldOutToast', {name: p.name}));
    const {added, max} = add(p.id, size);
    if (added === 0) return toast.warn(t('chat.stockLimitToast', {name: p.name, size, max}));
    toast.success(t('product.added', {name: p.name, size}), {description: t('chat.addedNote')});
  };
  return <ItemGroup aria-label={t('chat.rowsAria')}>
    {items.map(p => <Item key={p.id}>
      <ItemMedia variant="image"><ProductThumb id={p.id} motif={p.name}/></ItemMedia>
      <ItemContent>
        <ItemTitle><ItemLink {...link(`/produk/${p.id}`)} onClick={e => { link(`/produk/${p.id}`).onClick(e); onNavigate(); }}>{p.name}</ItemLink></ItemTitle>
        <ItemDescription>{t('chat.rowDesc', {price: formatRupiah(p.price), sizes: inStockSizes(p).join(', ') || t('chat.sizesNone')})}</ItemDescription>
      </ItemContent>
      <ItemActions>
        <Button size="icon-sm" variant="ghost" aria-label={t('chat.addAria', {name: p.name})} onClick={() => addFirstSize(p)}>
          <Icon icon={Add}/>
        </Button>
      </ItemActions>
    </Item>)}
  </ItemGroup>;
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
    {reply.products.length > 0 && <ProductRows items={reply.products} onNavigate={onNavigate}/>}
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
    {product && <p className="type-caption text-text-2">{t('chat.askingAbout')} <span className="text-text-1">{product.name}</span>.</p>}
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