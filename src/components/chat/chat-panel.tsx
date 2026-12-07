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
import {useNavLink} from '@/lib/use-nav-link';

const AGENT = 'Asisten Batik Riana';
// Team test number for the "contact admin" button, digits only, e.g. 6281234567890.
const ADMIN_WA = import.meta.env.VITE_ADMIN_WA as string | undefined;

const greetingFor = (product?: Product): ChatReply => product
  ? {
      text: `Halo, mau tanya soal ${product.name}? Aku menjawab dari katalog dan FAQ toko.`,
      products: [], source: 'ai',
      followUps: ['Stok ukuran apa yang ada?', 'Bahannya apa?', 'Cara merawatnya'],
    }
  : {
      text: 'Halo, aku asisten Batik Riana Kesuma. Mau cari batik untuk acara apa? Aku menjawab dari katalog dan FAQ toko.',
      products: [], source: 'ai',
      followUps: ['Cari kemeja buat kondangan', 'Hadiah di bawah 500 ribu', 'Cara cek ukuran'],
    };

const sourceNote: Partial<Record<ChatReply['source'], string>> = {
  fallback: 'Jawaban template dari katalog, karena asisten AI sedang tidak tersedia.',
  offline: 'Server belum terhubung, jadi jawaban ini dari katalog contoh di perangkatmu.',
};

function ProductRows({items, onNavigate}: {items: Product[]; onNavigate: () => void}) {
  const {add} = useCart();
  const link = useNavLink();
  const addFirstSize = (p: Product) => {
    const size = inStockSizes(p)[0];
    if (!size) return toast.warn(`${p.name} sedang habis.`);
    const {added, max} = add(p.id, size);
    if (added === 0) return toast.warn(`Jumlah ${p.name} ukuran ${size} di keranjang sudah mencapai batas stok (${max} potong).`);
    toast.success(`${p.name} ukuran ${size} masuk keranjang.`, {description: 'Ganti ukurannya di halaman produk atau keranjang.'});
  };
  return <ItemGroup aria-label="Produk yang disarankan">
    {items.map(p => <Item key={p.id}>
      <ItemMedia variant="image"><ProductThumb motif={p.motif}/></ItemMedia>
      <ItemContent>
        <ItemTitle><ItemLink {...link(`/produk/${p.id}`)} onClick={e => { link(`/produk/${p.id}`).onClick(e); onNavigate(); }}>{p.name}</ItemLink></ItemTitle>
        <ItemDescription>{formatRupiah(p.price)}, ukuran {inStockSizes(p).join(', ') || 'habis'}</ItemDescription>
      </ItemContent>
      <ItemActions>
        <Button size="icon-sm" variant="ghost" aria-label={`Tambah ${p.name} ke keranjang`} onClick={() => addFirstSize(p)}>
          <Icon icon={Add}/>
        </Button>
      </ItemActions>
    </Item>)}
  </ItemGroup>;
}

function turn(reply: ChatReply, onNavigate: () => void) {
  const note = sourceNote[reply.source];
  return <AgentTurn name={AGENT} state="done">
    <Response>{reply.text}</Response>
    {reply.products.length > 0 && <ProductRows items={reply.products} onNavigate={onNavigate}/>}
    {note && <p className="type-caption text-text-3">{note}</p>}
  </AgentTurn>;
}

const errorKind = (err: unknown): ErrorKind => (err instanceof ApiError && err.status === 429 ? 'rate-limit' : err instanceof ApiError && err.status === 0 ? 'network' : 'server');

export function ChatPanel({productId, onNavigate}: {productId?: string; onNavigate: () => void}) {
  const {products, findProduct} = useCatalog();
  const product = productId ? findProduct(productId) : undefined;
  const greeting = greetingFor(product);
  const [status, setStatus] = useState<ConversationStatus>('idle');
  const [followUps, setFollowUps] = useState(greeting.followUps);
  const [rows, setRows] = useState<ConversationRow[]>(() => [{type: 'assistant', id: 'hello', content: turn(greeting, onNavigate)}]);
  const [lastQuestion, setLastQuestion] = useState('');
  const run = useRef(0);

  const send = async (text: string) => {
    const question = text.trim();
    if (!question || status === 'streaming') return;
    const id = ++run.current;
    setLastQuestion(question);
    setFollowUps([]);
    setStatus('streaming');
    setRows(r => [...r.filter(x => x.type !== 'error'), {type: 'user', id: `u${id}`, text: question}, {type: 'thinking', id: `t${id}`, author: AGENT, label: 'Mencari di katalog'}]);
    try {
      const reply = await askAssistant(question, {productId: product?.id, products});
      setRows(r => [...r.filter(x => x.id !== `t${id}`), {type: 'assistant', id: `a${id}`, content: turn(reply, onNavigate)}]);
      setFollowUps(reply.followUps);
      setStatus('idle');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : undefined;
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
    {product && <p className="type-caption text-text-2">Kamu bertanya soal <span className="text-text-1">{product.name}</span>.</p>}
    <Conversation status={status} className="min-h-0 flex-1">
      <ConversationViewport
        aria-label="Percakapan dengan asisten"
        labels={{complete: 'Jawaban selesai', stopped: 'Dihentikan', failed: 'Gagal menjawab'}}
      >
        <ConversationContent className="justify-start">
          <ConversationTimeline
            rows={rows}
            onRetry={retry}
            labels={{
              you: 'Kamu', agent: AGENT, thinking: 'Mencari di katalog', retry: 'Coba lagi',
              errors: {network: 'Tidak bisa terhubung ke server', server: 'Asisten sedang bermasalah', 'rate-limit': 'Terlalu banyak pertanyaan, tunggu sebentar'},
            }}
          />
          {status !== 'streaming' && followUps.length > 0 && <FollowUps suggestions={followUps} onSelect={s => send(s)} labels={{group: 'Saran pertanyaan'}}/>}
        </ConversationContent>
      </ConversationViewport>
      <ConversationJump labels={{latest: 'Terbaru'}}/>
    </Conversation>
    <PromptInput
      layout="inline"
      placeholder="Tulis pertanyaanmu"
      label="Pertanyaan untuk asisten"
      labels={{send: 'Kirim', stop: 'Hentikan'}}
      status={status === 'streaming' ? 'streaming' : 'ready'}
      generation={run.current}
      onSubmit={value => send(value.text)}
    />
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="type-caption text-text-3">Jawaban AI bisa keliru. Cek detail produk sebelum membeli.</p>
      {ADMIN_WA && <Button
        variant="ghost" size="sm" nativeButton={false}
        render={<a href={`https://wa.me/${ADMIN_WA}?text=${encodeURIComponent(product ? `Halo, saya mau tanya soal ${product.name}.` : 'Halo, saya mau tanya soal batik.')}`} target="_blank" rel="noreferrer"/>}
      ><Icon icon={Chat}/>Hubungi admin</Button>}
    </div>
  </div>;
}
