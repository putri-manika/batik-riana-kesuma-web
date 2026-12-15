// TODO-UPDATE-COMMENT: the catalog now comes from the Data Science team's dataset in shared/data/catalog.json
// ---
// Sample catalog for the prototype, shared by the web app and the API.
// Names and prices follow the Figma file. The API seeds Postgres from this list.
import dataset from './data/catalog.json';

export type Category = 'kemeja-wanita' | 'kemeja-pria' | 'kain' | 'dress' | 'outer' | 'blouse' | 'kebaya' | 'shawl';
export type Technique = 'tulis';
export type Occasion = 'formal' | 'semi-formal' | 'kasual';
export type Size = 'XS' | 'S' | 'M' | 'L' | 'XL' | '3L' | 'All size';
export type SizeChart = 'women' | 'men';

export type Product = {
  id: string;
  name: string;
  category: Category;
  technique?: Technique;
  colours: string[];
  occasions: Occasion[];
  price: number;
  stock: Partial<Record<Size, number>>;
  material?: string;
  sizeChart?: SizeChart;
  preorder: boolean;
};

export const categoryLabels: Record<Category, string> = {
  'kemeja-wanita': 'Kemeja wanita',
  'kemeja-pria': 'Kemeja pria',
  kain: 'Kain batik',
  dress: 'Dress',
  outer: 'Outer & blazer',
  blouse: 'Blouse',
  kebaya: 'Kebaya',
  shawl: 'Shawl & selendang',
};

export const techniqueLabels: Record<Technique, string> = {
  tulis: 'Batik tulis',
};

export const occasionLabels: Record<Occasion, string> = {
  formal: 'Formal',
  'semi-formal': 'Semi-formal',
  kasual: 'Kasual',
};

export const categories = Object.keys(categoryLabels) as Category[];
export const occasions = Object.keys(occasionLabels) as Occasion[];

export const IFW_COLLECTION_SLUG = 'ifw-2026';

// Curated silk, batik tulis, and runway-tier pieces featured under Indonesia Fashion Week 2026.
export const ifwProductIds = new Set([
  'BRK-019',
  'BRK-017',
  'BRK-024',
  'BRK-016',
  'BRK-015',
  'BRK-021',
  'BRK-022',
  'BRK-023',
  'BRK-013',
  'BRK-018',
]);

export const isIfwProduct = (p: Product) => ifwProductIds.has(p.id);

export const sizeOrder: Size[] = ['XS', 'S', 'M', 'L', 'XL', '3L', 'All size'];

export const budgets = [
  {value: 'lt-1000', label: 'Di bawah Rp 1.000.000', test: (p: number) => p < 1_000_000},
  {value: '1000-2000', label: 'Rp 1 juta sampai 2 juta', test: (p: number) => p >= 1_000_000 && p <= 2_000_000},
  {value: 'gt-2000', label: 'Di atas 2 juta', test: (p: number) => p > 2_000_000},
] as const;
export type Budget = (typeof budgets)[number]['value'];

type DatasetProduct = (typeof dataset)[number];

const categoryByName: Record<string, Category> = {
  'Kemeja Wanita': 'kemeja-wanita', 'Kemeja Pria': 'kemeja-pria', Kain: 'kain', Dress: 'dress', 'Outer / Blazer': 'outer', Blouse: 'blouse',
  Kebaya: 'kebaya', 'Shawl / Selendang': 'shawl',
};
const occasionByName: Record<string, Occasion> = {Formal: 'formal', 'Semi-Formal': 'semi-formal', Kasual: 'kasual'};
const sizeByName: Record<string, Size> = {
  XS: 'XS', S: 'S', M: 'M', L: 'L', XL: 'XL', '3L': '3L', 'All Size': 'All size', 'Kain (200 x 105 cm)': 'All size', 'Request by PO': 'All size',
};

function fromDataset(r: DatasetProduct): Product {
  const sizes = r.sizes_available.flatMap(s => sizeByName[s] ?? []);
  return {
    id: r.product_id,
    name: r.product_name.split('|')[0].trim(),
    category: categoryByName[r.category],
    ...(/batik tulis/i.test(`${r.product_name} ${r.material ?? ''}`) ? {technique: 'tulis' as const} : {}),
    colours: r.colors_standardized,
    occasions: [occasionByName[r.occasion]],
    price: r.price_idr,
    stock: Object.fromEntries(sizes.map(s => [s, r.stock])),
    ...(r.material ? {material: r.material} : {}),
    ...(r.chart_ref ? {sizeChart: r.chart_ref === 'men_standard' ? 'men' as const : 'women' as const} : {}),
    preorder: r.is_preorder_available,
  };
}

export const seedProducts: Product[] = dataset.map(fromDataset);

export const variantPrices = dataset.flatMap(r => ('variants' in r ? r.variants : []).map(v => v.price_idr));

export const inStockSizes = (p: Product) => sizeOrder.filter(s => (p.stock[s] ?? 0) > 0);
export const totalStock = (p: Product) => Object.values(p.stock).reduce((a, b) => a + (b ?? 0), 0);

// TODO-UPDATE-COMMENT: the dataset has no motif field, so colour replaces motif in the ranking
// ---
// Alternatives for a product, in priority order: same category, same motif, shared
// occasions. Only items with stock. The plan asks for at most three when sold out.
export function similarProducts(p: Product, all: Product[], limit = 4) {
  return all
    .filter(o => o.id !== p.id && totalStock(o) > 0)
    .map(o => ({o, score: (o.category === p.category ? 2 : 0) + o.occasions.filter(x => p.occasions.includes(x)).length + o.colours.filter(c => p.colours.includes(c)).length}))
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
  inStock?: boolean;
  sort?: SortKey;
};

export type SortKey = 'terbaru' | 'termurah' | 'termahal';
export const sortKeys: SortKey[] = ['terbaru', 'termurah', 'termahal'];

export function matchesText(p: Product, q: string) {
  const text = q.trim().toLowerCase();
  if (!text) return true;
  return [p.name, categoryLabels[p.category], p.technique && techniqueLabels[p.technique], p.material, ...p.colours].join(' ').toLowerCase().includes(text);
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
    && (!query.inStock || totalStock(p) > 0));
  return sortProducts(rows, query.sort ?? 'terbaru');
}

export function sortProducts(rows: Product[], sort: SortKey) {
  const copy = [...rows];
  // TODO-UPDATE-COMMENT: 'terbaru' now keeps the dataset order (BRK-001 first), which is not known to be newest first
  // ---
  // 'terbaru' keeps catalog order, which lists the newest pieces first.
  if (sort === 'termurah') copy.sort((a, b) => a.price - b.price);
  if (sort === 'termahal') copy.sort((a, b) => b.price - a.price);
  return copy;
}
