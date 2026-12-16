import {STORE_LOCATIONS} from '@shared/showrooms';

export {PICKUP_LOCATIONS, STORE_LOCATIONS, type StoreLocation} from '@shared/showrooms';

export const storeCities = [...new Set(STORE_LOCATIONS.map(l => l.city))];

export const showroomMapsUrl = (place: string, city: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Batik Riana Kesuma ${place} ${city}`)}`;
