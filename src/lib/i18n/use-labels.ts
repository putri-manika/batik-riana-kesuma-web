import {labels, type Labels} from './labels';
import {useLocale} from './locale-context';

export function useLabels(): Labels {
  return labels[useLocale().locale];
}