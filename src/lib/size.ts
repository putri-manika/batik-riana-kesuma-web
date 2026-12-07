import type {Size} from '../../shared/catalog';

export type Fit = 'pas' | 'longgar';

// Guess: a simple body-size chart until the client sends the real one per product.
const chart: {size: Size; maxHeight: number; maxWeight: number}[] = [
  {size: 'S', maxHeight: 158, maxWeight: 50},
  {size: 'M', maxHeight: 165, maxWeight: 60},
  {size: 'L', maxHeight: 172, maxWeight: 70},
  {size: 'XL', maxHeight: 180, maxWeight: 82},
  {size: 'XXL', maxHeight: 999, maxWeight: 999},
];

export function recommendSize(heightCm: number, weightKg: number, fit: Fit): Size {
  const byHeight = chart.findIndex(r => heightCm <= r.maxHeight);
  const byWeight = chart.findIndex(r => weightKg <= r.maxWeight);
  let index = Math.max(byHeight, byWeight);
  if (fit === 'longgar') index = Math.min(index + 1, chart.length - 1);
  return chart[index].size;
}
