# Profuse Beauty

## What you get

- A premium, easy-to-browse beauty storefront.
- Virtual shade matching, so you choose the right colour the first time.
- A smooth checkout built around South African payment habits.
- Friendly guidance when you are not sure what suits you.
- A polished experience on your phone, from first look to order.

## Who it is for

Beauty lovers who want to shop with confidence and a little less guesswork.

## Start here

Browse the range and find your shade.

---

## Content Studio (headless CMS)

The storefront and the admin now share one Firebase project. The CMS lives at
`/admin` and every module writes to Firestore, so the public site is a thin
headless consumer of the same data.

### Modules

| Area | What it does |
| --- | --- |
| Overview | Live revenue, orders, catalogue, rating and operational queues. |
| Products / Orders / Customers | Catalogue with drag-to-reorder, fulfilment status, customer lifetime value. |
| Pages | Block-based page builder. Published pages render at `/{slug}`. |
| Blog | Journal posts rendered at `/blog`. |
| Media library | Firebase Storage uploads indexed in Firestore, folders, alt text, URL copy. |
| Testimonials | Moderate quotes, publish/feature, visitor likes, Google reviews. |
| Popup maker | Themes, CTA, triggers (delay, scroll, exit intent), page targeting, frequency. |
| Email builder | Block-based campaigns, HTML preview, test sends through the Trigger Email extension. |
| Marketing | Campaign overview, coupons, Google Merchant / Business Profile settings. |
| BOGO offers | Buy X get Y free or a percentage off, scoped by product or category. |
| Combo offers | Bundle builder with AJAX product search, variation support, drag order, automatic pricing. |
| Giveaways | Prize draws, public entry form, random winner selection. |
| Affiliates | Approvals, tiers, commission tracking and payout marking. |
| Analytics | Overview, products, revenue, orders, variations, category, coupons, taxes, stock, settings. |
| Settings | Store profile, VAT, shipping threshold, affiliate defaults, Google IDs. |

### Collections

`pages`, `popups`, `testimonials`, `google_reviews`, `media`, `combo_offers`,
`bogo_rules`, `coupons`, `email_campaigns`, `giveaways`, `giveaway_entries`,
`product_variations`, `affiliates`, `affiliate_sales`, `affiliate_payouts`,
`cms_settings/store` plus the existing `products`, `blog_posts` and `orders`.

### Admin access

The CMS signs in with Firebase Auth and requires the `admin` custom claim:

```bash
npm run grant:admin -- owner@profusebeauty.co.za
```

(or directly: `admin.auth().setCustomUserClaims(uid, { admin: true })`)

`npm run dev` shows a demo workspace button for local UI preview. It has no
Firestore permissions against production rules; use the emulators or a real
admin account to read and write data.

### Cloud Functions

- `googleMerchantFeed` - public RSS product feed for Google Merchant Center.
- `syncGoogleReviews` - pulls Business Profile reviews through the Places API.
- `recordPopupEvent` - best-effort popup impression/click counters.

### Google Places API key (reviews sync)

1. Open Google Cloud Console for the Firebase project (`profusebeauty-682fb`) →
   **APIs & Services → Library**, search for **Places API (New)** and enable it.
   Billing must be enabled on the project.
2. **APIs & Services → Credentials → Create credentials → API key**.
   Restrict the key to **Places API (New)** (API restrictions). A server key
   does not need HTTP-referrer restrictions.
3. Store it as a Firebase secret (never in `.env` or any `VITE_` variable):

   ```bash
   firebase functions:secrets:set GOOGLE_PLACES_API_KEY
   ```

   Paste the key when prompted. The function declares the secret, so it is
   injected on the next functions deploy.
4. In the CMS, open **Settings** (or **Marketing → Google**) and paste your
   business's **Google Place ID** (Place ID Finder in Google Maps Platform).
5. Deploy functions, then click **Sync now** under
   **Testimonials → Google reviews**.

Optional: set `SITE_ORIGIN` in `functions/.env` if the storefront domain
changes (defaults to `https://profusebeauty.co.za`).

### Deploy

```bash
npm run build
firebase deploy --only firestore:rules,firestore:indexes,storage
cd functions && npm run build && cd ..
firebase deploy --only functions,hosting
```

## WordPress migration

The public WordPress/WooCommerce storefront was crawled into `migration/` and
imported into Firestore:

```bash
npm run migrate:wordpress   # crawl public sitemaps -> migration/*.json
# then, with an access token:
$env:GCLOUD_TOKEN = (gcloud auth print-access-token)
npm run import:wordpress -- --dry-run
npm run import:wordpress
```

Result of the first run:

- 60 WordPress products reconciled → 10 existing products enriched, 48 created
- 88 products total, every one with an SEO title + description
- 10 CMS pages (about, contact, workshop, affiliate, legal policies)
- 1 blog post and 3 imported testimonials

Private WordPress data (affiliates, orders, customers, WP users) is not
reachable from the public site. It needs a database export or admin access
from the store owner before it can be migrated.

### Notes

- Prices are ZAR and VAT-inclusive; the VAT rate is editable in Analytics → Taxes.
- Product photography imported from WordPress still points at
  `profusebeauty.co.za/wp-content/uploads`; move it to Firebase Storage before
  the WordPress site is retired.
- Affiliate accounts still use referral codes rather than Firebase Auth. Bank
  details should move behind an authenticated function before launch.
- No third-party analytics or tracking scripts are added by the CMS; the popup
  and like counters are first-party Firestore writes.

---

Built by **happyhunterdigital** - AI first digital marketing engineering.

Website: https://happyhunterdigital.com | Email: motsumitl@happyhunterdigital.com | WhatsApp: +27 (0) 60 101 6673