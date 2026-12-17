// The catalog types, labels and helpers live in shared/ so the API uses the same
// ones. Pages read live products through useCatalog() in src/lib/catalog.tsx.
export * from '@shared/catalog';

export const productPhoto = (id: string) => `/images/products/${id}.webp`;
export const productPhotoSet = (id: string) => (import.meta.env.PROD ? `/images/products/${id}-400.webp 400w, ${productPhoto(id)} 720w` : undefined);
