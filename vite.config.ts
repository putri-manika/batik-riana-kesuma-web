import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import Beasties from 'beasties';
import sharp from 'sharp';
import {build, defineConfig, type Plugin} from 'vite';
import {formatRupiah} from './shared/format.ts';
import {
  absoluteUrl,
  buildCatalogSeo,
  buildHomeSeo,
  buildNoIndexSeo,
  buildProductSeo,
  buildStaticPageSeo,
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

const alias = {
  '@shared': path.resolve(import.meta.dirname, './shared'),
  '@': path.resolve(import.meta.dirname, './src'),
};

async function buildRenderer(): Promise<(path: string) => Promise<string>> {
  const outDir = path.resolve(import.meta.dirname, 'node_modules/.prerender');
  await build({
    configFile: false,
    logLevel: 'warn',
    plugins: [react()],
    resolve: {alias},
    build: {ssr: 'src/entry-server.tsx', outDir, emptyOutDir: true, copyPublicDir: false},
  });
  const entry = await import(pathToFileURL(path.join(outDir, 'entry-server.js')).href) as {render: (path: string) => Promise<string>};
  return entry.render;
}

async function shrinkImages(outDir: string) {
  const shrink = (dir: string, sizes: Record<string, number>) => {
    const folder = path.join(outDir, 'images', dir);
    return fs.readdirSync(folder).filter(f => f.endsWith('.webp')).map(async f => {
      const original = fs.readFileSync(path.join(folder, f));
      for (const [suffix, width] of Object.entries(sizes)) {
        const small = await sharp(original).resize({width, withoutEnlargement: true}).webp({quality: 75, effort: 6}).toBuffer();
        fs.writeFileSync(path.join(folder, f.replace('.webp', `${suffix}.webp`)), small);
      }
    });
  };
  await Promise.all([
    ...shrink('products', {'': 720, '-400': 400}),
    ...shrink('campaign', {'': 720}),
    ...shrink('categories', {'': 160}),
  ]);
}

function loadAssetsAfterContent(html: string): string {
  const scripts: string[] = [];
  const stylesheets: string[] = [];
  const stripped = html.replace(/<link rel="stylesheet"(?: crossorigin)? href="([^"]+)" media="print"[^>]*>/g, (_, url: string) => {
    stylesheets.push(url);
    return '';
  }).replace(/\s*<(?:script type="module"|link rel="modulepreload") crossorigin (?:src|href)="([^"]+)">(?:<\/script>)?/g, (_, url: string) => {
    scripts.push(url);
    return '';
  });
  return stripped.replace('</body>', () => `<script>
      (() => {
        const add = (rel, href) => document.head.append(Object.assign(document.createElement('link'), {rel, crossOrigin: '', href}));
        const early = ['pointerdown', 'keydown', 'touchstart'];
        let started = false;
        const start = () => {
          if (started) return;
          started = true;
          early.forEach(type => removeEventListener(type, start));
          ${JSON.stringify(stylesheets)}.forEach(href => add('stylesheet', href));
          const [entry, ...chunks] = ${JSON.stringify(scripts)};
          chunks.forEach(href => add('modulepreload', href));
          import(entry);
        };
        if ('client' in document.documentElement.dataset) return start();
        early.forEach(type => addEventListener(type, start, {passive: true}));
        addEventListener('load', () => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(start))));
      })();
    </script>
  </body>`);
}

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
    async closeBundle() {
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

      await shrinkImages(outDir);
      const render = await buildRenderer();
      const beasties = new Beasties({path: outDir, preload: 'media', pruneSource: false, logLevel: 'warn'});

      const writeRouteHtml = async (relFile: string, seo: PageSeo, pagePath?: string) => {
        const target = path.join(outDir, relFile);
        let html = replaceSeoBlock(template, seo, siteUrl);
        if (pagePath) {
          const body = await render(pagePath);
          html = loadAssetsAfterContent(await beasties.process(html
            .replace('<html ', () => `<html data-page="${pagePath}" `)
            .replace('<div id="root"></div>', () => `<div id="root">${body}</div>`)));
        }
        fs.mkdirSync(path.dirname(target), {recursive: true});
        fs.writeFileSync(target, html, 'utf8');
      };

      // 1. Enrich index.html with Home JSON-LD and canonical for the configured site URL
      await writeRouteHtml('index.html', buildHomeSeo('id', siteUrl), '/');

      // 2. Static route snapshots under /_seo/ + Netlify _redirects so uppercase product IDs
      //    serve HTTP 200 directly without Netlify's case-normalization 301 redirect.
      const staticPages = [
        {
          path: '/tentang',
          file: '_seo/tentang.html',
          title: 'Tentang Batik Riana Kesuma',
          description: 'Batik Riana Kesuma, brand fashion batik asal Solo yang dirintis Ibu Riana Kusuma, dengan showroom di Bintaro dan Solo serta counter di Jakarta dan Surabaya.',
          pageType: 'AboutPage' as const,
          priority: '0.7',
        },
        {
          path: '/panduan',
          file: '_seo/panduan.html',
          title: 'Panduan ukuran & perawatan',
          description: 'Tabel ukuran resmi kemeja dan busana Batik Riana Kesuma untuk wanita dan pria, serta cara mencuci dan menjemur batik.',
          pageType: 'WebPage' as const,
          priority: '0.7',
        },
        {
          path: '/pengiriman-retur',
          file: '_seo/pengiriman-retur.html',
          title: 'Pengiriman & pengembalian',
          description: 'Ongkos kirim, ambil di showroom, syarat pengembalian, dan ketentuan pre-order Batik Riana Kesuma.',
          pageType: 'WebPage' as const,
          priority: '0.6',
        },
        {
          path: '/privasi',
          file: '_seo/privasi.html',
          title: 'Privasi & ketentuan',
          description: 'Data yang disimpan prototipe toko Batik Riana Kesuma dan cara memakainya.',
          pageType: 'WebPage' as const,
          priority: '0.4',
        },
      ];

      const redirectLines: string[] = [
        '/katalog /_seo/katalog.html 200',
        '/keranjang /_seo/keranjang.html 200',
        '/checkout /_seo/checkout.html 200',
        '/pesanan /_seo/pesanan.html 200',
        '/favorit /_seo/favorit.html 200',
        '/pos /_seo/pos.html 200',
        '/pos/masuk /_seo/pos-masuk.html 200',
        ...staticPages.map(p => `${p.path} /${p.file} 200`),
      ];

      await writeRouteHtml(
        '_seo/katalog.html',
        buildCatalogSeo({title: 'Semua koleksi', totalCount: rawCatalog.length, locale: 'id'}, siteUrl),
        '/katalog',
      );
      await writeRouteHtml('_seo/keranjang.html', buildNoIndexSeo('Keranjang', '/keranjang', 'id'), '/keranjang');
      await writeRouteHtml('_seo/checkout.html', buildNoIndexSeo('Checkout', '/checkout', 'id'), '/checkout');
      await writeRouteHtml('_seo/pesanan.html', buildNoIndexSeo('Cek pesanan', '/pesanan', 'id'), '/pesanan');
      await writeRouteHtml('_seo/favorit.html', buildNoIndexSeo('Favorit', '/favorit', 'id'), '/favorit');
      await writeRouteHtml('_seo/pos.html', buildNoIndexSeo('Kasir', '/pos', 'id'));
      await writeRouteHtml('_seo/pos-masuk.html', buildNoIndexSeo('Masuk kasir', '/pos/masuk', 'id'));
      for (const page of staticPages) {
        await writeRouteHtml(
          page.file,
          buildStaticPageSeo({
            title: page.title,
            description: page.description,
            path: page.path,
            pageType: page.pageType,
            locale: 'id',
          }, siteUrl),
          page.path,
        );
      }

      const today = new Date().toISOString().slice(0, 10);
      const sitemapEntries: string[] = [
        `  <url>\n    <loc>${escapeXml(absoluteUrl('/', siteUrl))}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
        `  <url>\n    <loc>${escapeXml(absoluteUrl('/katalog', siteUrl))}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>0.9</priority>\n  </url>`,
        `  <url>\n    <loc>${escapeXml(absoluteUrl('/katalog?kategori=ifw-2026', siteUrl))}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
        ...staticPages.map(p => `  <url>\n    <loc>${escapeXml(absoluteUrl(p.path, siteUrl))}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${p.priority}</priority>\n  </url>`),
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
        await writeRouteHtml(`_seo/produk/${slug}.html`, seo, `/produk/${item.product_id}`);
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

      await writeRouteHtml('404.html', buildNoIndexSeo('Halaman tidak ditemukan', '/404', 'id'));
      redirectLines.push('/produk/* /404.html 404');

      // TODO-UPDATE-COMMENT: _redirects now also answers unknown /produk/* ids with a real 404 that renders the SPA not-found page
      // ---
      // 3. Netlify _redirects for static SEO snapshots (API and SPA fallback stay in netlify.toml)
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
    alias,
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
            {name: 'vendor-react', test: /node_modules\/(?:react|react-dom|react-router|scheduler)\//},
          ],
        },
      },
    },
  },
});
