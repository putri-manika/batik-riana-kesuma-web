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
    category: {...categoryLabels, 'kebaya-kain': 'Kebaya & batik cloth'},
    technique: {tulis: 'Hand-drawn batik', cap: 'Stamped batik', kombinasi: 'Hand-drawn & stamped'},
    occasion: {kondangan: 'Wedding guest', kerja: 'Work', santai: 'Casual', hadiah: 'Gift'},
    budget: {'lt-500': 'Under Rp 500.000', '500-1000': 'Rp 500.000 to 1 million', 'gt-1000': 'Over 1 million'},
    colour: {Hitam: 'Black', Coklat: 'Brown', Krem: 'Cream', Biru: 'Blue'},
  },
};