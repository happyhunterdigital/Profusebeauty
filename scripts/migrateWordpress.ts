// scripts/migrateWordpress.ts
//
// Crawls the public WordPress/WooCommerce storefront and extracts structured
// data for migration into the Content Studio: products (with SEO), pages and
// testimonials. Writes JSON into migration/ for review before importing.
//
// USAGE: npx tsx scripts/migrateWordpress.ts

import { mkdir, writeFile } from 'fs/promises';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(__dirname, '../migration');
const SITE = 'https://profusebeauty.co.za';

type AnyRecord = Record<string, any>;

function decodeEntities(value: string): string {
  const named: Record<string, string> = {
    '&amp;': '&',
    '&quot;': '"',
    '&#039;': "'",
    '&#39;': "'",
    '&apos;': "'",
    '&lt;': '<',
    '&gt;': '>',
    '&nbsp;': ' ',
    '&hellip;': '…',
    '&mdash;': '—',
    '&ndash;': '–',
    '&rsquo;': '’',
    '&lsquo;': '‘',
    '&ldquo;': '“',
    '&rdquo;': '”',
  };
  return value
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replace(/&[a-z#0-9]+;/gi, (entity) => named[entity.toLowerCase()] ?? entity);
}

function stripTags(html: string): string {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, '\n')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n\n')
    .trim();
}

function meta(html: string, key: string): string | undefined {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const patterns = [
    new RegExp(`<meta[^>]+(?:name|property)=["']${escaped}["'][^>]*content=["']([^"']*)["']`, 'i'),
    new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:name|property)=["']${escaped}["']`, 'i'),
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) return decodeEntities(match[1]);
  }
  return undefined;
}

function link(html: string, rel: string): string | undefined {
  const pattern = new RegExp(`<link[^>]+rel=["']${rel}["'][^>]*href=["']([^"']+)["']`, 'i');
  return html.match(pattern)?.[1];
}

function titleTag(html: string): string | undefined {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match ? decodeEntities(match[1]).trim() : undefined;
}

function jsonLdNodes(html: string): AnyRecord[] {
  const nodes: AnyRecord[] = [];
  const blocks = html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  const walk = (value: any) => {
    if (!value) return;
    if (Array.isArray(value)) {
      value.forEach(walk);
      return;
    }
    if (typeof value !== 'object') return;
    nodes.push(value);
    if (value['@graph']) walk(value['@graph']);
    Object.entries(value).forEach(([key, child]) => {
      if (key !== '@graph' && typeof child === 'object') walk(child);
    });
  };
  for (const block of blocks) {
    const raw = block[1].trim();
    if (!raw) continue;
    try {
      walk(JSON.parse(raw));
    } catch {
      /* malformed schema blocks are common; ignore */
    }
  }
  return nodes;
}

function hasType(node: AnyRecord, type: string): boolean {
  const value = node['@type'];
  return Array.isArray(value) ? value.includes(type) : value === type;
}

function asArray<T>(value: T | T[] | undefined | null): T[] {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, { headers: { 'User-Agent': 'ProfuseBeauty-Migration/1.0' } });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`);
  return response.text();
}

async function pool<T, R>(items: T[], limit: number, worker: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;
  async function run() {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await worker(items[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}

function sitemapUrls(xml: string): string[] {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
}

function imagesFromHtml(html: string): string[] {
  const urls = new Set<string>();
  for (const match of html.matchAll(/data-large_image=["']([^"']+)["']/gi)) urls.add(match[1]);
  for (const match of html.matchAll(/<img[^>]+(?:src|data-src)=["']([^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/gi)) {
    if (/wp-content\/uploads/.test(match[1])) urls.add(match[1]);
  }
  return [...urls];
}

function categoriesFromHtml(html: string): string[] {
  const cats = new Set<string>();
  for (const match of html.matchAll(/\/product-category\/([^"'?#]+)\//gi)) {
    const value = decodeURIComponent(match[1]).replace(/\/$/, '');
    if (value && !value.includes('/')) cats.add(value.replace(/-/g, ' '));
    else if (value) cats.add(value.split('/').pop()!.replace(/-/g, ' '));
  }
  return [...cats];
}

async function scrapeProduct(url: string) {
  const html = await fetchText(url);
  const slug = url.replace(/\/$/, '').split('/').pop()!;
  const nodes = jsonLdNodes(html);
  const product = nodes.find((node) => hasType(node, 'Product')) || {};
  const breadcrumb = nodes.find((node) => hasType(node, 'BreadcrumbList'));
  const offers = asArray(product.offers)[0] || {};
  const imageValues = asArray(product.image).flatMap((value) =>
    typeof value === 'string' ? [value] : value?.url ? [value.url] : [],
  );
  const price = offers.price ?? offers.lowPrice ?? meta(html, 'product:price:amount');
  const regular = meta(html, 'product:original_price:amount');
  const shortDescMatch = html.match(/<div[^>]+class="[^"]*woocommerce-product-details__short-description[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
  const breadcrumbNames = asArray(breadcrumb?.itemListElement)
    .map((entry: AnyRecord) => entry?.item?.name || entry?.name)
    .filter(Boolean);

  return {
    url,
    slug,
    name: product.name || meta(html, 'og:title') || titleTag(html)?.split('|')[0].trim(),
    sku: product.sku || undefined,
    descriptionHtml: product.description || shortDescMatch?.[1] || '',
    descriptionText: stripTags(product.description || shortDescMatch?.[1] || ''),
    shortDescription: shortDescMatch ? stripTags(shortDescMatch[1]) : undefined,
    price: price != null ? Number(String(price).replace(/[^\d.]/g, '')) : undefined,
    regularPrice: regular != null ? Number(String(regular).replace(/[^\d.]/g, '')) : undefined,
    currency: offers.priceCurrency || 'ZAR',
    availability: offers.availability || undefined,
    images: [...new Set([...imageValues, ...asArray(meta(html, 'og:image')), ...imagesFromHtml(html)])],
    categories: [...new Set([...asArray(product.category), ...categoriesFromHtml(html), ...breadcrumbNames.slice(1, -1)])],
    aggregateRating: product.aggregateRating?.ratingValue ? Number(product.aggregateRating.ratingValue) : undefined,
    reviewCount: product.aggregateRating?.reviewCount ? Number(product.aggregateRating.reviewCount) : undefined,
    seo: {
      title: titleTag(html),
      description: meta(html, 'description'),
      canonical: link(html, 'canonical') || url,
      ogTitle: meta(html, 'og:title'),
      ogDescription: meta(html, 'og:description'),
      ogImage: meta(html, 'og:image'),
    },
  };
}

async function scrapePage(url: string) {
  const html = await fetchText(url);
  const slug = url.replace(/\/$/, '').split('/').pop()! || 'home';
  const mainMatch =
    html.match(/<main[^>]*>([\s\S]*?)<\/main>/i) ||
    html.match(/<div[^>]+class="[^"]*entry-content[^"]*"[^>]*>([\s\S]*?)<\/article>/i);
  const body = mainMatch ? mainMatch[1] : html;
  const text = stripTags(body)
    .split('\n')
    .filter((line) => line.trim().length > 1)
    .join('\n');
  return {
    url,
    slug,
    title: titleTag(html)?.split('|')[0].trim(),
    text: text.slice(0, 20000),
    seo: {
      title: titleTag(html),
      description: meta(html, 'description'),
      canonical: link(html, 'canonical') || url,
      ogImage: meta(html, 'og:image'),
    },
  };
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });

  const productSitemap = await fetchText(`${SITE}/wp-sitemap-posts-product-1.xml`);
  const pageSitemap = await fetchText(`${SITE}/wp-sitemap-posts-page-1.xml`);
  const testimonialSitemap = await fetchText(`${SITE}/wp-sitemap-posts-testimonials-1.xml`);

  const productUrls = sitemapUrls(productSitemap);
  const pageUrls = sitemapUrls(pageSitemap).filter((url) => !url.match(/\/(shop|face|lip|eyes|combo|blog|gallery)\/$/));
  const testimonialUrls = sitemapUrls(testimonialSitemap);

  console.log(`Products: ${productUrls.length}, pages: ${pageUrls.length}, testimonials: ${testimonialUrls.length}`);

  const products = await pool(productUrls, 4, (url) =>
    scrapeProduct(url).catch((error) => ({ url, error: String(error) })),
  );
  const pages = await pool(pageUrls, 4, (url) => scrapePage(url).catch((error) => ({ url, error: String(error) })));
  const testimonials = await pool(testimonialUrls, 3, (url) =>
    scrapePage(url).catch((error) => ({ url, error: String(error) })),
  );

  await writeFile(resolve(OUT_DIR, 'wp-products.json'), JSON.stringify(products, null, 2));
  await writeFile(resolve(OUT_DIR, 'wp-pages.json'), JSON.stringify(pages, null, 2));
  await writeFile(resolve(OUT_DIR, 'wp-testimonials.json'), JSON.stringify(testimonials, null, 2));

  const ok = products.filter((product: AnyRecord) => !product.error);
  console.log(`Saved ${ok.length} products, ${pages.length} pages, ${testimonials.length} testimonials to migration/`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
