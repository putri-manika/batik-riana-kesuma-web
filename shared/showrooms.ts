export type StoreLocation = {
  id: string;
  name: string;
  city: string;
  type: 'showroom' | 'counter';
  address: string;
};

export const STORE_LOCATIONS = [
  {id: 'bintaro', name: 'Showroom dan kantor pusat Bintaro', city: 'Bintaro', type: 'showroom', address: 'Bintaro'},
  {id: 'solo', name: 'Showroom Solo', city: 'Solo', type: 'showroom', address: 'Solo'},
  {id: 'metro-pim', name: 'Metro Pondok Indah Mall', city: 'Jakarta', type: 'counter', address: 'Metro dan SOGO Pondok Indah Mall'},
  {id: 'sogo-pim', name: 'SOGO Pondok Indah Mall', city: 'Jakarta', type: 'counter', address: 'Metro dan SOGO Pondok Indah Mall'},
  {id: 'plaza-indonesia', name: 'Plaza Indonesia', city: 'Jakarta', type: 'counter', address: 'Plaza Indonesia'},
  {id: 'grand-indonesia', name: 'Grand Indonesia', city: 'Jakarta', type: 'counter', address: 'Grand Indonesia'},
  {id: 'sarinah-thamrin', name: 'Sarinah Thamrin', city: 'Jakarta', type: 'counter', address: 'Sarinah Thamrin'},
  {id: 'sogo-tunjungan-plaza', name: 'SOGO Tunjungan Plaza', city: 'Surabaya', type: 'counter', address: 'SOGO Tunjungan Plaza'},
] as const satisfies readonly StoreLocation[];

export const PICKUP_LOCATIONS = STORE_LOCATIONS.filter(l => l.type === 'showroom');

export type PickupLocationId = Extract<(typeof STORE_LOCATIONS)[number], {type: 'showroom'}>['id'];

export const PICKUP_LOCATION_IDS = PICKUP_LOCATIONS.map(l => l.id as PickupLocationId);
