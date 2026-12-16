export type Showroom = {
  city: string;
  place: string;
  hours: string;
};

export const showrooms: Showroom[] = [
  {city: 'Solo', place: 'Kepatihan', hours: '09.00 - 18.00 WIB'},
  {city: 'Jakarta', place: 'Plaza Indonesia', hours: '10.00 - 22.00 WIB'},
  {city: 'Surabaya', place: 'Tunjungan Plaza', hours: '10.00 - 22.00 WIB'},
  {city: 'Tangerang', place: 'Bintaro Jaya', hours: '09.00 - 20.00 WIB'},
];

export const showroomMapsUrl = (place: string, city: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Batik Riana Kesuma ${place} ${city}`)}`;
