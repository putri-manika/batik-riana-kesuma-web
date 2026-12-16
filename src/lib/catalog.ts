import chart from '@shared/data/size_chart.json';
import type {SizeChart} from '@/data/products';

export {CatalogProvider} from './catalog-provider';
export {useCatalog, type CatalogStatus} from './catalog-context';

export const chartSizes: Record<SizeChart, string[]> = {
  women: chart.women_standard.map(r => r.catalog_size_key),
  men: chart.men_standard.map(r => r.catalog_size_key),
};
