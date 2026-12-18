// Headless CMS domain model.
// Every entity is stored as one Firestore document; the public site reads the
// same collections through the Firebase SDK, so the CMS is headless by design.

export type PublishStatus = 'draft' | 'published' | 'archived';
export type ActiveStatus = 'active' | 'paused' | 'draft';

export const CMS_COLLECTIONS = {
  testimonials: 'testimonials',
  googleReviews: 'google_reviews',
  media: 'media',
  pages: 'pages',
  popups: 'popups',
  emailCampaigns: 'email_campaigns',
  coupons: 'coupons',
  bogoRules: 'bogo_rules',
  combos: 'combo_offers',
  giveaways: 'giveaways',
  giveawayEntries: 'giveaway_entries',
  variations: 'product_variations',
  affiliates: 'affiliates',
  settings: 'cms_settings',
  orders: 'orders',
  products: 'products',
  blogPosts: 'blog_posts',
} as const;

// ─── Testimonials ────────────────────────────────────────────────────────────

export type TestimonialSource = 'customer' | 'google' | 'imported' | 'workshop';

export interface CmsTestimonial {
  id: string;
  author: string;
  role?: string;
  rating: number;
  quote: string;
  avatarUrl?: string;
  source: TestimonialSource;
  productId?: string;
  status: PublishStatus;
  featured?: boolean;
  likes: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface GoogleReview {
  id: string;
  authorName: string;
  rating: number;
  text: string;
  relativeTime?: string;
  profilePhotoUrl?: string;
  syncedAt?: string;
}

// ─── Media library ───────────────────────────────────────────────────────────

export interface MediaAsset {
  id: string;
  name: string;
  url: string;
  storagePath?: string;
  contentType?: string;
  size?: number;
  alt?: string;
  folder?: string;
  createdAt?: string;
  updatedAt?: string;
}

// ─── Pages ───────────────────────────────────────────────────────────────────

export type PageBlockType =
  | 'heading'
  | 'paragraph'
  | 'image'
  | 'cta'
  | 'video'
  | 'html'
  | 'divider'
  | 'testimonials';

export interface PageBlock {
  id: string;
  type: PageBlockType;
  text?: string;
  imageUrl?: string;
  caption?: string;
  href?: string;
  buttonLabel?: string;
  html?: string;
}

export interface CmsPage {
  id: string;
  title: string;
  slug: string;
  status: PublishStatus;
  heroImage?: string;
  excerpt?: string;
  blocks: PageBlock[];
  seoTitle?: string;
  seoDescription?: string;
  createdAt?: string;
  updatedAt?: string;
}

// ─── Popups ──────────────────────────────────────────────────────────────────

export type PopupTheme = 'midnight-gold' | 'ivory-editorial' | 'blush' | 'minimal';
export type PopupTrigger = 'on-load' | 'delay' | 'exit-intent' | 'scroll';
export type PopupFrequency = 'once-session' | 'once-day' | 'once-week' | 'always';
export type PopupTemplate = 'default' | 'christmas-edit';

export interface PopupProductLine {
  name: string;
  was?: string;
  price: string;
}

export interface CmsPopup {
  id: string;
  name: string;
  status: ActiveStatus;
  template?: PopupTemplate;
  theme: PopupTheme;
  headline: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  imageUrl?: string;
  logoUrl?: string;
  note?: string;
  items?: PopupProductLine[];
  trigger: PopupTrigger;
  delaySeconds?: number;
  scrollPercent?: number;
  frequency: PopupFrequency;
  pages: string[]; // empty = every page
  impressions?: number;
  clicks?: number;
  createdAt?: string;
  updatedAt?: string;
}

// ─── Email builder ──────────────────────────────────────────────────────────

export type EmailBlockType =
  | 'header'
  | 'text'
  | 'image'
  | 'button'
  | 'divider'
  | 'product'
  | 'footer'
  | 'spacer';

export interface EmailBlock {
  id: string;
  type: EmailBlockType;
  text?: string;
  imageUrl?: string;
  href?: string;
  buttonLabel?: string;
  productId?: string;
  align?: 'left' | 'center' | 'right';
}

export interface EmailCampaign {
  id: string;
  name: string;
  subject: string;
  preheader?: string;
  audience: string;
  status: 'draft' | 'scheduled' | 'sent';
  scheduledAt?: string;
  sentAt?: string;
  blocks: EmailBlock[];
  createdAt?: string;
  updatedAt?: string;
}

// ─── Coupons ────────────────────────────────────────────────────────────────

export type CouponType = 'percent' | 'fixed' | 'bogo' | 'free-shipping';

export interface Coupon {
  id: string;
  code: string;
  type: CouponType;
  value: number;
  minSpend?: number;
  usageLimit?: number;
  used?: number;
  expiresAt?: string;
  status: 'active' | 'expired' | 'disabled';
  appliesTo?: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

// ─── BOGO / promotions ──────────────────────────────────────────────────────

export type BogoScope = 'same-product' | 'any-product' | 'category' | 'selected';
export type BogoReward = 'free' | 'percent';

export interface BogoRule {
  id: string;
  name: string;
  status: 'active' | 'paused';
  buyQty: number;
  getQty: number;
  reward: BogoReward;
  rewardPercent?: number;
  scope: BogoScope;
  category?: string;
  productIds: string[];
  maxRewards?: number;
  startsAt?: string;
  endsAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

// ─── Combo offers ──────────────────────────────────────────────────────────

export interface ComboItem {
  id: string;
  productId: string;
  variationId?: string;
  name: string;
  image?: string;
  price: number;
  qty: number;
}

export interface ComboOffer {
  id: string;
  name: string;
  slug: string;
  status: 'active' | 'draft';
  items: ComboItem[];
  pricingMode: 'auto' | 'fixed';
  fixedPrice?: number;
  discountPercent?: number;
  badge?: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

// ─── Giveaways ─────────────────────────────────────────────────────────────

export interface Giveaway {
  id: string;
  title: string;
  prize: string;
  description?: string;
  status: 'draft' | 'live' | 'drawn';
  entries: number;
  startsAt?: string;
  endsAt?: string;
  winnerEmail?: string;
  winnerName?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface GiveawayEntry {
  id: string;
  giveawayId: string;
  name: string;
  email: string;
  source?: string;
  createdAt?: string;
}

// ─── Product variations ───────────────────────────────────────────────────

export interface ProductVariation {
  id: string;
  productId: string;
  productName?: string;
  name: string;
  sku?: string;
  price: number;
  stock: number;
  image?: string;
  attributes?: Record<string, string>;
  createdAt?: string;
  updatedAt?: string;
}

// ─── Store settings ────────────────────────────────────────────────────────

export interface CmsSettings {
  id: string;
  storeName: string;
  currency: string;
  vatPercent: number;
  freeShippingThreshold: number;
  supportEmail?: string;
  phone?: string;
  address?: string;
  googleMerchantId?: string;
  googleBusinessProfileId?: string;
  googleSiteVerification?: string;
  merchantFeedEnabled?: boolean;
  reviewsSyncEnabled?: boolean;
  affiliateCommissionRate?: number;
  affiliateCookieDays?: number;
  analyticsEnabled?: boolean;
  updatedAt?: string;
}

export const DEFAULT_SETTINGS: CmsSettings = {
  id: 'store',
  storeName: 'Profuse Beauty',
  currency: 'ZAR',
  vatPercent: 15,
  freeShippingThreshold: 750,
  supportEmail: 'info@profusebeauty.co.za',
  phone: '+27 81 235 5910',
  address: 'Pretoria, Gauteng, South Africa',
  merchantFeedEnabled: true,
  reviewsSyncEnabled: true,
  affiliateCommissionRate: 10,
  affiliateCookieDays: 30,
  analyticsEnabled: true,
};

export const POPUP_THEMES: Record<
  PopupTheme,
  { label: string; wrapper: string; headline: string; body: string; button: string }
> = {
  'midnight-gold': {
    label: 'Midnight Gold',
    wrapper: 'bg-[#0A0A0A] text-white border border-[#D4AF37]/40',
    headline: 'font-serif text-white',
    body: 'text-zinc-300',
    button: 'bg-[#D4AF37] text-black hover:bg-[#e5c96a]',
  },
  'ivory-editorial': {
    label: 'Ivory Editorial',
    wrapper: 'bg-[#FDFBF7] text-[#1E1214] border border-[#1E1214]/15',
    headline: 'font-serif text-[#1E1214]',
    body: 'text-zinc-600',
    button: 'bg-[#1E1214] text-[#F3E5AB] hover:bg-black',
  },
  blush: {
    label: 'Blush',
    wrapper: 'bg-[#F7E8E6] text-[#402126] border border-[#C58A99]/40',
    headline: 'font-serif text-[#402126]',
    body: 'text-[#6b4a4f]',
    button: 'bg-[#402126] text-[#F7E8E6] hover:bg-[#5a3037]',
  },
  minimal: {
    label: 'Minimal',
    wrapper: 'bg-white text-zinc-900 border border-zinc-200',
    headline: 'font-semibold text-zinc-900',
    body: 'text-zinc-500',
    button: 'bg-zinc-900 text-white hover:bg-black',
  },
};

export function nowIso(): string {
  return new Date().toISOString();
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}
