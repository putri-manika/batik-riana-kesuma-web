import {useRef, useState} from 'react';
import {Conversation, ConversationContent, ConversationJump, ConversationTimeline, ConversationViewport, type ConversationRow, type ConversationStatus, type ErrorKind} from '@/components/glaze/ai/conversation';
import {FollowUps} from '@/components/glaze/ai/follow-ups';
import {AgentTurn} from '@/components/glaze/ai/message';
import {PromptInput} from '@/components/glaze/ai/prompt-input';
import {Response} from '@/components/glaze/ai/response';
import {Add, Chat, Icon} from '@/components/glaze/icon';
import {Button} from '@/components/glaze/ui/button';
import {Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemLink, ItemMedia, ItemTitle} from '@/components/glaze/ui/item';
import {toast} from '@/components/glaze/ui/toast';
import {ProductThumb} from '@/components/shop/product-image';
import {inStockSizes, type Product} from '@/data/products';
import {ApiError, askAssistant, type ChatReply} from '@/lib/api';
import {useCart} from '@/lib/cart';
import {useCatalog} from '@/lib/catalog';
import {formatRupiah} from '@/lib/format';
import {useLocale, type LocaleValue} from '@/lib/i18n/locale-context';
import {useNavLink} from '@/lib/use-nav-link';

type T = LocaleValue['t'];

// Team test number for the "contact admin" button, digits only, e.g. 6281234567890.
const ADMIN_WA = import.meta.env.VITE_ADMIN_WA as string | undefined;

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

function turn(reply: ChatReply, onNavigate: () => void, t: T) {
  const note = reply.source === 'fallback' ? t('chat.noteFallback') : reply.source === 'offline' ? t('chat.noteOffline') : null;
  return <AgentTurn name={t('chat.agent')} state="done">
    <Response>{reply.text}</Response>
    {reply.products.length > 0 && <ProductRows items={reply.products} onNavigate={onNavigate}/>}
    {note && <p className="type-caption text-text-3">{note}</p>}
  </AgentTurn>;
}

const errorKind = (err: unknown): ErrorKind => (err instanceof ApiError && err.status === 429 ? 'rate-limit' : err instanceof ApiError && err.status === 0 ? 'network' : 'server');

export function ChatPanel({productId, onNavigate}: {productId?: string; onNavigate: () => void}) {
  const {t, locale} = useLocale();
  const {products, findProduct} = useCatalog();
  const product = productId ? findProduct(productId) : undefined;
  const greeting = greetingFor(t, product);
  const agent = t('chat.agent');
  const [status, setStatus] = useState<ConversationStatus>('idle');
  const [followUps, setFollowUps] = useState(greeting.followUps);
  const [rows, setRows] = useState<ConversationRow[]>(() => [{type: 'assistant', id: 'hello', content: turn(greeting, onNavigate, t)}]);
  const [lastQuestion, setLastQuestion] = useState('');
  const slots = useRef<Record<string, unknown>>({});
  const run = useRef(0);

  const send = async (text: string) => {
    const question = text.trim();
    if (!question || status === 'streaming') return;
    const id = ++run.current;
    setLastQuestion(question);
    setFollowUps([]);
    setStatus('streaming');
    setRows(r => [...r.filter(x => x.type !== 'error'), {type: 'user', id: `u${id}`, text: question}, {type: 'thinking', id: `t${id}`, author: agent, label: t('chat.thinking')}]);
    try {
      const reply = await askAssistant(question, {productId: product?.id, slots: slots.current, products, lang: locale});
      slots.current = reply.slots ?? {};
      setRows(r => [...r.filter(x => x.id !== `t${id}`), {type: 'assistant', id: `a${id}`, content: turn(reply, onNavigate, t)}]);
      setFollowUps(reply.followUps);
      setStatus('idle');
    } catch (err) {
      // Server messages are Indonesian, so only show them in Indonesian; English uses the labels below.
      const message = err instanceof ApiError && locale === 'id' ? err.message : undefined;
      setRows(r => [...r.filter(x => x.id !== `t${id}`), {type: 'error', id: `e${id}`, kind: errorKind(err), message}]);
      setStatus('error');
    }
  };

  const retry = () => {
    setRows(r => r.filter(x => x.type !== 'error' && x.id !== `u${run.current}`));
    setStatus('idle');
    void send(lastQuestion);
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
            onRetry={retry}
            labels={{
              you: t('chat.you'), agent, thinking: t('chat.thinking'), retry: t('chat.retry'),
              errors: {network: t('chat.errNetwork'), server: t('chat.errServer'), 'rate-limit': t('chat.errRate')},
            }}
          />
          {status !== 'streaming' && followUps.length > 0 && <FollowUps suggestions={followUps} onSelect={s => send(s)} labels={{group: t('chat.followUpsGroup')}}/>}
        </ConversationContent>
      </ConversationViewport>
      <ConversationJump labels={{latest: t('chat.latest')}}/>
    </Conversation>
    <PromptInput
      layout="inline"
      placeholder={t('chat.placeholder')}
      label={t('chat.promptLabel')}
      labels={{send: t('chat.send'), stop: t('chat.stop')}}
      status={status === 'streaming' ? 'streaming' : 'ready'}
      generation={run.current}
      onSubmit={value => send(value.text)}
    />
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="type-caption text-text-3">{t('chat.disclaimer')}</p>
      {ADMIN_WA && <Button
        variant="ghost" size="sm" nativeButton={false}
        render={<a href={`https://wa.me/${ADMIN_WA}?text=${encodeURIComponent(product ? t('chat.waProduct', {name: product.name}) : t('chat.waGeneral'))}`} target="_blank" rel="noreferrer"/>}
      ><Icon icon={Chat}/>{t('chat.contactAdmin')}</Button>}
    </div>
  </div>;
}