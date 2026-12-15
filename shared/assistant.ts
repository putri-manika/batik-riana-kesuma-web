import {categoryLabels, inStockSizes, occasionLabels, similarProducts, techniqueLabels, totalStock, variantPrices, type Category, type Occasion, type Product} from './catalog';
import {formatRupiah} from './format';
import {FREE_SHIPPING_MIN, PREORDER, SHIPPING_FEE} from './pricing';

// Template answers built only from the catalog and the FAQ below. Every number in a
// reply (price, stock, size) comes straight from the data, never from free text.
// The API uses this when the AI service is slow or down; the web app uses it when
// the API itself cannot be reached.

export type AssistantAnswer = {
  text: string;
  productIds: string[];
  followUps: string[];
};

export const faq: {id: string; keys: RegExp; answer: string}[] = [
  {id: 'ongkir', keys: /ongkir|kirim|pengiriman/, answer: 'Gratis ongkir untuk belanja minimal Rp 1.000.000. Di bawah itu ongkir dihitung saat checkout, sampai dalam 2 sampai 5 hari kerja.'},
  {id: 'retur', keys: /retur|tukar|kembali/, answer: 'Kamu bisa tukar ukuran atau retur dalam 7 hari setelah barang sampai, selama label masih terpasang.'},
  {id: 'showroom', keys: /showroom|toko|alamat|outlet/, answer: 'Showroom kami ada di Bintaro Jaya, Kepatihan Solo, Plaza Indonesia, dan Tunjungan Plaza Surabaya.'},
  {id: 'bayar', keys: /bayar|pembayaran|transfer|cod/, answer: 'Di prototipe ini kamu bisa coba checkout dengan transfer bank atau bayar di tempat. Belum ada pembayaran sungguhan.'},
  {id: 'teknik', keys: /tulis|cap|beda/, answer: 'Batik tulis digambar tangan dengan canting, jadi tiap helai sedikit berbeda. Batik cap memakai cap tembaga, lebih cepat dibuat dan lebih terjangkau.'},
  {id: 'preorder', keys: /pre.?order|habis|kosong|restock/, answer: `Produk yang stoknya habis bisa dipesan lewat pre-order: ${PREORDER.days}, ${PREORDER.deposit}.`},
];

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
  [/formal|kondangan|nikah|pesta|resepsi|lamaran|akad/, 'formal'],
  [/kasual|casual|santai|jalan|sehari/, 'kasual'],
];

export function parseBudget(text: string): number | null {
  const m = text.match(/(\d+(?:[.,]\d+)?)\s*(juta|jt|ribu|rb|k)?/);
  if (!m || !/budget|bawah|maks|kurang|sampai|harga/.test(text)) return null;
  const n = parseFloat(m[1].replace(',', '.'));
  const unit = m[2] ?? '';
  if (/juta|jt/.test(unit)) return n * 1_000_000;
  if (/ribu|rb|k/.test(unit)) return n * 1_000;
  return n >= 1000 ? n : null;
}

export const defaultFollowUps = ['Cari kemeja buat kondangan', 'Batik di bawah 1 juta', 'Bedanya batik tulis dan cap'];

export const careGuide = 'Cuci manual atau dry clean dengan lerak, rendam terpisah, jangan diperas, dan jemur tanpa sinar matahari langsung.';

// Answers about the product the shopper has open, when the question is about it.
function answerAboutProduct(text: string, product: Product, all: Product[]): AssistantAnswer | null {
  const sizes = inStockSizes(product);
  const soldOut = totalStock(product) === 0;
  const followUps = ['Ukuran apa yang pas buat aku?', 'Bahannya apa?', 'Cara merawatnya'];
  const alternatives = () => similarProducts(product, all, 3);

  if (soldOut && /stok|ada|ukuran|size|beli|pesan|habis|pre.?order|tersedia/.test(text)) {
    const alt = alternatives();
    return {
      text: product.preorder
        ? `${product.name} belum ada stok siap kirim. Kamu bisa pre-order (${PREORDER.days}, ${PREORDER.deposit}), atau lihat ${alt.length} pilihan serupa yang masih ada stoknya.`
        : `${product.name} sedang habis dan belum bisa pre-order. Ini ${alt.length} pilihan serupa yang masih ada stoknya.`,
      productIds: alt.map(p => p.id), followUps,
    };
  }
  if (/harga|berapa|price|diskon|mahal/.test(text)) {
    return {text: `Harga ${product.name} ${formatRupiah(product.price)}.`, productIds: [], followUps};
  }
  if (/stok|ukuran|size|tersedia|ada/.test(text)) {
    const list = sizes.map(s => `${s} (${product.stock[s]})`).join(', ');
    return {
      text: `Stok ${product.name} yang masih ada: ${list}. Untuk saran ukuran, tekan "Cek ukuran saya" di halaman produk.`,
      productIds: [], followUps,
    };
  }
  if (/bahan|material|kain|adem|tebal/.test(text)) {
    return {
      text: product.material ? `Bahan ${product.name}: ${product.material}.` : `Bahan ${product.name} belum tercatat di katalog. Admin bisa bantu memastikan.`,
      productIds: [], followUps,
    };
  }
  if (/rawat|cuci|perawatan|setrika|care/.test(text)) {
    return {text: `Cara merawat batik: ${careGuide}`, productIds: [], followUps};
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

export function answerFromCatalog(question: string, all: Product[], product?: Product): AssistantAnswer {
  const text = question.toLowerCase();
  const category = categoryWords.find(([re]) => re.test(text))?.[1];
  const occasion = occasionWords.find(([re]) => re.test(text))?.[1];
  const budget = parseBudget(text);

  if (product && !occasion && budget === null && (!category || category === product.category)) {
    const about = answerAboutProduct(text, product, all);
    if (about) return about;
  }

  const faqHit = faq.find(f => f.keys.test(text));

  if (/ukuran|size|muat/.test(text) && !/tukar|retur/.test(text) && !category && !occasion) {
    return {
      text: 'Buka halaman produknya lalu tekan "Cek ukuran saya". Isi lingkar dada, aku sarankan ukuran dari size chart dan cek stoknya.',
      productIds: [], followUps: ['Cari kemeja buat kondangan', 'Kebijakan tukar ukuran'],
    };
  }

  if (faqHit && !category && !occasion && budget === null) {
    return {text: faqHit.answer, productIds: [], followUps: defaultFollowUps};
  }

  if (/semua koleksi|lihat koleksi|rekomendasi|terlaris/.test(text) && !category && !occasion && budget === null) {
    const top = all.filter(p => totalStock(p) > 0).slice(0, 3);
    return {text: 'Ini tiga koleksi yang masih ada stoknya.', productIds: top.map(p => p.id), followUps: defaultFollowUps};
  }

  if (!category && !occasion && budget === null) {
    return {
      text: 'Maaf, aku hanya bisa menjawab soal koleksi, ukuran, stok, pengiriman, dan retur Batik Riana Kesuma. Coba sebut acaranya, jenis bajunya, atau budget kamu.',
      productIds: [], followUps: defaultFollowUps,
    };
  }

  const matches = all
    .filter(p => totalStock(p) > 0)
    .filter(p => !category || p.category === category)
    .filter(p => !occasion || p.occasions.includes(occasion))
    .filter(p => budget === null || p.price <= budget)
    .slice(0, 3);

  const asked = [
    category && categoryLabels[category].toLowerCase(),
    occasion && `untuk ${occasionLabels[occasion].toLowerCase()}`,
    budget !== null && `di bawah ${formatRupiah(budget)}`,
  ].filter(Boolean).join(' ');

  if (!matches.length) {
    return {
      text: `Belum ada yang cocok ${asked} di katalog yang stoknya tersedia. Coba naikkan budget atau pilih jenis lain.`,
      productIds: [], followUps: ['Lihat semua koleksi', 'Batik di bawah 1 juta'],
    };
  }

  const sizes = matches.map(p => `${p.name}: ${inStockSizes(p).join(', ')}`).join('; ');
  return {
    text: `Ini ${matches.length} pilihan dari katalog ${asked}. Ukuran yang masih ada stoknya: ${sizes}.`,
    productIds: matches.map(p => p.id),
    followUps: ['Cara cek ukuran', 'Kebijakan tukar ukuran', 'Ongkir ke luar Jawa'],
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
