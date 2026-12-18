// scripts/migrateWpDatabase.ts
//
// Parses the private WordPress database dump and maps Ultimate Affiliate Pro,
// WooCommerce orders/customers/coupons, Popup Maker and MailPoet data into the
// headless CMS collections.
//
// USAGE (from the repo root):
//   $env:GCLOUD_TOKEN = (gcloud auth print-access-token)
//   npx tsx scripts/migrateWpDatabase.ts            # build JSON only
//   npx tsx scripts/migrateWpDatabase.ts --write    # also import into Firestore
//
// Input:  $env:TEMP/profuse-db.sql (decompressed UpdraftPlus database dump)
// Output: migration/private/*.json (gitignored, contains personal data)

import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { parseDump, unserializePhp, type DumpTable, type SqlValue } from './wpDump';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const PROJECT_ID = 'profusebeauty-682fb';
const TOKEN = process.env.GCLOUD_TOKEN || '';
const WRITE = process.argv.includes('--write');

type AnyRecord = Record<string, any>;

// ─── helpers ───────────────────────────────────────────────────────────────

function rows(table: DumpTable | undefined): AnyRecord[] {
  return (table?.rows || []) as AnyRecord[];
}

function indexBy(list: AnyRecord[], key: string): Map<string, AnyRecord> {
  const map = new Map<string, AnyRecord>();
  list.forEach((row) => map.set(String(row[key]), row));
  return map;
}

function groupMeta(list: AnyRecord[], idKey: string, keyKey: string, valueKey: string): Map<string, Map<string, SqlValue>> {
  const map = new Map<string, Map<string, SqlValue>>();
  list.forEach((row) => {
    const id = String(row[idKey]);
    if (!map.has(id)) map.set(id, new Map());
    map.get(id)!.set(String(row[keyKey]), row[valueKey]);
  });
  return map;
}

function metaValue(meta: Map<string, SqlValue> | undefined, key: string): string {
  const value = meta?.get(key);
  return value == null ? '' : String(value);
}

function toNumber(value: unknown): number {
  const number = Number(String(value ?? '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(number) ? number : 0;
}

function toIso(value: SqlValue | undefined): string {
  if (value == null || value === '') return '';
  const raw = String(value);
  if (/^\d{10,13}$/.test(raw)) {
    const numeric = Number(raw);
    const ms = raw.length === 13 ? numeric : numeric * 1000;
    return new Date(ms).toISOString();
  }
  const date = new Date(raw.replace(' ', 'T'));
  return Number.isNaN(date.getTime()) ? raw : date.toISOString();
}

function clean(value: unknown): string {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function stripHtml(value: unknown): string {
  return clean(String(value ?? '').replace(/<[^>]+>/g, ' '));
}

function emailId(email: string): string {
  return email.toLowerCase().replace(/[^a-z0-9@._-]/g, '-');
}

function statusFromWc(status: string): string {
  const value = status.replace(/^wc-/, '').toLowerCase();
  if (['completed'].includes(value)) return 'Delivered';
  if (['shipped'].includes(value)) return 'Shipped';
  if (['cancelled', 'refunded', 'failed', 'trash'].includes(value)) return 'Cancelled';
  return 'Processing';
}

function affiliateStatus(value: unknown): 'pending' | 'approved' | 'rejected' | 'suspended' {
  const number = Number(value);
  if (number === 1) return 'approved';
  if (number === 2) return 'suspended';
  if (number === 3) return 'rejected';
  return 'pending';
}

// ─── Firestore REST ────────────────────────────────────────────────────────

function toValue(value: any): AnyRecord {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return { nullValue: null };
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

async function commitWrites(writes: { collection: string; id: string; data: AnyRecord }[]) {
  if (!TOKEN) throw new Error('GCLOUD_TOKEN is required for --write');
  for (let offset = 0; offset < writes.length; offset += 400) {
    const chunk = writes.slice(offset, offset + 400);
    const body = {
      writes: chunk.map((write) => ({
        update: {
          name: `projects/${PROJECT_ID}/databases/(default)/documents/${write.collection}/${write.id}`,
          fields: toFields(write.data),
        },
      })),
    };
    const response = await fetch(
      `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents:commit`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
    );
    if (!response.ok) {
      throw new Error(`Firestore commit failed: ${response.status} ${(await response.text()).slice(0, 300)}`);
    }
    console.log(`  committed ${Math.min(offset + 400, writes.length)}/${writes.length}`);
  }
}

// ─── main ──────────────────────────────────────────────────────────────────

async function main() {
  const sql = readFileSync(process.env.TEMP + '/profuse-db.sql', 'utf8');
  const wanted = new Set([
    'wpgs_users', 'wpgs_usermeta',
    'wpgs_wc_customer_lookup',
    'wpgs_posts', 'wpgs_postmeta',
    'wpgs_woocommerce_order_items', 'wpgs_woocommerce_order_itemmeta',
    'wpgs_uap_affiliates', 'wpgs_uap_affiliate_referral_users_relations',
    'wpgs_uap_referrals', 'wpgs_uap_visits', 'wpgs_uap_payments',
    'wpgs_uap_ranks', 'wpgs_uap_ranks_history', 'wpgs_uap_coupons_code_affiliates',
    'wpgs_mailpoet_subscribers',
  ]);
  const dump = parseDump(sql, wanted);

  const users = rows(dump.get('wpgs_users'));
  const userMeta = groupMeta(rows(dump.get('wpgs_usermeta')), 'user_id', 'meta_key', 'meta_value');
  const usersById = indexBy(users, 'ID');
  const customerLookup = rows(dump.get('wpgs_wc_customer_lookup'));
  const posts = rows(dump.get('wpgs_posts'));
  const postMeta = groupMeta(rows(dump.get('wpgs_postmeta')), 'post_id', 'meta_key', 'meta_value');
  const orderItems = rows(dump.get('wpgs_woocommerce_order_items'));
  const orderItemMeta = groupMeta(rows(dump.get('wpgs_woocommerce_order_itemmeta')), 'order_item_id', 'meta_key', 'meta_value');

  const uapAffiliates = rows(dump.get('wpgs_uap_affiliates'));
  const uapRelations = rows(dump.get('wpgs_uap_affiliate_referral_users_relations'));
  const uapReferrals = rows(dump.get('wpgs_uap_referrals'));
  const uapVisits = rows(dump.get('wpgs_uap_visits'));
  const uapPayments = rows(dump.get('wpgs_uap_payments'));
  const uapRanks = rows(dump.get('wpgs_uap_ranks'));
  const uapRanksHistory = rows(dump.get('wpgs_uap_ranks_history'));
  const uapCoupons = rows(dump.get('wpgs_uap_coupons_code_affiliates'));
  const subscribers = rows(dump.get('wpgs_mailpoet_subscribers'));

  const ranksById = indexBy(uapRanks, 'id');
  const couponByAffiliate = indexBy(uapCoupons, 'affiliate_id');
  const relationByAffiliate = indexBy(uapRelations, 'affiliate_id');
  const rankHistoryByAffiliate = new Map<string, AnyRecord[]>();
  uapRanksHistory.forEach((row) => {
    const key = String(row.affiliate_id);
    rankHistoryByAffiliate.set(key, [...(rankHistoryByAffiliate.get(key) || []), row]);
  });

  // ─── Affiliates ──────────────────────────────────────────────────────────
  const affiliateIdToCode = new Map<string, string>();
  const usedCodes = new Set<string>();
  const affiliateDocs: { collection: string; id: string; data: AnyRecord }[] = [];

  for (const affiliate of uapAffiliates) {
    const wpUserId = String(affiliate.uid ?? '');
    const user = usersById.get(wpUserId);
    const coupon = couponByAffiliate.get(String(affiliate.id));
    const rank = ranksById.get(String(affiliate.rank_id));
    const relation = relationByAffiliate.get(String(affiliate.id));

    const baseCode = clean(coupon?.code) || clean(user?.user_login) || `AFF${affiliate.id}`;
    let code = baseCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16) || `AFF${affiliate.id}`;
    let suffix = 1;
    while (usedCodes.has(code)) {
      code = `${baseCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12)}${suffix++}`;
    }
    usedCodes.add(code);
    affiliateIdToCode.set(String(affiliate.id), code);

    const referrals = uapReferrals.filter((row) => String(row.affiliate_id) === String(affiliate.id));
    const visits = uapVisits.filter((row) => String(row.affiliate_id) === String(affiliate.id));
    const earnings = referrals.reduce((sum, row) => sum + toNumber(row.amount), 0);
    const rankLabel = clean(rank?.label) || `Rank ${affiliate.rank_id || 0}`;
    const rankOrder = toNumber(rank?.rank_order);

    const capabilities = userMeta.get(wpUserId)?.get('wpgs_capabilities');
    const roles = capabilities ? Object.keys((unserializePhp(capabilities) as AnyRecord) || {}) : [];

    affiliateDocs.push({
      collection: 'affiliates',
      id: `uap-${affiliate.id}`,
      data: {
        name: clean(user?.display_name) || clean(user?.user_email) || `Affiliate ${affiliate.id}`,
        email: clean(user?.user_email).toLowerCase(),
        status: affiliateStatus(affiliate.status),
        tier: rankOrder >= 3 ? 'vip' : rankOrder === 2 ? 'pro' : 'entry',
        code,
        rankLabel,
        tierRank: rankOrder,
        commissionRate: 0.1,
        wpAffiliateId: String(affiliate.id),
        wpUserId,
        wpReferralUserId: relation ? String(relation.referral_wp_uid) : '',
        roles,
        totalReferrals: referrals.length,
        totalVisits: visits.length,
        totalEarnings: earnings,
        createdAt: toIso(affiliate.start_data),
        approvedAt: toIso(affiliate.start_data),
        source: 'wordpress-uap',
        updatedAt: new Date().toISOString(),
      },
    });
  }

  const affiliateCode = (affiliateId: unknown): string =>
    affiliateIdToCode.get(String(affiliateId)) || `AFF${affiliateId}`;

  // ─── Affiliate sales (referrals) ─────────────────────────────────────────
  const saleDocs = uapReferrals.map((referral) => ({
    collection: 'affiliate_sales',
    id: `uap-ref-${referral.id}`,
    data: {
      affiliateId: `uap-${referral.affiliate_id}`,
      affiliateCode: affiliateCode(referral.affiliate_id),
      orderId: clean(referral.reference),
      mPaymentId: clean(referral.payment),
      subTotal: toNumber(referral.amount),
      commissionRate: 0.1,
      commissionAmount: toNumber(referral.amount),
      status: referral.payment ? 'paid' : 'pending',
      wpStatus: referral.status,
      description: clean(referral.description),
      source: clean(referral.source),
      saleDate: toIso(referral.date),
      createdAt: toIso(referral.date),
      updatedAt: new Date().toISOString(),
    },
  }));

  // ─── Affiliate clicks (visits) ───────────────────────────────────────────
  const clickDocs = uapVisits.map((visit) => ({
    collection: 'affiliate_clicks',
    id: `uap-visit-${visit.id}`,
    data: {
      affiliateId: `uap-${visit.affiliate_id}`,
      affiliateCode: affiliateCode(visit.affiliate_id),
      ipAddress: clean(visit.ip),
      userAgent: [clean(visit.browser), clean(visit.device)].filter(Boolean).join(' · '),
      referrer: clean(visit.ref_url),
      landingPage: clean(visit.url),
      campaign: clean(visit.campaign_name),
      timestamp: toIso(visit.visit_date),
      converted: false,
      source: 'wordpress-uap',
    },
  }));

  // ─── Affiliate payouts ──────────────────────────────────────────────────
  const payoutDocs = uapPayments.map((payment) => ({
    collection: 'affiliate_payouts',
    id: `uap-payment-${payment.id}`,
    data: {
      affiliateId: `uap-${payment.affiliate_id}`,
      affiliateCode: affiliateCode(payment.affiliate_id),
      amount: toNumber(payment.amount),
      currency: clean(payment.currency) || 'ZAR',
      method: clean(payment.payment_type) || 'EFT',
      transactionId: clean(payment.transaction_id),
      note: clean(payment.payment_details).slice(0, 500),
      status: clean(payment.status) === '1' ? 'paid' : 'processing',
      requestedAt: toIso(payment.create_date),
      paidAt: toIso(payment.update_date),
      source: 'wordpress-uap',
    },
  }));

  // ─── Orders ────────────────────────────────────────────────────────────
  const orderItemsByOrder = new Map<string, AnyRecord[]>();
  orderItems.forEach((item) => {
    const key = String(item.order_id);
    orderItemsByOrder.set(key, [...(orderItemsByOrder.get(key) || []), item]);
  });

  const orderPosts = posts.filter((post) => post.post_type === 'shop_order' && post.post_status !== 'trash');
  const orderDocs = orderPosts.map((post) => {
    const meta = postMeta.get(String(post.ID));
    const items = (orderItemsByOrder.get(String(post.ID)) || [])
      .filter((item) => item.order_item_type === 'line_item')
      .map((item) => {
        const itemMeta = orderItemMeta.get(String(item.order_item_id));
        return {
          name: clean(item.order_item_name),
          productId: metaValue(itemMeta, '_product_id'),
          variationId: metaValue(itemMeta, '_variation_id'),
          sku: metaValue(itemMeta, '_sku'),
          qty: toNumber(metaValue(itemMeta, '_qty')) || 1,
          price: toNumber(metaValue(itemMeta, '_line_total')),
          tax: toNumber(metaValue(itemMeta, '_line_tax')),
        };
      });
    const status = String(post.post_status);
    return {
      collection: 'orders',
      id: `wc-${post.ID}`,
      data: {
        orderNumber: String(post.ID),
        customerEmail: metaValue(meta, '_billing_email').toLowerCase(),
        customerName: clean(`${metaValue(meta, '_billing_first_name')} ${metaValue(meta, '_billing_last_name')}`),
        customerPhone: metaValue(meta, '_billing_phone'),
        total: toNumber(metaValue(meta, '_order_total')),
        amount: toNumber(metaValue(meta, '_order_total')),
        subtotal: items.reduce((sum, item) => sum + item.price, 0),
        shipping: toNumber(metaValue(meta, '_order_shipping')),
        tax: toNumber(metaValue(meta, '_order_tax')),
        discount: toNumber(metaValue(meta, '_cart_discount')),
        currency: metaValue(meta, '_order_currency') || 'ZAR',
        status: statusFromWc(status),
        wcStatus: status.replace(/^wc-/, ''),
        paymentMethod: metaValue(meta, '_payment_method_title'),
        customerId: metaValue(meta, '_customer_user'),
        billingAddress: clean(`${metaValue(meta, '_billing_address_1')} ${metaValue(meta, '_billing_address_2')}`),
        billingCity: metaValue(meta, '_billing_city'),
        billingState: metaValue(meta, '_billing_state'),
        billingPostcode: metaValue(meta, '_billing_postcode'),
        couponCodes: [],
        items,
        source: 'wordpress-woocommerce',
        createdAt: toIso(post.post_date),
        updatedAt: toIso(post.post_modified),
      },
    };
  });

  // ─── Customers ─────────────────────────────────────────────────────────
  const customerMap = new Map<string, AnyRecord>();
  const addCustomer = (entry: AnyRecord) => {
    const email = clean(entry.email).toLowerCase();
    if (!email || !email.includes('@')) return;
    const id = emailId(email);
    const existing = customerMap.get(id);
    customerMap.set(id, {
      email,
      firstName: entry.firstName || existing?.firstName || '',
      lastName: entry.lastName || existing?.lastName || '',
      phone: entry.phone || existing?.phone || '',
      city: entry.city || existing?.city || '',
      state: entry.state || existing?.state || '',
      country: entry.country || existing?.country || '',
      wpUserId: entry.wpUserId || existing?.wpUserId || '',
      wpCustomerId: entry.wpCustomerId || existing?.wpCustomerId || '',
      roles: [...new Set([...(existing?.roles || []), ...(entry.roles || [])])],
      isAffiliate: Boolean(existing?.isAffiliate || entry.isAffiliate),
      subscribed: Boolean(existing?.subscribed || entry.subscribed),
      registeredAt: existing?.registeredAt || entry.registeredAt || '',
      lastActive: entry.lastActive || existing?.lastActive || '',
      ordersCount: 0,
      totalSpent: 0,
    });
  };

  customerLookup.forEach((customer) => {
    addCustomer({
      email: customer.email,
      firstName: customer.first_name,
      lastName: customer.last_name,
      phone: customer.billing_phone,
      city: customer.city,
      state: customer.state,
      country: customer.country,
      wpUserId: customer.user_id,
      wpCustomerId: customer.customer_id,
      lastActive: toIso(customer.date_last_active),
      registeredAt: toIso(customer.date_registered),
    });
  });

  const affiliateUserIds = new Set(uapAffiliates.map((affiliate) => String(affiliate.uid)));
  const subscriberEmails = new Set(subscribers.map((subscriber) => clean(subscriber.email).toLowerCase()));

  users.forEach((user) => {
    const meta = userMeta.get(String(user.ID));
    const capabilities = meta?.get('wpgs_capabilities');
    const roles = capabilities ? Object.keys((unserializePhp(capabilities) as AnyRecord) || {}) : [];
    if (!roles.length && !metaValue(meta, 'billing_email')) return;
    addCustomer({
      email: user.user_email,
      firstName: metaValue(meta, 'first_name') || metaValue(meta, 'billing_first_name'),
      lastName: metaValue(meta, 'last_name') || metaValue(meta, 'billing_last_name'),
      phone: metaValue(meta, 'billing_phone'),
      city: metaValue(meta, 'billing_city'),
      state: metaValue(meta, 'billing_state'),
      country: metaValue(meta, 'billing_country'),
      wpUserId: String(user.ID),
      roles,
      isAffiliate: affiliateUserIds.has(String(user.ID)),
      subscribed: subscriberEmails.has(clean(user.user_email).toLowerCase()),
      registeredAt: toIso(user.user_registered),
    });
  });

  subscribers.forEach((subscriber) => {
    addCustomer({
      email: subscriber.email,
      firstName: subscriber.first_name,
      lastName: subscriber.last_name,
      wpUserId: subscriber.wp_user_id,
      subscribed: true,
      registeredAt: toIso(subscriber.created_at),
    });
  });

  orderDocs.forEach((order) => {
    const email = order.data.customerEmail;
    const key = emailId(email);
    const customer = customerMap.get(key);
    if (customer) {
      customer.ordersCount += 1;
      customer.totalSpent += order.data.total;
    } else if (email.includes('@')) {
      addCustomer({ email, firstName: order.data.customerName.split(' ')[0], lastName: order.data.customerName.split(' ').slice(1).join(' ') });
      const created = customerMap.get(emailId(email));
      if (created) {
        created.ordersCount = 1;
        created.totalSpent = order.data.total;
      }
    }
  });

  const customerDocs = [...customerMap.entries()].map(([id, data]) => ({
    collection: 'customers',
    id,
    data: { ...data, source: 'wordpress', updatedAt: new Date().toISOString() },
  }));

  // ─── Coupons ──────────────────────────────────────────────────────────
  const couponPosts = posts.filter((post) => post.post_type === 'shop_coupon');
  const couponDocs = couponPosts.map((post) => {
    const meta = postMeta.get(String(post.ID));
    const type = metaValue(meta, 'discount_type');
    return {
      collection: 'coupons',
      id: `wc-coupon-${post.ID}`,
      data: {
        code: clean(post.post_title).toUpperCase(),
        type: type === 'percent' ? 'percent' : type === 'fixed_cart' || type === 'fixed_product' ? 'fixed' : 'percent',
        value: toNumber(metaValue(meta, 'coupon_amount')),
        used: toNumber(metaValue(meta, 'usage_count')),
        usageLimit: toNumber(metaValue(meta, 'usage_limit')),
        minSpend: toNumber(metaValue(meta, 'minimum_amount')),
        expiresAt: toIso(metaValue(meta, 'date_expires')),
        status: post.post_status === 'publish' ? 'active' : post.post_status === 'draft' ? 'disabled' : 'expired',
        appliesTo: metaValue(meta, 'product_ids') || metaValue(meta, 'product_categories'),
        description: stripHtml(post.post_excerpt),
        source: 'wordpress-woocommerce',
        createdAt: toIso(post.post_date),
        updatedAt: new Date().toISOString(),
      },
    };
  });

  // ─── Popups ──────────────────────────────────────────────────────────
  const popupPosts = posts.filter((post) => post.post_type === 'popup');
  const themePosts = indexBy(posts.filter((post) => post.post_type === 'popup_theme'), 'ID');

  const popupDocs = popupPosts.map((post) => {
    const meta = postMeta.get(String(post.ID));
    const settingsRaw = meta?.get('popup_settings');
    const settings = (settingsRaw ? unserializePhp(settingsRaw) : {}) as AnyRecord;
    const themeId = String(settings?.theme_id || '');
    const themeTitle = clean(themePosts.get(themeId)?.post_title).toLowerCase();
    const theme = /dark|black|midnight/.test(themeTitle)
      ? 'midnight-gold'
      : /pink|rose|blush/.test(themeTitle)
        ? 'blush'
        : /light|white|default|ivory/.test(themeTitle)
          ? 'ivory-editorial'
          : 'minimal';
    const triggers = settings?.triggers;
    const triggerList = Array.isArray(triggers) ? triggers : [];
    const firstTrigger = String(triggerList[0]?.type || '').toLowerCase();
    const trigger = /exit/.test(firstTrigger)
      ? 'exit-intent'
      : /scroll/.test(firstTrigger)
        ? 'scroll'
        : /load|immediate/.test(firstTrigger)
          ? 'on-load'
          : 'delay';

    return {
      collection: 'popups',
      id: `pm-${post.ID}`,
      data: {
        name: clean(post.post_title) || `Popup ${post.ID}`,
        status: post.post_status === 'publish' ? 'active' : post.post_status === 'draft' ? 'draft' : 'paused',
        theme,
        headline: clean(post.post_title) || 'A little treat from Profuse',
        body: stripHtml(post.post_content).slice(0, 500),
        ctaLabel: 'Shop now',
        ctaUrl: '/shop',
        trigger,
        delaySeconds: trigger === 'delay' ? 5 : 0,
        scrollPercent: trigger === 'scroll' ? 50 : 0,
        frequency: 'once-session',
        pages: [],
        impressions: 0,
        clicks: 0,
        legacyContent: String(post.post_content || '').slice(0, 4000),
        legacySettings: settings ? JSON.stringify(settings).slice(0, 4000) : '',
        source: 'wordpress-popup-maker',
        createdAt: toIso(post.post_date),
        updatedAt: new Date().toISOString(),
      },
    };
  });

  // ─── Marketing subscribers ───────────────────────────────────────────
  const subscriberDocs = subscribers.map((subscriber) => {
    const email = clean(subscriber.email).toLowerCase();
    const rawStatus = Number(subscriber.status);
    return {
      collection: 'subscribers',
      id: emailId(email),
      data: {
        email,
        firstName: clean(subscriber.first_name),
        lastName: clean(subscriber.last_name),
        status: rawStatus === 1 ? 'subscribed' : rawStatus === 0 ? 'unconfirmed' : rawStatus === -1 ? 'unsubscribed' : 'other',
        wpStatus: rawStatus,
        source: clean(subscriber.source) || 'mailpoet',
        subscribedAt: toIso(subscriber.created_at),
        lastEngagementAt: toIso(subscriber.last_engagement_at),
        wpUserId: subscriber.wp_user_id ? String(subscriber.wp_user_id) : '',
        updatedAt: new Date().toISOString(),
      },
    };
  });

  const groups: Record<string, { collection: string; id: string; data: AnyRecord }[]> = {
    affiliates: affiliateDocs,
    affiliate_sales: saleDocs,
    affiliate_clicks: clickDocs,
    affiliate_payouts: payoutDocs,
    orders: orderDocs,
    customers: customerDocs,
    coupons: couponDocs,
    popups: popupDocs,
    subscribers: subscriberDocs,
  };

  const privateDir = resolve(ROOT, 'migration', 'private');
  mkdirSync(privateDir, { recursive: true });
  for (const [name, docs] of Object.entries(groups)) {
    writeFileSync(resolve(privateDir, `${name}.json`), JSON.stringify(docs.map((doc) => doc.data), null, 2));
    console.log(`${name}: ${docs.length}`);
  }
  console.log('JSON written to migration/private/ (gitignored).');

  if (WRITE) {
    const all = Object.values(groups).flat();
    console.log(`Importing ${all.length} documents into Firestore…`);
    await commitWrites(all);
    console.log('Import complete.');
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
