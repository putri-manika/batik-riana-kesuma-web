export const id = {
  'brand': 'Batik Riana Kesuma',
  'nav.openMenu': 'Buka menu',
  'nav.mainMenu': 'Menu utama',
  'nav.home': 'Beranda',
  'nav.all': 'Semua koleksi',
  'nav.cart': 'Keranjang',
  'nav.cartAria': 'Keranjang, {count} barang',
  'search.label': 'Cari batik',
  'theme.toLight': 'Ubah ke tema terang',
  'theme.toDark': 'Ubah ke tema gelap',
  'lang.switch': 'Ubah bahasa ke Inggris',
} as const;

export type MessageKey = keyof typeof id;

export const en: Record<MessageKey, string> = {
  'brand': 'Batik Riana Kesuma',
  'nav.openMenu': 'Open menu',
  'nav.mainMenu': 'Main menu',
  'nav.home': 'Home',
  'nav.all': 'All collections',
  'nav.cart': 'Cart',
  'nav.cartAria': 'Cart, {count} items',
  'search.label': 'Search batik',
  'theme.toLight': 'Switch to light theme',
  'theme.toDark': 'Switch to dark theme',
  'lang.switch': 'Switch language to Indonesian',
};

export const messages = {id, en};