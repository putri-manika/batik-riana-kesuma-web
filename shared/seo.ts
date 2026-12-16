export const SITE_NAME = 'Batik Riana Kesuma';
export const DEFAULT_SITE_URL = 'https://batik-riana-kesuma.netlify.app';
export const DEFAULT_OG_IMAGE_PATH = '/og-image.jpg';
export const DEFAULT_OG_IMAGE_WIDTH = 1200;
export const DEFAULT_OG_IMAGE_HEIGHT = 630;
export const INSTAGRAM_SAME_AS = 'https://www.instagram.com/batik.rianakesuma/';

export const DEFAULT_HOME_TITLE_ID = 'Batik Riana Kesuma - Batik Tulis & Cap Pengrajin Solo';
export const DEFAULT_HOME_TITLE_EN = 'Batik Riana Kesuma - Hand-Drawn & Stamped Batik from Solo';
export const DEFAULT_DESCRIPTION_ID = 'Koleksi batik tulis dan cap karya pengrajin Solo & Lasem. Kemeja, dress, kebaya, outer, dan kain batik sutra. Gratis ongkir mulai Rp 1.000.000.';
export const DEFAULT_DESCRIPTION_EN = 'Hand-drawn and hand-stamped batik by Solo and Lasem artisans. Shirts, dresses, kebaya, outerwear, and silk fabrics. Free shipping from Rp 1,000,000.';
export const DEFAULT_OG_IMAGE_ALT_ID = 'Koleksi Batik Riana Kesuma, batik tulis dan cap karya pengrajin Solo';
export const DEFAULT_OG_IMAGE_ALT_EN = 'Batik Riana Kesuma collection, hand-drawn and stamped batik from Solo';

export type SeoLocale = 'id' | 'en';

export type SeoProductInput = {
  id: string;
  name: string;
  category: string;
  categoryLabel: string;
  techniqueLabel?: string;
  colours: string[];
  occasionLabels: string[];
  price: number;
  priceFormatted: string;
  material?: string;
  inStock: boolean;
  preorder: boolean;
  imagePath: string;
};

export type PageSeo = {
  title: string;
  description: string;
  canonicalPath: string;
  ogType: 'website' | 'product';
  imagePath: string;
  imageAlt: string;
  imageWidth?: number;
  imageHeight?: number;
  imageType?: string;
  locale: SeoLocale;
  noindex?: boolean;
  productPrice?: number;
  productCurrency?: 'IDR';
  productAvailability?: 'instock' | 'oos' | 'preorder';
  jsonLd: Record<string, unknown>[];
};

export function normalizeSiteUrl(raw?: string): string {
  const url = (raw || DEFAULT_SITE_URL).trim().replace(/\/+$/, '');
  return url || DEFAULT_SITE_URL;
}

export function absoluteUrl(path: string, siteUrl = DEFAULT_SITE_URL): string {
  if (/^https?:\/\//i.test(path)) return path;
  const base = normalizeSiteUrl(siteUrl);
  const rel = path.startsWith('/') ? path : `/${path}`;
  return `${base}${rel}`;
}

export function ogLocaleFor(locale: SeoLocale): {current: string; alternate: string} {
  return locale === 'en'
    ? {current: 'en_US', alternate: 'id_ID'}
    : {current: 'id_ID', alternate: 'en_US'};
}

export function organizationJsonLd(siteUrl = DEFAULT_SITE_URL): Record<string, unknown> {
  const base = normalizeSiteUrl(siteUrl);
  return {
    '@context': 'https://schema.org',
    '@type': 'ClothingStore',
    '@id': `${base}/#store`,
    name: SITE_NAME,
    url: `${base}/`,
    logo: `${base}/icon-512.png`,
    image: `${base}${DEFAULT_OG_IMAGE_PATH}`,
    description: DEFAULT_DESCRIPTION_ID,
    priceRange: 'Rp 500.000 - Rp 5.000.000',
    sameAs: [INSTAGRAM_SAME_AS],
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Kepatihan',
      addressLocality: 'Surakarta',
      addressRegion: 'Jawa Tengah',
      addressCountry: 'ID',
    },
    areaServed: 'ID',
    department: [
      {
        '@type': 'ClothingStore',
        name: 'Batik Riana Kesuma Solo',
        address: {'@type': 'PostalAddress', streetAddress: 'Kepatihan', addressLocality: 'Solo', addressCountry: 'ID'},
      },
      {
        '@type': 'ClothingStore',
        name: 'Batik Riana Kesuma Jakarta',
        address: {'@type': 'PostalAddress', streetAddress: 'Plaza Indonesia', addressLocality: 'Jakarta', addressCountry: 'ID'},
      },
      {
        '@type': 'ClothingStore',
        name: 'Batik Riana Kesuma Surabaya',
        address: {'@type': 'PostalAddress', streetAddress: 'Tunjungan Plaza', addressLocality: 'Surabaya', addressCountry: 'ID'},
      },
      {
        '@type': 'ClothingStore',
        name: 'Batik Riana Kesuma Tangerang',
        address: {'@type': 'PostalAddress', streetAddress: 'Bintaro Jaya', addressLocality: 'Tangerang', addressCountry: 'ID'},
      },
    ],
  };
}

export function websiteJsonLd(siteUrl = DEFAULT_SITE_URL): Record<string, unknown> {
  const base = normalizeSiteUrl(siteUrl);
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${base}/#website`,
    name: SITE_NAME,
    url: `${base}/`,
    inLanguage: ['id-ID', 'en-US'],
    publisher: {'@id': `${base}/#store`},
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${base}/katalog?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function breadcrumbJsonLd(
  items: {name: string; path: string}[],
  siteUrl = DEFAULT_SITE_URL,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path, siteUrl),
    })),
  };
}

export function buildHomeSeo(locale: SeoLocale = 'id', siteUrl = DEFAULT_SITE_URL): PageSeo {
  return {
    title: locale === 'en' ? DEFAULT_HOME_TITLE_EN : DEFAULT_HOME_TITLE_ID,
    description: locale === 'en' ? DEFAULT_DESCRIPTION_EN : DEFAULT_DESCRIPTION_ID,
    canonicalPath: '/',
    ogType: 'website',
    imagePath: DEFAULT_OG_IMAGE_PATH,
    imageAlt: locale === 'en' ? DEFAULT_OG_IMAGE_ALT_EN : DEFAULT_OG_IMAGE_ALT_ID,
    imageWidth: DEFAULT_OG_IMAGE_WIDTH,
    imageHeight: DEFAULT_OG_IMAGE_HEIGHT,
    imageType: 'image/jpeg',
    locale,
    jsonLd: [organizationJsonLd(siteUrl), websiteJsonLd(siteUrl)],
  };
}

export function buildCatalogSeo(
  opts: {
    title: string;
    categorySlug?: string;
    totalCount?: number;
    hasSearchOrFilters?: boolean;
    locale?: SeoLocale;
    homeLabel?: string;
  },
  siteUrl = DEFAULT_SITE_URL,
): PageSeo {
  const locale = opts.locale ?? 'id';
  const homeLabel = opts.homeLabel ?? (locale === 'en' ? 'Home' : 'Beranda');
  const canonicalPath = opts.categorySlug ? `/katalog?kategori=${encodeURIComponent(opts.categorySlug)}` : '/katalog';
  const countPart = opts.totalCount && opts.totalCount > 0
    ? (locale === 'en' ? `${opts.totalCount} pieces. ` : `${opts.totalCount} koleksi pilihan. `)
    : '';
  const description = locale === 'en'
    ? `Explore ${opts.title} by ${SITE_NAME}. ${countPart}Hand-drawn and stamped Solo batik with free shipping from Rp 1,000,000.`
    : `Jelajahi ${opts.title} dari ${SITE_NAME}. ${countPart}Batik tulis dan cap asli pengrajin Solo, gratis ongkir mulai Rp 1.000.000.`;

  return {
    title: `${opts.title} - ${SITE_NAME}`,
    description,
    canonicalPath,
    ogType: 'website',
    imagePath: DEFAULT_OG_IMAGE_PATH,
    imageAlt: `${opts.title} - ${SITE_NAME}`,
    imageWidth: DEFAULT_OG_IMAGE_WIDTH,
    imageHeight: DEFAULT_OG_IMAGE_HEIGHT,
    imageType: 'image/jpeg',
    locale,
    noindex: opts.hasSearchOrFilters ? true : undefined,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: opts.title,
        description,
        url: absoluteUrl(canonicalPath, siteUrl),
        isPartOf: {'@id': `${normalizeSiteUrl(siteUrl)}/#website`},
      },
      breadcrumbJsonLd(
        [
          {name: homeLabel, path: '/'},
          {name: opts.title, path: canonicalPath},
        ],
        siteUrl,
      ),
    ],
  };
}

export function buildProductSeo(
  product: SeoProductInput,
  opts: {locale?: SeoLocale; homeLabel?: string} = {},
  siteUrl = DEFAULT_SITE_URL,
): PageSeo {
  const locale = opts.locale ?? 'id';
  const homeLabel = opts.homeLabel ?? (locale === 'en' ? 'Home' : 'Beranda');
  const path = `/produk/${encodeURIComponent(product.id)}`;
  const details = [
    product.categoryLabel,
    product.techniqueLabel,
    product.material,
    product.occasionLabels.length > 0
      ? (locale === 'en' ? `For ${product.occasionLabels.join(', ').toLowerCase()}` : `Cocok untuk ${product.occasionLabels.join(', ').toLowerCase()}`)
      : undefined,
  ].filter(Boolean).join(' · ');

  const availabilityText = product.inStock
    ? (locale === 'en' ? 'In stock' : 'Stok tersedia')
    : product.preorder
      ? 'Pre-order'
      : (locale === 'en' ? 'Sold out' : 'Stok habis');

  const description = locale === 'en'
    ? `${product.name}, ${product.priceFormatted}. ${details}. ${availabilityText} at ${SITE_NAME}.`
    : `${product.name}, ${product.priceFormatted}. ${details}. ${availabilityText} di ${SITE_NAME}.`;

  const schemaAvailability = product.inStock
    ? 'https://schema.org/InStock'
    : product.preorder
      ? 'https://schema.org/PreOrder'
      : 'https://schema.org/OutOfStock';

  const productAvailability: PageSeo['productAvailability'] = product.inStock
    ? 'instock'
    : product.preorder
      ? 'preorder'
      : 'oos';

  const imageUrl = absoluteUrl(product.imagePath, siteUrl);

  return {
    title: `${product.name} - ${SITE_NAME}`,
    description,
    canonicalPath: path,
    ogType: 'product',
    imagePath: product.imagePath,
    imageAlt: `${product.name} - ${SITE_NAME}`,
    imageWidth: 720,
    imageHeight: 720,
    imageType: product.imagePath.endsWith('.webp') ? 'image/webp' : 'image/jpeg',
    locale,
    productPrice: product.price,
    productCurrency: 'IDR',
    productAvailability,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        sku: product.id,
        name: product.name,
        description,
        image: [imageUrl],
        category: product.categoryLabel,
        ...(product.material ? {material: product.material} : {}),
        ...(product.colours.length > 0 ? {color: product.colours.join(', ')} : {}),
        brand: {
          '@type': 'Brand',
          name: SITE_NAME,
        },
        offers: {
          '@type': 'Offer',
          url: absoluteUrl(path, siteUrl),
          priceCurrency: 'IDR',
          price: product.price,
          availability: schemaAvailability,
          itemCondition: 'https://schema.org/NewCondition',
          seller: {
            '@type': 'Organization',
            name: SITE_NAME,
          },
        },
      },
      breadcrumbJsonLd(
        [
          {name: homeLabel, path: '/'},
          {name: product.categoryLabel, path: `/katalog?kategori=${encodeURIComponent(product.category)}`},
          {name: product.name, path},
        ],
        siteUrl,
      ),
    ],
  };
}

export function buildStaticPageSeo(
  opts: {
    title: string;
    description: string;
    path: string;
    pageType?: 'WebPage' | 'AboutPage';
    locale?: SeoLocale;
    homeLabel?: string;
  },
  siteUrl = DEFAULT_SITE_URL,
): PageSeo {
  const locale = opts.locale ?? 'id';
  const homeLabel = opts.homeLabel ?? (locale === 'en' ? 'Home' : 'Beranda');
  const fullTitle = `${opts.title} - ${SITE_NAME}`;
  return {
    title: fullTitle,
    description: opts.description,
    canonicalPath: opts.path,
    ogType: 'website',
    imagePath: DEFAULT_OG_IMAGE_PATH,
    imageAlt: fullTitle,
    imageWidth: DEFAULT_OG_IMAGE_WIDTH,
    imageHeight: DEFAULT_OG_IMAGE_HEIGHT,
    imageType: 'image/jpeg',
    locale,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': opts.pageType ?? 'WebPage',
        name: opts.title,
        description: opts.description,
        url: absoluteUrl(opts.path, siteUrl),
        isPartOf: {'@id': `${normalizeSiteUrl(siteUrl)}/#website`},
      },
      breadcrumbJsonLd(
        [
          {name: homeLabel, path: '/'},
          {name: opts.title, path: opts.path},
        ],
        siteUrl,
      ),
    ],
  };
}

export function buildNoIndexSeo(
  title: string,
  path: string,
  locale: SeoLocale = 'id',
): PageSeo {
  return {
    title: `${title} - ${SITE_NAME}`,
    description: locale === 'en' ? DEFAULT_DESCRIPTION_EN : DEFAULT_DESCRIPTION_ID,
    canonicalPath: path,
    ogType: 'website',
    imagePath: DEFAULT_OG_IMAGE_PATH,
    imageAlt: locale === 'en' ? DEFAULT_OG_IMAGE_ALT_EN : DEFAULT_OG_IMAGE_ALT_ID,
    imageWidth: DEFAULT_OG_IMAGE_WIDTH,
    imageHeight: DEFAULT_OG_IMAGE_HEIGHT,
    imageType: 'image/jpeg',
    locale,
    noindex: true,
    jsonLd: [],
  };
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function renderSeoHeadTags(seo: PageSeo, siteUrl = DEFAULT_SITE_URL): string {
  const canonical = absoluteUrl(seo.canonicalPath, siteUrl);
  const image = absoluteUrl(seo.imagePath, siteUrl);
  const ogLocale = ogLocaleFor(seo.locale);
  const robots = seo.noindex ? 'noindex, nofollow' : 'index, follow';

  const lines: string[] = [
    `<title>${escapeText(seo.title)}</title>`,
    `<meta name="description" content="${escapeAttr(seo.description)}" />`,
    `<meta name="robots" content="${robots}" />`,
    `<link rel="canonical" href="${escapeAttr(canonical)}" />`,
    `<meta property="og:type" content="${seo.ogType}" />`,
    `<meta property="og:site_name" content="${escapeAttr(SITE_NAME)}" />`,
    `<meta property="og:locale" content="${ogLocale.current}" />`,
    `<meta property="og:locale:alternate" content="${ogLocale.alternate}" />`,
    `<meta property="og:title" content="${escapeAttr(seo.title)}" />`,
    `<meta property="og:description" content="${escapeAttr(seo.description)}" />`,
    `<meta property="og:url" content="${escapeAttr(canonical)}" />`,
    `<meta property="og:image" content="${escapeAttr(image)}" />`,
    `<meta property="og:image:alt" content="${escapeAttr(seo.imageAlt)}" />`,
  ];

  if (seo.imageType) lines.push(`<meta property="og:image:type" content="${escapeAttr(seo.imageType)}" />`);
  if (seo.imageWidth) lines.push(`<meta property="og:image:width" content="${seo.imageWidth}" />`);
  if (seo.imageHeight) lines.push(`<meta property="og:image:height" content="${seo.imageHeight}" />`);

  if (seo.ogType === 'product' && seo.productPrice != null) {
    lines.push(`<meta property="product:price:amount" content="${seo.productPrice}" />`);
    lines.push(`<meta property="product:price:currency" content="${seo.productCurrency ?? 'IDR'}" />`);
    if (seo.productAvailability) {
      lines.push(`<meta property="product:availability" content="${seo.productAvailability}" />`);
    }
  }

  lines.push(
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeAttr(seo.title)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(seo.description)}" />`,
    `<meta name="twitter:image" content="${escapeAttr(image)}" />`,
    `<meta name="twitter:image:alt" content="${escapeAttr(seo.imageAlt)}" />`,
  );

  for (const schema of seo.jsonLd) {
    const safeJson = JSON.stringify(schema).replace(/</g, '\\u003c');
    lines.push(`<script type="application/ld+json" data-seo-ld="true">${safeJson}</script>`);
  }

  return lines.join('\n    ');
}
