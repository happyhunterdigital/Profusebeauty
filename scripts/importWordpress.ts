// scripts/importWordpress.ts
//
// Imports the crawled WordPress data (see migrateWordpress.ts) into Firestore
// in the shapes the Content Studio and storefront expect.
//
// USAGE:
//   $env:GCLOUD_TOKEN = (gcloud auth print-access-token)
//   npx tsx scripts/importWordpress.ts --dry-run
//   npx tsx scripts/importWordpress.ts
//
// Uses the Firestore REST API so it can run with a short-lived gcloud access
// token instead of requiring a downloaded service-account key.

import { readFileSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const PROJECT_ID = 'profusebeauty-682fb';
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;
const TOKEN = process.env.GCLOUD_TOKEN || '';
const DRY_RUN = process.argv.includes('--dry-run');

type AnyRecord = Record<string, any>;

// ─── Firestore REST encoding ─────────────────────────────────────────────────

function toValue(value: any): AnyRecord {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (Array.isArray(value)) return { arrayValue: { values: value.map(toValue) } };
  if (typeof value === 'object') return { mapValue: { fields: toFields(value) } };
  return { stringValue: String(value) };
}

function toFields(data: AnyRecord): AnyRecord {
  return Object.fromEntries(
    Object.entries(data)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => [key, toValue(value)]),
  );
}

function fromValue(value: AnyRecord): any {
  if ('stringValue' in value) return value.stringValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return Number(value.doubleValue);
  if ('booleanValue' in value) return value.booleanValue;
  if ('nullValue' in value) return null;
  if ('timestampValue' in value) return value.timestampValue;
  if ('arrayValue' in value) return (value.arrayValue.values || []).map(fromValue);
  if ('mapValue' in value) return fromFields(value.mapValue.fields || {});
  return undefined;
}

function fromFields(fields: AnyRecord): AnyRecord {
  return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, fromValue(value as AnyRecord)]));
}

async function api(path: string, init: RequestInit = {}): Promise<any> {
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`${response.status} ${response.statusText}: ${detail.slice(0, 400)}`);
  }
  return response.json();
}

async function listCollection(name: string): Promise<AnyRecord[]> {
  const items: AnyRecord[] = [];
  let pageToken = '';
  do {
    const suffix = `?pageSize=300${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
    const page = await api(`/${name}${suffix}`);
    for (const doc of page.documents || []) {
      items.push({ id: doc.name.split('/').pop(), ...fromFields(doc.fields || {}) });
    }
    pageToken = page.nextPageToken || '';
  } while (pageToken);
  return items;
}

interface WriteOp {
  collection: string;
  id: string;
  data: AnyRecord;
  merge: boolean;
}

async function commit(writes: WriteOp[]): Promise<void> {
  for (let offset = 0; offset < writes.length; offset += 400) {
    const chunk = writes.slice(offset, offset + 400);
    const body = {
      writes: chunk.map((write) => {
        const name = `projects/${PROJECT_ID}/databases/(default)/documents/${write.collection}/${write.id}`;
        if (write.merge) {
          return {
            update: { name, fields: toFields(write.data) },
            updateMask: { fieldPaths: Object.keys(write.data).filter((key) => write.data[key] !== undefined) },
          };
        }
        return { update: { name, fields: toFields(write.data) } };
      }),
    };
    await api(':commit', { method: 'POST', body: JSON.stringify(body) });
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function decodeHtml(value: string): string {
  return String(value || '')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&hellip;/g, '…')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&rsquo;/g, '’')
    .replace(/&lsquo;/g, '’')
    .replace(/&ldquo;/g, '“')
    .replace(/&rdquo;/g, '”');
}

function cleanTitle(value?: string): string {
  return decodeHtml(value || '')
    .replace(/\s*[–|-]\s*Profuse Beauty( cosmetics)?\s*$/i, '')
    .replace(/\s*[–|-]\s*ProfuseBeauty\s*$/i, '')
    .trim();
}

function normalise(value: string): string {
  return decodeHtml(value).toLowerCase().replace(/[^a-z0-9]/g, '');
}

function mapCategory(categories: string[]): string {
  const haystack = categories.join(' ').toLowerCase();
  if (/combo|kit|bundle/.test(haystack)) return 'Combos';
  if (/lip|gloss|matte/.test(haystack)) return 'Lips';
  if (/eye|shadow|brow|mascara/.test(haystack)) return 'Eyes';
  if (/brush|pouch|accessor|sponge|masterclass/.test(haystack)) return 'Accessories';
  if (/remover|skincare|setting spray/.test(haystack)) return /primer|powder/.test(haystack) ? 'Face' : 'Skincare';
  if (/face|foundation|concealer|contour|powder|highlighter|blush/.test(haystack)) return 'Face';
  return 'Face';
}

function readJson(name: string): AnyRecord[] {
  return JSON.parse(readFileSync(resolve(ROOT, 'migration', name), 'utf8')) as AnyRecord[];
}

function chunkText(text: string, size = 1400): string[] {
  const paragraphs = text.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
  const chunks: string[] = [];
  let current = '';
  for (const paragraph of paragraphs) {
    if ((current + '\n\n' + paragraph).length > size && current) {
      chunks.push(current);
      current = paragraph;
    } else {
      current = current ? current + '\n\n' + paragraph : paragraph;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function blockId(prefix: string, index: number): string {
  return `${prefix}-${index}-${Math.random().toString(36).slice(2, 6)}`;
}

function safeDocId(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
}

function autoSeo(name: string, description?: string, image?: string) {
  const clean = (description || '').replace(/\s+/g, ' ').trim();
  return {
    title: `${name} | Profuse Beauty`,
    description: clean ? clean.slice(0, 155) : `Shop ${name} from Profuse Beauty — HD makeup made for South African skin.`,
    ogImage: image,
  };
}

// ─── Main ───────────────────────────────────────────────────────────────────

async function main() {
  if (!TOKEN) {
    throw new Error('GCLOUD_TOKEN is not set. Run: $env:GCLOUD_TOKEN = (gcloud auth print-access-token)');
  }

  const wpProducts = readJson('wp-products.json').filter((product) => !product.error && product.price);
  const wpPages = readJson('wp-pages.json').filter((page) => !page.error);
  const wpTestimonials = readJson('wp-testimonials.json').filter((entry) => !entry.error);

  const existingProducts = await listCollection('products');
  const productIndex = new Map(existingProducts.map((product) => [normalise(product.name || ''), product]));
  const maxSort = existingProducts.reduce((max, product) => Math.max(max, Number(product.sortOrder) || 0), 0);

  const existingPages = await listCollection('pages');
  const existingPageSlugs = new Set(existingPages.map((page) => page.slug));

  const existingTestimonials = await listCollection('testimonials');
  const existingQuotes = new Set(existingTestimonials.map((entry) => normalise(entry.quote || '')));

  const report: AnyRecord = {
    products: { updated: [] as string[], created: [] as string[] },
    pages: [] as string[],
    posts: [] as string[],
    testimonials: [] as string[],
    dryRun: DRY_RUN,
  };
  const writes: WriteOp[] = [];
  const matchedProductIds = new Set<string>();
  let sort = maxSort;

  // ─── Products ──────────────────────────────────────────────────────────────
  for (const product of wpProducts) {
    const name = decodeHtml(product.name || '').trim();
    if (!name) continue;
    const existing = productIndex.get(normalise(name));
    const seo = product.seo?.description
      ? {
          title: cleanTitle(product.seo.title) || name,
          description: product.seo.description,
          canonical: product.seo.canonical,
          ogImage: product.seo.ogImage,
        }
      : undefined;

    if (existing) {
      matchedProductIds.add(existing.id);
      const patch: AnyRecord = {
        wpSlug: product.slug,
        wpUrl: product.url,
        updatedAt: new Date().toISOString(),
      };
      if (seo && (!existing.seo || !existing.seo.description)) patch.seo = seo;
      if (!existing.desc && product.descriptionText) patch.desc = product.descriptionText.slice(0, 1200);
      const gallery = [...new Set([...(existing.galleryImages || []), ...(product.images || []).slice(0, 8)])];
      if (gallery.length > (existing.galleryImages || []).length) patch.galleryImages = gallery;
      if (!existing.slug) patch.slug = product.slug;
      if (product.availability && /outofstock/i.test(product.availability)) patch.inStock = false;
      writes.push({ collection: 'products', id: existing.id, data: patch, merge: true });
      report.products.updated.push(name);
    } else {
      sort += 1;
      const images = (product.images || []).slice(0, 10);
      const desc = (product.descriptionText || product.shortDescription || '').slice(0, 1500);
      const image = images[0] || product.seo?.ogImage || '';
      writes.push({
        collection: 'products',
        id: safeDocId(product.slug || `wp-${sort}`),
        merge: false,
        data: {
          name,
          slug: product.slug,
          category: mapCategory(product.categories || []),
          price: Number(product.price) || 0,
          desc,
          image,
          galleryImages: images.slice(1),
          swatches: [],
          status: 'published',
          visibility: 'Public',
          inStock: !product.availability || !/outofstock/i.test(product.availability),
          seo: seo || autoSeo(name, desc, image),
          sortOrder: sort,
          source: 'wordpress',
          wpSlug: product.slug,
          wpUrl: product.url,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      });
      report.products.created.push(name);
    }
  }

  // Every product should have SEO, even ones the old site no longer lists.
  let generatedSeo = 0;
  for (const existing of existingProducts) {
    if (matchedProductIds.has(existing.id) || existing.seo?.description) continue;
    writes.push({
      collection: 'products',
      id: existing.id,
      merge: true,
      data: { seo: autoSeo(existing.name || 'Profuse Beauty', existing.desc, existing.image) },
    });
    generatedSeo += 1;
  }
  report.products.seoGenerated = generatedSeo;

  // ─── Pages / posts ────────────────────────────────────────────────────────
  for (const page of wpPages) {
    if (/^profusebeauty\.co\.za$/i.test(page.slug) || page.slug === 'home') continue;
    const title = cleanTitle(page.title) || page.slug.replace(/-/g, ' ');
    if (page.slug.startsWith('how-to-choose')) {
      writes.push({
        collection: 'blog_posts',
        id: safeDocId(page.slug),
        merge: false,
        data: {
          title: title === 'Profuse Beauty cosmetics' ? 'How to choose the right colour foundation' : title,
          slug: page.slug,
          content: page.text,
          excerpt: page.seo?.description || '',
          coverImage: page.seo?.ogImage || '',
          author: 'Profuse Beauty',
          date: new Date().toISOString().slice(0, 10),
          status: 'published',
          seo: { title: page.seo?.title, description: page.seo?.description, canonical: page.seo?.canonical },
          source: 'wordpress',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      });
      report.posts.push(page.slug);
      continue;
    }
    if (existingPageSlugs.has(page.slug)) continue;

    const blocks = chunkText(page.text || '').map((text, index) => ({
      id: blockId('wp', index),
      type: 'paragraph',
      text,
    }));
    writes.push({
      collection: 'pages',
      id: safeDocId(page.slug),
      merge: false,
      data: {
        title,
        slug: page.slug,
        status: 'published',
        excerpt: page.seo?.description || '',
        heroImage: page.seo?.ogImage || '',
        blocks,
        seoTitle: cleanTitle(page.seo?.title) || title,
        seoDescription: page.seo?.description || '',
        source: 'wordpress',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    });
    report.pages.push(page.slug);
  }

  // ─── Testimonials ─────────────────────────────────────────────────────────
  for (const entry of wpTestimonials) {
    const quote = (entry.text || '')
      .replace(/\s+/g, ' ')
      .replace(/^[“"']+|[”"']+$/g, '')
      .trim()
      .slice(0, 700);
    if (!quote || quote.length < 20 || existingQuotes.has(normalise(quote))) continue;
    writes.push({
      collection: 'testimonials',
      id: safeDocId(`wp-${entry.slug || report.testimonials.length}`),
      merge: false,
      data: {
        author: 'Profuse Beauty customer',
        role: 'Imported from the website',
        rating: 5,
        quote,
        source: 'imported',
        status: 'published',
        featured: false,
        likes: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    });
    report.testimonials.push(quote.slice(0, 60));
  }

  console.log(`Mode: ${DRY_RUN ? 'DRY RUN' : 'WRITE'}`);
  console.log(
    `Products  → updated ${report.products.updated.length}, created ${report.products.created.length}, auto-SEO ${report.products.seoGenerated}`,
  );
  console.log(`Pages     → ${report.pages.length} (${report.pages.join(', ')})`);
  console.log(`Posts     → ${report.posts.length}`);
  console.log(`Testimonials → ${report.testimonials.length}`);

  if (!DRY_RUN) {
    await commit(writes);
    console.log(`Committed ${writes.length} writes.`);
    writeFileSync(resolve(ROOT, 'migration', 'import-report.json'), JSON.stringify(report, null, 2));
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
