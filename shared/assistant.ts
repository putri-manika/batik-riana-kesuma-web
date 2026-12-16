import {categories, categoryLabels, inStockSizes, occasionLabels, occasions, similarProducts, sizeOrder, techniqueLabels, totalStock, variantPrices, type Category, type Occasion, type Product, type Size, type SizeChart} from './catalog';
import {formatRupiah} from './format';
import faqData from './data/faq.json';
import {FREE_SHIPPING_MIN, PREORDER, SHIPPING_FEE} from './pricing';
import {recommendSize} from './size';

// TODO-UPDATE-COMMENT: FAQ answers now come from shared/data/faq.json, the 'siap' rows of ai/data/processed/faq.json
// ---
// Template answers built only from the catalog and the FAQ below. Every number in a
// reply (price, stock, size) comes straight from the data, never from free text.
// The API uses this when the AI service is slow or down; the web app uses it when
// the API itself cannot be reached.

export type Handoff = {text: string; url?: string};

export type AssistantAnswer = {
  text: string;
  productIds: string[];
  followUps: string[];
  handoff?: Handoff;
  slots?: Record<string, unknown>;
};

export type Slots = Record<string, unknown>;

const slang: Record<string, string> = {
  brp: 'berapa', brapa: 'berapa', berapaan: 'berapa', hrg: 'harga', hrga: 'harga', price: 'harga', pricenya: 'harga', cost: 'harga',
  bs: 'bisa', bsa: 'bisa', ga: 'tidak', gak: 'tidak', gk: 'tidak', nggak: 'tidak', ngga: 'tidak', enggak: 'tidak', engga: 'tidak', tdk: 'tidak', kagak: 'tidak',
  ad: 'ada', ready: 'ada', available: 'ada', stock: 'stok', sz: 'size', uk: 'ukuran', yg: 'yang', utk: 'untuk', dgn: 'dengan', dg: 'dengan',
  kmj: 'kemeja', kmeja: 'kemeja', shirt: 'kemeja', bju: 'baju', cwk: 'cewek', cwe: 'cewek', cowo: 'cowok', cwo: 'cowok', men: 'pria', women: 'wanita',
  kondang: 'kondangan', wedding: 'nikah', nikahan: 'nikah', party: 'pesta', office: 'kantor', work: 'kerja',
  under: 'bawah', below: 'bawah', shipping: 'ongkir', delivery: 'pengiriman', return: 'retur', exchange: 'tukar',
  fabric: 'bahan', wash: 'cuci', krm: 'kirim', sampe: 'sampai', nyampe: 'sampai', dateng: 'datang', gw: 'saya', gue: 'saya', aq: 'aku',
};

const vocab = ['kemeja', 'kondangan', 'ukuran', 'harga', 'ongkir', 'pengiriman', 'bahan', 'dress', 'blouse', 'kebaya', 'selendang', 'outer', 'budget', 'formal', 'kasual', 'santai', 'retur', 'tukar', 'showroom', 'rekomendasi', 'admin', 'komplain', 'wanita', 'perempuan', 'batik', 'tersedia', 'pesta', 'kantor'];

function nearWord(word: string) {
  if (word.length < 5) return word;
  for (const v of vocab) {
    if (v[0] !== word[0] || Math.abs(v.length - word.length) > 1) continue;
    let i = 0;
    while (i < v.length && v[i] === word[i]) i++;
    const a = v.slice(i), b = word.slice(i);
    if (a.slice(1) === b.slice(1) || a.slice(1) === b || a === b.slice(1) || (a[0] === b[1] && a[1] === b[0] && a.slice(2) === b.slice(2))) return v;
  }
  return word;
}

export function normalizeQuestion(question: string) {
  return question.toLowerCase().replace(/\s+/g, ' ').trim()
    .replace(/(\p{L})\1{2,}/gu, '$1')
    .replace(/how much/g, 'berapa')
    .replace(/[\p{L}\p{N}]+/gu, w => slang[w] ?? nearWord(w));
}

const asksAdmin = /admin|\bcs\b|customer service|operator|(ngomong|bicara|chat|ngobrol|hubungi|sambungkan|tanya|telepon) (sama|dengan|ke|ama) (orang|manusia|admin|cs|pemilik|owner)|orang (asli|beneran)|\bhuman\b|real person|talk to (a )?(person|human|someone)/;
const complains = /kecewa|komplain|complain|keluh|marah|kesel|kesal|nyesel|menyesal|ngecewain|penipu|nipu|ditipu|\bscam\b|refund|salah kirim|(belum|tidak) (sampai|datang|diterima|dikirim)|(barang|pesanan|paket)\w* (rusak|cacat|robek|sobek)|lama banget|lambat banget|\bparah\b|bangsat|anjing|goblok|tolol|\bbego\b|brengsek|sialan|\bwtf\b/;

function handoffAnswer(question: string, text: string, product?: Product): AssistantAnswer {
  const about = product ? ` soal ${product.name}` : '';
  return {
    text,
    productIds: [],
    followUps: [],
    handoff: {text: `Halo admin Batik Riana Kesuma, saya butuh bantuan${about}: ${question.trim().slice(0, 300)}`},
  };
}

function parseSize(text: string): Size | null {
  const m = text.match(/(?:ukuran|size)\s*(xs|s|m|l|xl|3l|all size)\b/);
  return m ? sizeOrder.find(s => s.toLowerCase() === m[1]) ?? null : null;
}

export const faqAnswer = (id: string) => faqData.find(f => f.faq_id === id)?.answer ?? '';

export const careGuide = ['FAQ-018', 'FAQ-019', 'FAQ-020'].map(faqAnswer).join(' ');

const faqKeys: [RegExp, string][] = [
  [/unboxing/, 'FAQ-017'],
  [/retur|tukar|pengembalian|kembalikan|tidak sesuai|beda dengan foto/, 'FAQ-016'],
  [/batal|cancel/, 'FAQ-015'],
  [/request by po/, 'FAQ-024'],
  [/(pre.?order|\bpo\b).*(lama|hari|minggu|\bdp\b|uang muka|bayar)|(lama|\bdp\b|uang muka).*(pre.?order|\bpo\b)/, 'FAQ-029'],
  [/harga.*(pre.?order|\bpo\b)|(pre.?order|\bpo\b).*harga/, 'FAQ-008'],
  [/pre.?order|\bpo\b|habis|kosong|restock/, 'FAQ-007'],
  [/ongkir|ongkos kirim|biaya kirim/, 'FAQ-026'],
  [/ambil|pickup|pick up/, 'FAQ-027'],
  [/bayar|pembayaran|transfer|\bcod\b/, 'FAQ-028'],
  [/harga.*(toko|showroom|mal)|(toko|showroom|mal).*harga/, 'FAQ-013'],
  [/showroom|toko|alamat|outlet|lokasi/, 'FAQ-005'],
  [/instagram|shopee|online/, 'FAQ-006'],
  [/custom|seragam/, 'FAQ-012'],
  [/mesin|laundry/, 'FAQ-019'],
  [/jemur|kering/, 'FAQ-020'],
  [/luntur|kualitas/, 'FAQ-021'],
  [/all size/, 'FAQ-023'],
];

export const faq: {id: string; keys: RegExp; answer: string}[] = [
  ...faqKeys.map(([keys, id]) => ({id, keys, answer: faqAnswer(id)})),
  {id: 'FAQ-018', keys: /rawat|cuci|perawatan/, answer: careGuide},
];

const notInFaq = /jam (buka|tutup|operasional)|buka jam|jam berapa|lama (pengiriman|kirim|sampai)|kapan sampai|kurir|ekspedisi|\bresi\b|luar negeri|diskon|promo|voucher|cicil|paylater|kartu kredit|setrika|(beda|perbedaan)\w* .*(tulis|cap|print)|batik print|teknik/;

const notAvailable = 'Mohon maaf, informasi tersebut belum tersedia. Silakan hubungi admin untuk bantuan lebih lanjut.';

const categoryWords: [RegExp, Category][] = [
  [/kemeja.*(wanita|cewek|perempuan)|(wanita|cewek|perempuan).*kemeja/, 'kemeja-wanita'],
  [/kemeja|pria|cowok|laki/, 'kemeja-pria'],
  [/dress|tunik|kaftan|gaun/, 'dress'],
  [/outer|blazer|kimono/, 'outer'],
  [/blouse|blus/, 'blouse'],
  [/kain batik|kain panjang|jarik|sarimbit/, 'kain'],
  [/kebaya/, 'kebaya'],
  [/shawl|selendang|syal/, 'shawl'],
];

const occasionWords: [RegExp, Occasion][] = [
  [/semi.?formal|kerja|kantor|meeting/, 'semi-formal'],
  [/formal|kondangan|nikah|pesta|resepsi|lamaran|akad|wisuda|graduation/, 'formal'],
  [/kasual|casual|santai|jalan|sehari/, 'kasual'],
];

export function parseBudget(text: string, awaiting?: unknown): number | null {
  const m = text.match(/(\d+(?:[.,]\d+)?)\s*(?:(juta|jt|ribu|rb|k)\b)?/);
  if (!m || (!m[2] && awaiting !== 'budget_max' && !/budget|bawah|maks|kurang|sampai|harga/.test(text))) return null;
  const n = parseFloat(m[1].replace(',', '.'));
  const unit = m[2] ?? '';
  if (/juta|jt/.test(unit)) return n * 1_000_000;
  if (/ribu|rb|k/.test(unit)) return n * 1_000;
  return n >= 1000 ? n : null;
}

const chestCue = /(?:lingkar dada|\bld\b|\bdada\b)\D{0,12}?(\d{2,3}(?:[.,]\d)?)/;

export function parseChest(text: string, awaiting?: unknown): number | null {
  const cued = text.match(chestCue);
  if (cued) return parseFloat(cued[1].replace(',', '.'));
  if (awaiting !== 'chest_cm') return null;
  const nums = text.match(/(?<![\d.,])\d{2,3}(?:[.,]\d)?(?!\d)/g);
  return nums?.length === 1 ? parseFloat(nums[0].replace(',', '.')) : null;
}

const chartLabels: Record<SizeChart, string> = {women: 'perempuan', men: 'pria'};

function sizeAnswer(chest: number, product?: Product): AssistantAnswer {
  const followUps = ['Syarat retur', 'Cari kemeja buat kondangan'];
  if (chest < 60 || chest > 160) {
    return {text: `Lingkar dada ${chest} cm sepertinya salah ketik. Tulis lingkar dada dalam cm, misalnya 96.`, productIds: [], followUps, slots: {awaiting: 'chest_cm'}};
  }
  if (product && !product.sizeChart) {
    return {text: `${product.name} ukurannya ${inStockSizes(product).join(', ') || 'sedang habis'}, jadi tidak perlu pilih ukuran dari lingkar dada.`, productIds: [product.id], followUps};
  }
  if (product?.sizeChart) {
    const size = recommendSize(chest, product.sizeChart, 'pas') as Size | null;
    if (!size) return {text: `Lingkar dada ${chest} cm di luar size chart ${product.name}. Admin bisa bantu cek ukuran yang pas.`, productIds: [product.id], followUps};
    const stock = (product.stock[size] ?? 0) > 0 ? 'Stoknya masih ada.' : `Ukuran ${size} sedang habis. Yang masih ada: ${inStockSizes(product).join(', ') || 'belum ada'}.`;
    return {text: `Dengan lingkar dada ${chest} cm, ukuran yang disarankan untuk ${product.name}: ${size}. ${stock}`, productIds: [product.id], followUps, slots: {chest_cm: chest}};
  }
  const picks = (['women', 'men'] as const).map(c => [c, recommendSize(chest, c, 'pas')] as const).filter(([, size]) => size);
  if (!picks.length) return {text: `Lingkar dada ${chest} cm di luar size chart kami. Admin bisa bantu cek ukuran yang pas.`, productIds: [], followUps};
  const list = picks.map(([c, size]) => `${size} untuk size chart ${chartLabels[c]}`).join(', ');
  return {text: `Dengan lingkar dada ${chest} cm, saran ukurannya ${list}. Cek lagi ukuran yang ada di halaman produk sebelum membeli.`, productIds: [], followUps, slots: {chest_cm: chest}};
}

const slotOccasion = (v: unknown) => occasions.find(o => typeof v === 'string' && o === v.toLowerCase());
const slotCategory = (v: unknown) => categories.find(c => c === v);

export const defaultFollowUps = ['Cari kemeja buat kondangan', 'Batik di bawah 1 juta', 'Cara merawat batik'];

// Answers about the product the shopper has open, when the question is about it.
function answerAboutProduct(text: string, product: Product, all: Product[]): AssistantAnswer | null {
  const sizes = inStockSizes(product);
  const soldOut = totalStock(product) === 0;
  const followUps = ['Ukuran apa yang pas buat saya?', 'Bahannya apa?', 'Cara merawatnya'];
  const alternatives = () => similarProducts(product, all, 3);

  if (soldOut && /stok|ada|ukuran|size|beli|pesan|habis|pre.?order|tersedia/.test(text)) {
    const alt = alternatives();
    return {
      text: product.preorder
        ? `${product.name} belum ada stok siap kirim. Anda bisa pre-order (${PREORDER.days}, ${PREORDER.deposit}), atau lihat ${alt.length} pilihan serupa yang masih ada stoknya.`
        : `${product.name} sedang habis dan belum bisa pre-order. Ini ${alt.length} pilihan serupa yang masih ada stoknya.`,
      productIds: alt.map(p => p.id), followUps,
    };
  }
  const size = parseSize(text);
  if (size && !soldOut) {
    const left = product.stock[size] ?? 0;
    return {
      text: left > 0
        ? `Ukuran ${size} ${product.name} masih ada ${left} potong.`
        : `Ukuran ${size} ${product.name} sedang habis. Yang masih ada: ${sizes.join(', ')}.`,
      productIds: [], followUps,
    };
  }
  if (/harga|berapa|price|diskon|mahal/.test(text)) {
    return {text: `Harga ${product.name} ${formatRupiah(product.price)}.`, productIds: [], followUps};
  }
  if (/stok|ukuran|size|tersedia|ada/.test(text)) {
    const list = sizes.map(s => `${s} (${product.stock[s]})`).join(', ');
    if (!product.sizeChart) return {text: `Stok ${product.name} yang masih ada: ${list}.`, productIds: [], followUps};
    return {
      text: `Stok ${product.name} yang masih ada: ${list}. Untuk saran ukuran, tulis lingkar dada Anda dalam cm, misalnya 96.`,
      productIds: [], followUps, slots: {awaiting: 'chest_cm'},
    };
  }
  if (/bahan|material|kain|adem|tebal/.test(text)) {
    return {
      text: product.material ? `Bahan ${product.name}: ${product.material}.` : `Bahan ${product.name} belum tercatat di katalog. Admin bisa bantu memastikan.`,
      productIds: [], followUps,
    };
  }
  if (/rawat|cuci|perawatan|setrika|care/.test(text)) {
    return {text: careGuide, productIds: [], followUps};
  }
  if (/warna|colou?r/.test(text)) {
    return {text: `${product.name} tersedia dalam warna ${product.colours.join(' dan ').toLowerCase()}.`, productIds: [], followUps};
  }
  if (/motif|teknik|tulis|cap/.test(text)) {
    return {
      text: product.technique ? `${product.name} dibuat dengan teknik ${techniqueLabels[product.technique].toLowerCase()}.` : `Teknik dan motif ${product.name} belum tercatat di katalog.`,
      productIds: [], followUps,
    };
  }
  return null;
}

export function answerFromCatalog(question: string, all: Product[], product?: Product, slots: Slots = {}): AssistantAnswer {
  const text = normalizeQuestion(question);

  if (complains.test(text)) {
    return handoffAnswer(question, 'Mohon maaf atas pengalaman yang kurang menyenangkan. Admin kami akan membantu langsung lewat WhatsApp. Tekan Hubungi admin, pesan Anda sudah saya siapkan.', product);
  }
  if (asksAdmin.test(text)) {
    return handoffAnswer(question, 'Bisa, admin kami membantu langsung lewat WhatsApp. Tekan Hubungi admin, pesan Anda sudah saya siapkan.', product);
  }

  if (!/[\p{L}\p{N}]/u.test(text)) {
    return {text: 'Halo, ada yang bisa saya bantu? Ceritakan batik yang Anda cari, misalnya untuk kondangan atau kerja.', productIds: [], followUps: defaultFollowUps};
  }

  const code = text.match(/\bbrk[- ]?(\d{1,4})\b/)?.[1];
  const coded = code ? all.find(p => p.id === `BRK-${code.padStart(3, '0')}`) : undefined;
  if (code && !coded) {
    return {text: `Kode BRK-${code.padStart(3, '0')} tidak ada di katalog kami. Cek lagi kodenya, atau sebut jenis batik yang Anda cari.`, productIds: [], followUps: defaultFollowUps};
  }
  if (coded && coded.id !== product?.id) {
    const sizes = inStockSizes(coded);
    return {
      text: `${coded.name} harganya ${formatRupiah(coded.price)}. ${sizes.length ? `Ukuran yang masih ada: ${sizes.join(', ')}.` : 'Stoknya sedang habis.'}`,
      productIds: [coded.id], followUps: defaultFollowUps,
    };
  }

  const chest = parseChest(text, slots.awaiting);
  if (chest !== null) return sizeAnswer(chest, product);

  const said = {category: categoryWords.find(([re]) => re.test(text))?.[1], occasion: occasionWords.find(([re]) => re.test(text))?.[1]};
  const budget = parseBudget(text, slots.awaiting);
  const size = parseSize(text);
  const refines = (budget !== null || size) && !said.category && !said.occasion;
  const category = said.category ?? (refines ? slotCategory(slots.category) : undefined);
  const occasion = said.occasion ?? (refines ? slotOccasion(slots.occasion) : undefined);

  if (product && !occasion && budget === null && (!category || category === product.category)) {
    const about = answerAboutProduct(text, product, all);
    if (about) return about;
  }

  const faqHit = faq.find(f => f.keys.test(text));
  const unknownTopic = notInFaq.test(text);

  if (/ukuran|size|muat/.test(text) && !/tukar|retur/.test(text) && !category && !occasion && !size) {
    return {
      text: 'Boleh sebutkan lingkar dada Anda dalam cm? Contoh: 96. Saya sarankan ukuran dari size chart.',
      productIds: [], followUps: ['Cari kemeja buat kondangan', 'Syarat retur'], slots: {awaiting: 'chest_cm'},
    };
  }

  if (unknownTopic && !category && !occasion) {
    return {text: notAvailable, productIds: [], followUps: ['Hubungi admin']};
  }

  if (faqHit && !category && !occasion) {
    return {text: faqHit.answer, productIds: [], followUps: defaultFollowUps};
  }

  if (/semua koleksi|lihat koleksi|rekomendasi|terlaris/.test(text) && !category && !occasion && budget === null) {
    const top = all.filter(p => totalStock(p) > 0).slice(0, 3);
    return {text: 'Ini tiga koleksi yang masih ada stoknya.', productIds: top.map(p => p.id), followUps: defaultFollowUps};
  }

  if (!category && !occasion && budget === null && !size) {
    if (/makasih|terima ?kasih|thanks|thank you|\bthx\b|\btq\b|nuhun|suwun/.test(text)) {
      return {text: 'Sama-sama. Jika ada yang ingin ditanyakan lagi, saya siap membantu.', productIds: [], followUps: defaultFollowUps};
    }
    if (/^(hai|hi|halo|hallo|hello|hey|p|pagi|siang|sore|malam|permisi|assalamualaikum|salam|kak|kakak|min|gan|sis|mba|mbak|mas)\b/.test(text) && text.split(' ').length <= 4) {
      return {text: 'Halo, Anda mencari batik untuk acara apa? Sebutkan juga ukuran atau budget Anda, saya carikan dari katalog.', productIds: [], followUps: defaultFollowUps};
    }
    return {
      text: 'Mohon maaf, saya hanya bisa menjawab soal koleksi, ukuran, stok, pengiriman, dan retur Batik Riana Kesuma. Sebutkan acara, jenis baju, atau budget Anda.',
      productIds: [], followUps: defaultFollowUps,
    };
  }

  const matches = all
    .filter(p => totalStock(p) > 0)
    .filter(p => !category || p.category === category)
    .filter(p => !occasion || p.occasions.includes(occasion))
    .filter(p => budget === null || p.price <= budget)
    .filter(p => !size || (p.stock[size] ?? 0) > 0)
    .slice(0, 3);

  const asked = [
    category && categoryLabels[category].toLowerCase(),
    occasion && `untuk ${occasionLabels[occasion].toLowerCase()}`,
    budget !== null && `di bawah ${formatRupiah(budget)}`,
    size && `ukuran ${size}`,
  ].filter(Boolean).join(' ');

  if (!matches.length) {
    return {
      text: `Belum ada yang cocok ${asked} di katalog yang stoknya tersedia. Coba naikkan budget atau pilih jenis lain.`,
      productIds: [], followUps: ['Cari rekomendasi', 'Batik di bawah 1 juta'],
      slots: {...(category ? {category} : {}), ...(occasion ? {occasion} : {})},
    };
  }

  const sizes = matches.map(p => `${p.name}: ${inStockSizes(p).join(', ')}`).join('; ');
  return {
    text: `Ini ${matches.length} pilihan dari katalog ${asked}. Ukuran yang masih ada stoknya: ${sizes}.`,
    productIds: matches.map(p => p.id),
    followUps: ['Cara cek ukuran', 'Syarat retur', 'Ongkir berapa?'],
    slots: {...(category ? {category} : {}), ...(occasion ? {occasion} : {})},
  };
}

// Checks an answer before it reaches the shopper: every rupiah amount in the text
// must be a catalog price, a store rule (free-shipping minimum, shipping fee), or
// the budget the shopper wrote in the question. Returns false when one is made up.
export function pricesAreReal(text: string, all: Product[], question = '') {
  const budget = parseBudget(question.toLowerCase());
  const known = new Set(all.map(p => p.price).concat(variantPrices, [FREE_SHIPPING_MIN, SHIPPING_FEE], budget ? [budget] : []));
  const amounts = [...text.matchAll(/rp\s?([\d.]+)/gi)].map(m => Number(m[1].replace(/\./g, '')));
  return amounts.every(a => known.has(a));
}
