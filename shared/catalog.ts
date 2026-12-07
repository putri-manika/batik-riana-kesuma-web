// Sample catalog for the prototype, shared by the web app and the API.
// Names and prices follow the Figma file. The API seeds Postgres from this list.

export type Category = 'women' | 'men' | 'kebaya-kain' | 'casual' | 'muslim' | 'shawl';
export type Technique = 'tulis' | 'cap' | 'kombinasi';
export type Occasion = 'kondangan' | 'kerja' | 'santai' | 'hadiah';
export type Size = 'S' | 'M' | 'L' | 'XL' | 'XXL' | 'All size';

export type Product = {
  id: string;
  name: string;
  category: Category;
  technique: Technique;
  motif: string;
  origin: string;
  colours: string[];
  occasions: Occasion[];
  price: number;
  originalPrice?: number;
  rating: number;
  reviews: number;
  isNew?: boolean;
  stock: Partial<Record<Size, number>>;
  description: string;
  material: string;
  care: string;
};

export const categoryLabels: Record<Category, string> = {
  women: "Women's",
  men: "Men's",
  'kebaya-kain': 'Kebaya & kain',
  casual: 'Casual wear',
  muslim: 'Muslim wear',
  shawl: 'Shawls',
};

export const techniqueLabels: Record<Technique, string> = {
  tulis: 'Batik tulis',
  cap: 'Batik cap',
  kombinasi: 'Tulis & cap',
};

export const occasionLabels: Record<Occasion, string> = {
  kondangan: 'Kondangan',
  kerja: 'Kerja',
  santai: 'Santai',
  hadiah: 'Hadiah',
};

export const categories = Object.keys(categoryLabels) as Category[];
export const techniques = Object.keys(techniqueLabels) as Technique[];
export const occasions = Object.keys(occasionLabels) as Occasion[];

export const sizeOrder: Size[] = ['S', 'M', 'L', 'XL', 'XXL', 'All size'];

export const budgets = [
  {value: 'lt-500', label: 'Di bawah Rp 500.000', test: (p: number) => p < 500_000},
  {value: '500-1000', label: 'Rp 500.000 sampai 1 juta', test: (p: number) => p >= 500_000 && p <= 1_000_000},
  {value: 'gt-1000', label: 'Di atas 1 juta', test: (p: number) => p > 1_000_000},
] as const;
export type Budget = (typeof budgets)[number]['value'];

export const seedProducts: Product[] = [
  {
    id: 'silk-monochrome-long-outer', name: 'Silk Monochrome Batik Long Outer', category: 'women', technique: 'tulis', motif: 'Sogan', origin: 'Solo',
    colours: ['Hitam', 'Sogan'], occasions: ['kondangan', 'hadiah'], price: 1_295_000, originalPrice: 1_850_000, rating: 4.9, reviews: 33,
    stock: {S: 2, M: 4, L: 3, XL: 1},
    description: 'Outer panjang berbahan sutra ATBM dengan motif batik tulis monokrom. Potongan longgar, cocok dipadukan dengan inner polos untuk acara formal maupun kasual.',
    material: 'Sutra ATBM, pewarna alam.', care: 'Cuci tangan dengan lerak, jemur di tempat teduh.',
  },
  {
    id: 'kemeja-parang-slim-fit', name: 'Kemeja Batik Parang Slim Fit', category: 'men', technique: 'cap', motif: 'Parang', origin: 'Solo',
    colours: ['Coklat', 'Sogan'], occasions: ['kondangan', 'kerja'], price: 925_000, rating: 4.5, reviews: 57, isNew: true,
    stock: {M: 5, L: 6, XL: 3, XXL: 2},
    description: 'Kemeja lengan panjang potongan slim dengan motif parang klasik. Kerah tegak dan kancing tertutup.',
    material: 'Katun primisima.', care: 'Cuci terbalik dengan air dingin, setrika suhu sedang.',
  },
  {
    id: 'kebaya-kutubaru-sido-mukti', name: 'Kebaya Kutubaru & Kain Sido Mukti', category: 'kebaya-kain', technique: 'tulis', motif: 'Sido Mukti', origin: 'Solo',
    colours: ['Krem', 'Sogan'], occasions: ['kondangan'], price: 2_450_000, rating: 5.0, reviews: 12,
    stock: {S: 1, M: 2, L: 1},
    description: 'Set kebaya kutubaru dan kain panjang motif Sido Mukti, motif yang biasa dipakai di hari pernikahan.',
    material: 'Brokat katun, kain batik tulis katun primisima.', care: 'Dry clean.',
  },
  {
    id: 'selendang-sutra-truntum', name: 'Selendang Sutra Motif Truntum', category: 'shawl', technique: 'tulis', motif: 'Truntum', origin: 'Solo',
    colours: ['Hitam', 'Krem'], occasions: ['hadiah', 'kondangan'], price: 455_000, originalPrice: 650_000, rating: 4.7, reviews: 21,
    stock: {'All size': 8},
    description: 'Selendang sutra ringan dengan motif truntum, lambang cinta yang tumbuh kembali. Hadiah yang pas untuk orang tua.',
    material: 'Sutra, 180 x 50 cm.', care: 'Cuci tangan, jangan diperas.',
  },
  {
    id: 'dress-midi-kawung-sogan', name: 'Dress Midi Kawung Sogan', category: 'women', technique: 'tulis', motif: 'Kawung', origin: 'Solo',
    colours: ['Sogan', 'Coklat'], occasions: ['kerja', 'kondangan'], price: 1_650_000, rating: 4.9, reviews: 18,
    stock: {S: 3, M: 2, L: 0, XL: 1},
    description: 'Dress midi dengan motif kawung warna sogan. Pinggang karet di belakang, ada saku samping.',
    material: 'Katun primisima.', care: 'Cuci tangan, jemur di tempat teduh.',
  },
  {
    id: 'blouse-sekar-jagad', name: 'Blouse Katun Motif Sekar Jagad', category: 'casual', technique: 'cap', motif: 'Sekar Jagad', origin: 'Solo',
    colours: ['Biru', 'Krem'], occasions: ['kerja', 'santai'], price: 595_000, originalPrice: 850_000, rating: 4.6, reviews: 40,
    stock: {S: 4, M: 6, L: 5, XL: 2},
    description: 'Blouse lengan tiga perempat dengan motif sekar jagad. Ringan untuk dipakai kerja sehari-hari.',
    material: 'Katun.', care: 'Bisa dicuci mesin dengan mode lembut.',
  },
  {
    id: 'tunik-lasem-indigo', name: 'Tunik Batik Lasem Indigo', category: 'muslim', technique: 'tulis', motif: 'Lasem', origin: 'Lasem',
    colours: ['Biru'], occasions: ['kerja', 'santai'], price: 1_125_000, rating: 4.8, reviews: 26, isNew: true,
    stock: {M: 3, L: 2, XL: 2},
    description: 'Tunik panjang dengan motif pesisir Lasem berwarna indigo. Lengan panjang dengan manset kancing.',
    material: 'Katun, pewarna indigo alam.', care: 'Cuci terpisah untuk tiga cucian pertama.',
  },
  {
    id: 'outer-pria-truntum-hitam', name: 'Outer Pria Batik Truntum Hitam', category: 'men', technique: 'kombinasi', motif: 'Truntum', origin: 'Solo',
    colours: ['Hitam'], occasions: ['kondangan', 'santai'], price: 1_395_000, rating: 4.9, reviews: 9,
    stock: {M: 0, L: 0, XL: 0},
    description: 'Outer pria tanpa kancing dengan motif truntum di atas dasar hitam. Dipakai di atas kaus atau kemeja polos.',
    material: 'Katun primisima.', care: 'Dry clean disarankan.',
  },
  {
    id: 'kimono-outer-lereng', name: 'Kimono Outer Batik Lereng', category: 'women', technique: 'cap', motif: 'Lereng', origin: 'Solo',
    colours: ['Coklat', 'Krem'], occasions: ['santai', 'kerja'], price: 980_000, originalPrice: 1_400_000, rating: 4.8, reviews: 21,
    stock: {'All size': 5},
    description: 'Kimono outer dengan motif lereng diagonal. Satu ukuran untuk badan S sampai XL.',
    material: 'Rayon.', care: 'Cuci tangan dengan air dingin.',
  },
  {
    id: 'kemeja-lengan-pendek-megamendung', name: 'Kemeja Lengan Pendek Megamendung', category: 'men', technique: 'cap', motif: 'Megamendung', origin: 'Cirebon',
    colours: ['Biru'], occasions: ['kerja', 'santai'], price: 745_000, rating: 4.7, reviews: 31,
    stock: {M: 4, L: 4, XL: 3, XXL: 1},
    description: 'Kemeja lengan pendek dengan motif megamendung khas Cirebon. Bahan adem untuk dipakai seharian.',
    material: 'Katun.', care: 'Bisa dicuci mesin dengan mode lembut.',
  },
  {
    id: 'kain-panjang-sidoluhur', name: 'Kain Panjang Sidoluhur', category: 'kebaya-kain', technique: 'tulis', motif: 'Sidoluhur', origin: 'Solo',
    colours: ['Sogan'], occasions: ['kondangan', 'hadiah'], price: 1_200_000, rating: 4.9, reviews: 14,
    stock: {'All size': 3},
    description: 'Kain panjang batik tulis motif sidoluhur, 250 x 105 cm. Bisa dipakai sebagai jarik atau dijahit.',
    material: 'Katun primisima.', care: 'Cuci tangan dengan lerak.',
  },
  {
    id: 'pashmina-batik-cap-sekar', name: 'Pashmina Batik Cap Sekar', category: 'muslim', technique: 'cap', motif: 'Sekar Jagad', origin: 'Solo',
    colours: ['Krem', 'Biru'], occasions: ['santai', 'hadiah'], price: 285_000, rating: 4.6, reviews: 48,
    stock: {'All size': 15},
    description: 'Pashmina katun dengan motif sekar jagad. Panjang 180 cm, jatuh dan tidak licin.',
    material: 'Katun voal.', care: 'Bisa dicuci mesin dengan mode lembut.',
  },
];

export const inStockSizes = (p: Product) => sizeOrder.filter(s => (p.stock[s] ?? 0) > 0);
export const totalStock = (p: Product) => Object.values(p.stock).reduce((a, b) => a + (b ?? 0), 0);
export const discountPercent = (p: Product) => (p.originalPrice ? Math.round((1 - p.price / p.originalPrice) * 100) : 0);

// Alternatives for a product, in priority order: same category, same motif, shared
// occasions. Only items with stock. The plan asks for at most three when sold out.
export function similarProducts(p: Product, all: Product[], limit = 4) {
  return all
    .filter(o => o.id !== p.id && totalStock(o) > 0)
    .map(o => ({o, score: (o.category === p.category ? 2 : 0) + (o.motif === p.motif ? 2 : 0) + o.occasions.filter(x => p.occasions.includes(x)).length}))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(x => x.o);
}

export type ProductQuery = {
  q?: string;
  category?: Category;
  occasion?: Occasion;
  budget?: Budget;
  size?: Size;
  colour?: string;
  technique?: Technique;
  inStock?: boolean;
  sort?: SortKey;
};

export type SortKey = 'terbaru' | 'termurah' | 'termahal' | 'rating';
export const sortKeys: SortKey[] = ['terbaru', 'termurah', 'termahal', 'rating'];

export function matchesText(p: Product, q: string) {
  const text = q.trim().toLowerCase();
  if (!text) return true;
  return [p.name, p.motif, p.origin, categoryLabels[p.category], techniqueLabels[p.technique], ...p.colours].join(' ').toLowerCase().includes(text);
}

// One filter used by the catalog page and by GET /api/products, so both agree.
export function filterProducts(all: Product[], query: ProductQuery) {
  const budget = budgets.find(b => b.value === query.budget);
  const rows = all.filter(p =>
    (!query.q || matchesText(p, query.q))
    && (!query.category || p.category === query.category)
    && (!query.occasion || p.occasions.includes(query.occasion))
    && (!budget || budget.test(p.price))
    && (!query.size || (p.stock[query.size] ?? 0) > 0)
    && (!query.colour || p.colours.includes(query.colour))
    && (!query.technique || p.technique === query.technique)
    && (!query.inStock || totalStock(p) > 0));
  return sortProducts(rows, query.sort ?? 'terbaru');
}

export function sortProducts(rows: Product[], sort: SortKey) {
  const copy = [...rows];
  // 'terbaru' keeps catalog order, which lists the newest pieces first.
  if (sort === 'termurah') copy.sort((a, b) => a.price - b.price);
  if (sort === 'termahal') copy.sort((a, b) => b.price - a.price);
  if (sort === 'rating') copy.sort((a, b) => b.rating - a.rating);
  return copy;
}
