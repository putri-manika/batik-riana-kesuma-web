import {categoryLabels, occasionLabels, techniqueLabels, type Category, type Occasion, type Technique} from '../../../shared/catalog';
import type {Locale} from './locale';

export type Labels = {
  category: Record<Category, string>;
  technique: Record<Technique, string>;
  occasion: Record<Occasion, string>;
};

export const labels: Record<Locale, Labels> = {
  id: {category: categoryLabels, technique: techniqueLabels, occasion: occasionLabels},
  en: {
    category: {...categoryLabels, 'kebaya-kain': 'Kebaya & batik cloth'},
    technique: {tulis: 'Hand-drawn batik', cap: 'Stamped batik', kombinasi: 'Hand-drawn & stamped'},
    occasion: {kondangan: 'Wedding guest', kerja: 'Work', santai: 'Casual', hadiah: 'Gift'},
  },
};