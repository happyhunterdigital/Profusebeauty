// scripts/seedCms.ts
//
// Seeds the Content Studio with a small, production-safe demo dataset.
// Existing documents are never deleted: each collection is only filled when
// it is empty.
//
// USAGE:
//   npm run seed:cms
//
// Requires the same serviceAccountKey.json as the other admin scripts.

import admin from 'firebase-admin';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS
  ? resolve(process.env.GOOGLE_APPLICATION_CREDENTIALS)
  : resolve(__dirname, '../serviceAccountKey.json');

let serviceAccount: any;
try {
  serviceAccount = JSON.parse(readFileSync(keyPath, 'utf-8'));
} catch {
  console.error(`Could not read service account key at: ${keyPath}`);
  process.exit(1);
}

admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();
const stamp = new Date().toISOString();

async function seedCollection(name: string, documents: Record<string, unknown>[]) {
  const snapshot = await db.collection(name).limit(1).get();
  if (!snapshot.empty) {
    console.log(`↷ ${name} already has data, skipping.`);
    return;
  }
  const batch = db.batch();
  documents.forEach((document) => {
    batch.set(db.collection(name).doc(), { ...document, createdAt: stamp, updatedAt: stamp });
  });
  await batch.commit();
  console.log(`✓ Seeded ${documents.length} document(s) into ${name}.`);
}

async function main() {
  await seedCollection('testimonials', [
    {
      author: 'Sarah J.',
      role: 'Verified Buyer',
      rating: 5,
      quote:
        'The waterproof makeup remover is unmatched. It melts away my heaviest mascara without harsh rubbing, and my skin feels soft afterwards.',
      source: 'customer',
      status: 'published',
      featured: true,
      likes: 12,
    },
    {
      author: 'Nomvula M.',
      role: 'Masterclass Attendee',
      rating: 5,
      quote:
        'The 1-on-1 masterclass changed how I do my makeup forever. Everything was tailored to my skin tone.',
      source: 'workshop',
      status: 'published',
      likes: 7,
    },
    {
      author: 'Chloe K.',
      role: 'Verified Buyer',
      rating: 4,
      quote:
        'Finally a foundation that matches my undertone without breakouts. The virtual try-on is genius.',
      source: 'customer',
      status: 'draft',
      likes: 2,
    },
  ]);

  await seedCollection('pages', [
    {
      title: 'About Profuse Beauty',
      slug: 'about',
      status: 'published',
      excerpt: 'South African HD makeup, made by artists for real skin.',
      blocks: [
        { id: 'about-h', type: 'heading', text: 'High definition, made in South Africa' },
        {
          id: 'about-p',
          type: 'paragraph',
          text: 'Profuse Beauty was built by professional makeup artists to solve a simple problem: shade ranges that stop at a handful of tones. We formulate for the full spectrum of South African skin.',
        },
        { id: 'about-d', type: 'divider' },
        { id: 'about-c', type: 'cta', text: 'Find your shade in the shop.', buttonLabel: 'Shop the range', href: '/shop' },
      ],
      seoTitle: 'About Profuse Beauty | HD Makeup for SA Skin',
      seoDescription: 'Meet the South African brand formulating HD makeup for every undertone.',
    },
  ]);

  await seedCollection('popups', [
    {
      name: 'Welcome 10% off',
      status: 'active',
      theme: 'midnight-gold',
      headline: 'Get 10% off your first order',
      body: 'Join the Profuse list for shade drops, pro tips and early access.',
      ctaLabel: 'Claim my discount',
      ctaUrl: '/shop',
      trigger: 'delay',
      delaySeconds: 6,
      frequency: 'once-session',
      pages: [],
      impressions: 0,
      clicks: 0,
    },
  ]);

  await seedCollection('bogo_rules', [
    {
      name: 'Buy 1 get 1 free',
      status: 'active',
      buyQty: 1,
      getQty: 1,
      reward: 'free',
      scope: 'same-product',
      productIds: [],
      maxRewards: 0,
    },
  ]);

  await seedCollection('coupons', [
    {
      code: 'PROFUSE10',
      type: 'percent',
      value: 10,
      minSpend: 0,
      usageLimit: 0,
      used: 0,
      status: 'active',
      description: 'Welcome discount',
    },
  ]);

  await seedCollection('giveaways', [
    {
      title: 'Glow Season Giveaway',
      prize: 'R1 000 Profuse voucher',
      description: 'Enter for a year of glow. One entry per person.',
      status: 'live',
      entries: 0,
      startsAt: new Date().toISOString().slice(0, 10),
      endsAt: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    },
  ]);

  await seedCollection('cms_settings', [
    {
      storeName: 'Profuse Beauty',
      currency: 'ZAR',
      vatPercent: 15,
      freeShippingThreshold: 750,
      merchantFeedEnabled: true,
      reviewsSyncEnabled: true,
      analyticsEnabled: true,
      affiliateCommissionRate: 10,
      affiliateCookieDays: 30,
    },
  ]);

  console.log('\nDone. Open /admin to explore the Content Studio.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
