import {budgets, categoryLabels, occasionLabels, techniqueLabels, type Budget, type Category, type Occasion, type Technique} from '../../../shared/catalog';
import type {Locale} from './locale';

export type Labels = {
  category: Record<Category, string>;
  technique: Record<Technique, string>;
  occasion: Record<Occasion, string>;
  budget: Record<Budget, string>;
  colour: Record<string, string>;
};

export const labels: Record<Locale, Labels> = {
  id: {
    category: categoryLabels,
    technique: techniqueLabels,
    occasion: occasionLabels,
    budget: Object.fromEntries(budgets.map(b => [b.value, b.label])) as Record<Budget, string>,
    colour: {},
  },
  en: {
    category: {'kemeja-wanita': "Women's shirts", 'kemeja-pria': "Men's shirts", kain: 'Batik cloth', dress: 'Dresses', outer: 'Outers & blazers', blouse: 'Blouses', kebaya: 'Kebaya', shawl: 'Shawls & selendang'},
    technique: {tulis: 'Hand-drawn batik'},
    occasion: {formal: 'Formal', 'semi-formal': 'Semi-formal', kasual: 'Casual'},
    budget: {'lt-1000': 'Under Rp 1.000.000', '1000-2000': 'Rp 1 to 2 million', 'gt-2000': 'Over 2 million'},
    colour: {
      'Abu-abu': 'Grey', Biru: 'Blue', Cokelat: 'Brown', Emas: 'Gold', Hijau: 'Green', Hitam: 'Black', Kuning: 'Yellow',
      Merah: 'Red', 'Merah Muda': 'Pink', Oranye: 'Orange', Perak: 'Silver', Putih: 'White', Ungu: 'Purple',
    },
  },
};