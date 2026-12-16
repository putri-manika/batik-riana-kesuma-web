export const RUPIAH_PER_POINT = 10_000;

export const LOYALTY_TIERS = [
  {name: 'Kerabat', minPoints: 0},
  {name: 'Sahabat', minPoints: 100},
  {name: 'Keluarga', minPoints: 300},
] as const;

export type LoyaltyTier = (typeof LOYALTY_TIERS)[number]['name'];

export type LoyaltySummary = {
  phone: string;
  orders: number;
  totalSpent: number;
  points: number;
  tier: LoyaltyTier;
  nextTier: LoyaltyTier | null;
  pointsToNext: number | null;
};

export const normalizePhone = (phone: string) => phone.replace(/[\s-]/g, '').replace(/^\+62/, '0');

export function maskPhone(phone: string) {
  const p = normalizePhone(phone);
  return `${p.slice(0, 4)}${'*'.repeat(Math.max(p.length - 7, 0))}${p.slice(-3)}`;
}

export function loyaltySummary(phone: string, orderTotals: number[]): LoyaltySummary {
  const totalSpent = orderTotals.reduce((n, t) => n + t, 0);
  const points = Math.floor(totalSpent / RUPIAH_PER_POINT);
  const reached = LOYALTY_TIERS.filter(t => points >= t.minPoints);
  const next = LOYALTY_TIERS[reached.length];
  return {
    phone: maskPhone(phone),
    orders: orderTotals.length,
    totalSpent,
    points,
    tier: reached[reached.length - 1].name,
    nextTier: next?.name ?? null,
    pointsToNext: next ? next.minPoints - points : null,
  };
}
