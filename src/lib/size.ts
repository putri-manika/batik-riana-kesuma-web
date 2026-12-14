import chart from '../../shared/data/size_chart.json';
import type {SizeChart} from '../../shared/catalog';

export type Fit = 'pas' | 'longgar';

const EASE_CM = 4;

const charts: Record<SizeChart, {size: string; chest: number}[]> = {
  women: chart.women_standard.map(r => ({size: r.catalog_size_key, chest: r.chest_cm})),
  men: chart.men_standard.map(r => ({size: r.catalog_size_key, chest: r.chest_cm})),
};

export function recommendSize(chestCm: number, sizeChart: SizeChart, fit: Fit): string | null {
  const rows = charts[sizeChart];
  const index = rows.findIndex(r => r.chest >= chestCm + EASE_CM);
  if (index === -1) return null;
  return rows[fit === 'longgar' ? Math.min(index + 1, rows.length - 1) : index].size;
}
