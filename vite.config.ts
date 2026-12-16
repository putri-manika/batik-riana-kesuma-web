import fs from 'node:fs';
import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {defineConfig, type Plugin} from 'vite';
import {formatRupiah} from './shared/format.ts';
import {
  absoluteUrl,
  buildCatalogSeo,
  buildHomeSeo,
  buildNoIndexSeo,
  buildProductSeo,
  DEFAULT_SITE_URL,
  normalizeSiteUrl,
  renderSeoHeadTags,
  type PageSeo,
} from './shared/seo.ts';

type RawCatalogItem = {
  product_id: string;
  product_name: string;
  category: string;
  occasion: string;
  price_idr: number;
  colors_standardized: string[];
  material: string | null;
  stock: number;
  is_preorder_available: boolean;
  image_url: string;
};

const categorySlugByName: Record<string, {slug: string; label: string}> = {
  'Kemeja Wanita': {slug: 'kemeja-wanita', label: 'Kemeja wanita'},
  'Kemeja Pria': {slug: 'kemeja-pria', label: 'Kemeja pria'},
  Kain: {slug: 'kain', label: 'Kain batik'},
  Dress: {slug: 'dress', label: 'Dress'},
  'Outer / Blazer': {slug: 'outer', label: 'Outer & blazer'},
  Blouse: {slug: 'blouse', label: 'Blouse'},
  Kebaya: {slug: 'kebaya', label: 'Kebaya'},
  'Shawl / Selendang': {slug: 'shawl', label: 'Shawl & selendang'},
};

const occasionLabelByName: Record<string, string> = {
  Formal: 'Formal',
  'Semi-Formal': 'Semi-formal',
  Kasual: 'Kasual',
};

const SEO_HEAD_RE = /<!-- SEO_HEAD_START -->[\s\S]*?<!-- SEO_HEAD_END -->/;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function replaceSeoBlock(template: string, seo: PageSeo, siteUrl: string): string {
  const tags = renderSeoHeadTags(seo, siteUrl);
  return template.replace(
    SEO_HEAD_RE,
    `<!-- SEO_HEAD_START -->\n    ${tags}\n    <!-- SEO_HEAD_END -->`,
  );
}

function seoStaticArtifactsPlugin(): Plugin {
  let outDir = 'dist';
  let rootDir = import.meta.dirname;

  return {
    name: 'brk-seo-static-artifacts',
    apply: 'build',
    configResolved(config) {
      rootDir = config.root;
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const indexPath = path.join(outDir, 'index.html');
      if (!fs.existsSync(indexPath)) return;

      const siteUrl = normalizeSiteUrl(process.env.VITE_SITE_URL || process.env.URL || DEFAULT_SITE_URL);
      const template = fs.readFileSync(indexPath, 'utf8');
      if (!SEO_HEAD_RE.test(template)) {
        throw new Error('index.html is missing SEO_HEAD_START / SEO_HEAD_END markers');
      }

      const rawCatalog = JSON.parse(
        fs.readFileSync(path.join(rootDir, 'shared/data/catalog.json'), 'utf8'),
      ) as RawCatalogItem[];

      const writeRouteHtml = (relFile: string, seo: PageSeo) => {
        const target = path.join(outDir, relFile);
        fs.mkdirSync(path.dirname(target), {recursive: true});
        fs.writeFileSync(target, replaceSeoBlock(template, seo, siteUrl), 'utf8');
      };

      // 1. Enrich index.html with Home JSON-LD and canonical for the configured site URL
      writeRouteHtml('index.html', buildHomeSeo('id', siteUrl));

      // 2. Static route snapshots under /_seo/ + Netlify _redirects so uppercase product IDs
      //    serve HTTP 200 directly without Netlify's case-normalization 301 redirect.
      const redirectLines: string[] = [
        '/api/* /.netlify/functions/api/:splat 200',
        '/katalog /_seo/katalog.html 200',
        '/keranjang /_seo/keranjang.html 200',
        '/checkout /_seo/checkout.html 200',
      ];

      writeRouteHtml(
        '_seo/katalog.html',
        buildCatalogSeo({title: 'Semua koleksi', totalCount: rawCatalog.length, locale: 'id'}, siteUrl),
      );
      writeRouteHtml('_seo/keranjang.html', buildNoIndexSeo('Keranjang', '/keranjang', 'id'));
      writeRouteHtml('_seo/checkout.html', buildNoIndexSeo('Checkout', '/checkout', 'id'));

      const today = new Date().toISOString().slice(0, 10);
      const sitemapEntries: string[] = [
        `  <url>\n    <loc>${escapeXml(absoluteUrl('/', siteUrl))}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
        `  <url>\n    <loc>${escapeXml(absoluteUrl('/katalog', siteUrl))}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>0.9</priority>\n  </url>`,
        `  <url>\n    <loc>${escapeXml(absoluteUrl('/katalog?kategori=ifw-2026', siteUrl))}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
      ];

      for (const {slug} of Object.values(categorySlugByName)) {
        sitemapEntries.push(
          `  <url>\n    <loc>${escapeXml(absoluteUrl(`/katalog?kategori=${slug}`, siteUrl))}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
        );
      }

      for (const item of rawCatalog) {
        const name = item.product_name.split('|')[0].trim();
        const cat = categorySlugByName[item.category] ?? {slug: 'kain', label: item.category};
        const isTulis = /batik tulis/i.test(`${item.product_name} ${item.material ?? ''}`);
        const imagePath = item.image_url || `/images/products/${item.product_id}.webp`;

        const seo = buildProductSeo(
          {
            id: item.product_id,
            name,
            category: cat.slug,
            categoryLabel: cat.label,
            techniqueLabel: isTulis ? 'Batik tulis' : undefined,
            colours: item.colors_standardized,
            occasionLabels: occasionLabelByName[item.occasion] ? [occasionLabelByName[item.occasion]] : [],
            price: item.price_idr,
            priceFormatted: formatRupiah(item.price_idr),
            material: item.material ?? undefined,
            inStock: item.stock > 0,
            preorder: item.is_preorder_available,
            imagePath,
          },
          {locale: 'id'},
          siteUrl,
        );

        const slug = item.product_id.toLowerCase();
        writeRouteHtml(`_seo/produk/${slug}.html`, seo);
        redirectLines.push(`/produk/${item.product_id} /_seo/produk/${slug}.html 200`);
        if (slug !== item.product_id) {
          redirectLines.push(`/produk/${slug} /_seo/produk/${slug}.html 200`);
        }

        sitemapEntries.push(
          [
            '  <url>',
            `    <loc>${escapeXml(absoluteUrl(`/produk/${item.product_id}`, siteUrl))}</loc>`,
            `    <lastmod>${today}</lastmod>`,
            '    <changefreq>weekly</changefreq>',
            '    <priority>0.8</priority>',
            '    <image:image>',
            `      <image:loc>${escapeXml(absoluteUrl(imagePath, siteUrl))}</image:loc>`,
            `      <image:title>${escapeXml(name)}</image:title>`,
            '    </image:image>',
            '  </url>',
          ].join('\n'),
        );
      }

      // 3. Netlify _redirects for static SEO snapshots + SPA fallback
      redirectLines.push('/* /index.html 200');
      fs.writeFileSync(path.join(outDir, '_redirects'), `${redirectLines.join('\n')}\n`, 'utf8');

      // 4. Sitemap XML
      const sitemapXml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
        ...sitemapEntries,
        '</urlset>',
        '',
      ].join('\n');
      fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemapXml, 'utf8');

      // 4. Sync robots.txt Sitemap URL if siteUrl was overridden at build time
      const robotsPath = path.join(outDir, 'robots.txt');
      if (fs.existsSync(robotsPath)) {
        const robots = fs.readFileSync(robotsPath, 'utf8').replace(
          /^Sitemap:.*$/m,
          `Sitemap: ${absoluteUrl('/sitemap.xml', siteUrl)}`,
        );
        fs.writeFileSync(robotsPath, robots, 'utf8');
      }
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), seoStaticArtifactsPlugin()],
  resolve: {
    alias: {
      '@shared': path.resolve(import.meta.dirname, './shared'),
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    // In development the API runs on port 3000 (npm run dev in server/).
    proxy: {'/api': 'http://localhost:3000'},
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {name: 'vendor-icons', test: /node_modules\/lucide-react/},
            {name: 'vendor-ui', test: /node_modules\/@base-ui/},
            {name: 'vendor-react', test: /node_modules\/(?:react|react-dom|react-router|scheduler)\//},
          ],
        },
      },
    },
  },
});
