import type {Category, Product} from '@shared/catalog';

export const pairings: Record<Category, Category[]> = {
  kebaya: ['kain', 'shawl'],
  dress: ['outer'],
  'kemeja-pria': ['kain'],
  blouse: ['kain', 'outer'],
  'kemeja-wanita': ['kain', 'outer'],
  kain: ['kebaya', 'blouse', 'kemeja-pria'],
  outer: ['dress', 'blouse'],
  shawl: ['kebaya', 'dress'],
};

const orderable = (p: Product) => p.sizeMode === 'request_po' || p.preorder || Object.values(p.stock).some(n => (n ?? 0) > 0);

export function completeTheLook(sources: Product[], all: Product[], limit: number, exclude: string[] = []) {
  const wanted = new Set(sources.flatMap(s => pairings[s.category]));
  const owned = new Set(sources.map(s => s.category));
  const skip = new Set([...sources.map(s => s.id), ...exclude]);
  const seen = new Map<Category, number>();
  return all
    .filter(p => wanted.has(p.category) && !owned.has(p.category) && !skip.has(p.id) && orderable(p))
    .map(p => ({p, score: sources.reduce((n, s) => n + p.occasions.filter(o => s.occasions.includes(o)).length + p.colours.filter(c => s.colours.includes(c)).length, 0)}))
    .sort((a, b) => b.score - a.score)
    .map(({p}) => {
      const rank = seen.get(p.category) ?? 0;
      seen.set(p.category, rank + 1);
      return {p, rank};
    })
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit)
    .map(x => x.p);
}
