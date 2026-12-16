import {useEffect} from 'react';
import {
  absoluteUrl,
  DEFAULT_SITE_URL,
  ogLocaleFor,
  SITE_NAME,
  type PageSeo,
} from '@shared/seo';

const SITE_URL = (import.meta.env.VITE_SITE_URL as string | undefined) || DEFAULT_SITE_URL;

function upsertMeta(attr: 'name' | 'property', key: string, content: string | undefined) {
  const selector = `meta[${attr}="${key}"]`;
  const existing = document.head.querySelector<HTMLMetaElement>(selector);
  if (content == null || content === '') {
    existing?.remove();
    return;
  }
  if (existing) {
    existing.content = content;
    return;
  }
  const el = document.createElement('meta');
  el.setAttribute(attr, key);
  el.content = content;
  document.head.appendChild(el);
}

function upsertLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    document.head.appendChild(el);
  }
  el.href = href;
}

export function usePageSeo(seo: PageSeo) {
  const serialized = JSON.stringify(seo);

  useEffect(() => {
    const parsed = JSON.parse(serialized) as PageSeo;
    const canonical = absoluteUrl(parsed.canonicalPath, SITE_URL);
    const image = absoluteUrl(parsed.imagePath, SITE_URL);
    const ogLocale = ogLocaleFor(parsed.locale);

    document.title = parsed.title;
    upsertMeta('name', 'description', parsed.description);
    upsertMeta('name', 'robots', parsed.noindex ? 'noindex, nofollow' : 'index, follow');
    upsertLink('canonical', canonical);

    upsertMeta('property', 'og:type', parsed.ogType);
    upsertMeta('property', 'og:site_name', SITE_NAME);
    upsertMeta('property', 'og:locale', ogLocale.current);
    upsertMeta('property', 'og:locale:alternate', ogLocale.alternate);
    upsertMeta('property', 'og:title', parsed.title);
    upsertMeta('property', 'og:description', parsed.description);
    upsertMeta('property', 'og:url', canonical);
    upsertMeta('property', 'og:image', image);
    upsertMeta('property', 'og:image:alt', parsed.imageAlt);
    upsertMeta('property', 'og:image:type', parsed.imageType);
    upsertMeta('property', 'og:image:width', parsed.imageWidth ? String(parsed.imageWidth) : undefined);
    upsertMeta('property', 'og:image:height', parsed.imageHeight ? String(parsed.imageHeight) : undefined);

    if (parsed.ogType === 'product' && parsed.productPrice != null) {
      upsertMeta('property', 'product:price:amount', String(parsed.productPrice));
      upsertMeta('property', 'product:price:currency', parsed.productCurrency ?? 'IDR');
      upsertMeta('property', 'product:availability', parsed.productAvailability);
    } else {
      upsertMeta('property', 'product:price:amount', undefined);
      upsertMeta('property', 'product:price:currency', undefined);
      upsertMeta('property', 'product:availability', undefined);
    }

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', parsed.title);
    upsertMeta('name', 'twitter:description', parsed.description);
    upsertMeta('name', 'twitter:image', image);
    upsertMeta('name', 'twitter:image:alt', parsed.imageAlt);

    document.head.querySelectorAll('script[data-seo-ld]').forEach(node => node.remove());
    for (const schema of parsed.jsonLd) {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.dataset.seoLd = 'true';
      script.textContent = JSON.stringify(schema);
      document.head.appendChild(script);
    }
  }, [serialized]);
}

export {SITE_URL};
