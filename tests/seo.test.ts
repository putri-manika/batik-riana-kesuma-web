import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {
  buildCatalogSeo,
  buildHomeSeo,
  buildNoIndexSeo,
  buildProductSeo,
  buildStaticPageSeo,
  renderSeoHeadTags,
} from '../shared/seo';

describe('SEO builders', () => {
  it('builds Home SEO with ClothingStore and WebSite JSON-LD', () => {
    const seo = buildHomeSeo('id');
    assert.equal(seo.canonicalPath, '/');
    assert.ok(!seo.title.includes('—'));
    assert.equal(seo.ogType, 'website');
    assert.equal(seo.imagePath, '/og-image.jpg');
    assert.equal(seo.jsonLd.length, 2);
    assert.equal(seo.jsonLd[0]['@type'], 'ClothingStore');
    assert.equal(seo.jsonLd[1]['@type'], 'WebSite');
  });

  it('builds Product SEO with Product and BreadcrumbList JSON-LD and IDR pricing', () => {
    const seo = buildProductSeo({
      id: 'BRK-021',
      name: 'Dress Batik Sutra Tulis',
      category: 'dress',
      categoryLabel: 'Dress',
      techniqueLabel: 'Batik tulis',
      colours: ['Biru'],
      occasionLabels: ['Formal'],
      price: 1275000,
      priceFormatted: 'Rp 1.275.000',
      material: 'Sutra ATBM',
      inStock: true,
      preorder: false,
      imagePath: '/images/products/BRK-021.webp',
    });

    assert.equal(seo.ogType, 'product');
    assert.equal(seo.canonicalPath, '/produk/BRK-021');
    assert.equal(seo.productPrice, 1275000);
    assert.equal(seo.productCurrency, 'IDR');
    assert.equal(seo.productAvailability, 'instock');
    assert.equal(seo.jsonLd[0]['@type'], 'Product');
    assert.equal(seo.jsonLd[1]['@type'], 'BreadcrumbList');

    const html = renderSeoHeadTags(seo);
    assert.match(html, /property="og:type" content="product"/);
    assert.match(html, /property="product:price:amount" content="1275000"/);
    assert.match(html, /property="product:price:currency" content="IDR"/);
    assert.match(html, /rel="canonical" href="https:\/\/batik-riana-kesuma\.netlify\.app\/produk\/BRK-021"/);
    assert.match(html, /"@type":"Product"/);
  });

  it('marks filtered catalog views and checkout/cart routes as noindex', () => {
    const filtered = buildCatalogSeo({title: 'Dress', categorySlug: 'dress', hasSearchOrFilters: true});
    assert.equal(filtered.noindex, true);
    assert.equal(filtered.canonicalPath, '/katalog?kategori=dress');

    const cart = buildNoIndexSeo('Keranjang', '/keranjang');
    assert.equal(cart.noindex, true);
    assert.match(renderSeoHeadTags(cart), /name="robots" content="noindex, nofollow"/);
  });

  it('builds static trust page SEO with BreadcrumbList and no em dash', () => {
    const seo = buildStaticPageSeo({
      title: 'Tentang Batik Riana Kesuma',
      description: 'Cerita pengrajin Solo.',
      path: '/tentang',
      pageType: 'AboutPage',
    });
    assert.equal(seo.canonicalPath, '/tentang');
    assert.ok(!seo.title.includes('—'));
    assert.equal(seo.jsonLd[0]['@type'], 'AboutPage');
    assert.equal(seo.jsonLd[1]['@type'], 'BreadcrumbList');
  });

  it('escapes HTML special characters and script tags safely', () => {
    const seo = buildProductSeo({
      id: 'BRK-TEST',
      name: 'Batik "Parang" & <script>alert(1)</script>',
      category: 'kain',
      categoryLabel: 'Kain batik',
      colours: [],
      occasionLabels: [],
      price: 500000,
      priceFormatted: 'Rp 500.000',
      inStock: false,
      preorder: true,
      imagePath: '/images/products/BRK-001.webp',
    });
    const html = renderSeoHeadTags(seo);
    assert.doesNotMatch(html, /<script>alert/);
    assert.match(html, /&quot;Parang&quot;/);
    assert.match(html, /\\u003cscript>/);
  });
});
