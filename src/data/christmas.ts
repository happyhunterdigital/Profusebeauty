// File: src/data/christmas.ts
// Single source of truth for the December / Christmas campaign landing page.
// Prices, inclusions and shade options live here so the page, the bag and the
// WhatsApp order summary can never drift apart.

export const CHRISTMAS_PATH = '/christmas';
export const CHRISTMAS_BAG_STORAGE_KEY = 'profuse_christmas_bag_v1';

/** Flat delivery fee below the free-delivery threshold (ZAR). */
export const CHRISTMAS_DELIVERY_FEE = 95;
/** Every combo clears this, so the campaign ships free nationwide. */
export const FREE_DELIVERY_THRESHOLD = 500;

/** Store WhatsApp number used across the site (+27 60 101 6673). */
export const STORE_WHATSAPP = '27601016673';
export const STORE_PHONE_DISPLAY = '+27 60 101 6673';
export const STORE_EMAIL = 'info@profusebeauty.co.za';

export const EFT_DETAILS = {
  accountName: 'Profusebeauty (PYT) LTD',
  bank: 'FNB',
  accountNumber: '63019383974',
  branchCode: '210835',
  referencePrefix: 'PB-XMAS',
};

export const CHRISTMAS_HERO = {
  desktop:
    'https://res.cloudinary.com/dafc66cma/image/upload/v1797345991/Profuse_Beauty_Cosmetic_hero_image_n10ghu.jpg',
  mobile:
    'https://res.cloudinary.com/dafc66cma/image/upload/v1797345990/Profuse_Beauty_Cosmetic__mobile_hero_image_ujs6ia.jpg',
};

/** Adds Cloudinary delivery transforms without touching already-optimised URLs. */
export const cld = (url: string, transform = 'q_auto,f_auto') => {
  if (!url || !url.includes('cloudinary.com') || url.includes('/upload/q_auto')) return url;
  return url.replace('/upload/', `/upload/${transform}/`);
};

export interface ChristmasSelector {
  key: string;
  label: string;
  options: string[];
  placeholder?: string;
  helper?: string;
}

export interface ChristmasCombo {
  id: string;
  badge: string;
  name: string;
  shortName: string;
  tagline: string;
  was: number;
  now: number;
  save: number;
  image: string;
  imageAlt: string;
  includes: string[];
  selectors: ChristmasSelector[];
  freeGift?: {
    label: string;
    image: string;
  };
}

// Active HD Liquid Foundation shades, in the order used by the store.
export const FOUNDATION_SHADE_OPTIONS = [
  'Shade 05',
  'Shade 06',
  'Shade 07',
  'Shade 08',
  'Shade 09',
  'Shade 10',
  'Shade 11',
  'Shade 12',
  'Shade 35',
];

export const HIGHLIGHTER_TONE_OPTIONS = ['Champagne Gold', 'Rose Gold', 'Bronze Glow'];

export const CHRISTMAS_COMBOS: ChristmasCombo[] = [
  {
    id: 'xmas-flawless-trio',
    badge: 'Best Seller',
    name: 'The Flawless Foundation Trio',
    shortName: 'Flawless Trio',
    tagline: 'HD Liquid Foundation + Waterproof Makeup Remover + a FREE foundation brush.',
    was: 700,
    now: 550,
    save: 150,
    image:
      'https://res.cloudinary.com/dafc66cma/image/upload/v1797348510/Profuse_Beauty__HD_Liquid_Foundation__and_makeup_remover_Plus_Free_Brush_kp3rbf.jpg',
    imageAlt:
      'Profuse Beauty HD Liquid Foundation and waterproof makeup remover with a free foundation brush',
    includes: [
      '1x HD Liquid Foundation 30ml — camera-ready, long-wear coverage',
      '1x Waterproof Makeup Remover — melts off long-wear makeup',
      'FREE duo-fibre foundation brush — professional-grade softness',
    ],
    selectors: [
      {
        key: 'foundation',
        label: 'Choose your foundation shade',
        options: FOUNDATION_SHADE_OPTIONS,
        placeholder: 'Choose a shade',
        helper: 'Not sure? Our Shade Advisor will match you on WhatsApp.',
      },
    ],
    freeGift: {
      label: 'FREE duo-fibre brush',
      image:
        'https://res.cloudinary.com/dafc66cma/image/upload/v1783184286/PB_Makeup_brush_by_User_Generated_Content_bl1edh.jpg',
    },
  },
  {
    id: 'xmas-foundation-duo',
    badge: 'Mix & Match',
    name: 'The Two-Shade Foundation Duo',
    shortName: 'Foundation Duo',
    tagline: 'Two HD Liquid Foundations — mix shades, contour, or gift the second bottle.',
    was: 750,
    now: 640,
    save: 110,
    image:
      'https://res.cloudinary.com/dafc66cma/image/upload/v1797345990/Profuse_Beauty_Two_HD_Liquid_foundation_bottles_on_pedestal__y1czky.jpg',
    imageAlt: 'Two Profuse Beauty HD Liquid Foundation bottles on a black and gold pedestal',
    includes: [
      '2x HD Liquid Foundation 30ml — full coverage, matte finish',
      'Two independent shade picks — one for you, one to gift',
      'Perfect for mixing your own highlight and contour shades',
    ],
    selectors: [
      {
        key: 'foundationOne',
        label: 'First bottle shade',
        options: FOUNDATION_SHADE_OPTIONS,
        placeholder: 'Choose first shade',
      },
      {
        key: 'foundationTwo',
        label: 'Second bottle shade',
        options: FOUNDATION_SHADE_OPTIONS,
        placeholder: 'Choose second shade',
        helper: 'Tip: pick one shade lighter to highlight, one deeper to contour.',
      },
    ],
  },
  {
    id: 'xmas-colour-edit',
    badge: 'Party Season',
    name: 'The Festive Colour Edit',
    shortName: 'Colour Edit',
    tagline: '12-pan eyeshadow palette + intense highlighter for golden-hour glow.',
    was: 670,
    now: 570,
    save: 100,
    image:
      'https://res.cloudinary.com/dafc66cma/image/upload/v1797345990/EyeShadowpalletandPigment_highlight_on_marble_pededal_fhs6rq.jpg',
    imageAlt:
      'Profuse Beauty eyeshadow palette and pigment highlighter on a marble pedestal',
    includes: [
      '1x 12-pan eyeshadow palette — mattes, shimmers and glitters',
      '1x Intense Highlighter with SPF 25 — velvet matte, full coverage',
      'Waterproof, highly pigmented formulas made for long December nights',
    ],
    selectors: [
      {
        key: 'highlighter',
        label: 'Choose your highlighter tone',
        options: HIGHLIGHTER_TONE_OPTIONS,
        placeholder: 'Choose a tone',
        helper: 'Champagne suits golden undertones, rose suits cool, bronze suits deep.',
      },
    ],
  },
];

/** One line in the Christmas bag. Identical combo + identical shades merge. */
export interface ChristmasBagLine {
  key: string;
  comboId: string;
  name: string;
  image: string;
  price: number;
  qty: number;
  selections: Record<string, string>;
  selectorLabels: Record<string, string>;
}

export interface ShadeGuideEntry {
  id: string;
  name: string;
  hex: string;
  shades: string[];
  undertone: string;
  description: string;
}

export const SHADE_GUIDE: ShadeGuideEntry[] = [
  {
    id: 'warm-honey',
    name: 'Warm Honey',
    hex: '#E8C9A0',
    shades: ['05', '06'],
    undertone: 'Golden · warm',
    description:
      'Fair to light skin with a sun-warmed golden undertone. Shade 05 for the fairest, 06 for a touch more depth.',
  },
  {
    id: 'golden-caramel',
    name: 'Golden Caramel',
    hex: '#D1A97A',
    shades: ['07', '08'],
    undertone: 'Caramel · golden-neutral',
    description:
      'Light-to-medium skin with a caramel, golden-neutral undertone. Shade 07 sits neutral, 08 leans slightly warm.',
  },
  {
    id: 'rich-amber',
    name: 'Rich Amber',
    hex: '#B3835A',
    shades: ['09', '10'],
    undertone: 'Amber · warm',
    description:
      'Medium skin with a rich amber, red-gold undertone. Shade 09 is your everyday match, 10 adds warmth for summer.',
  },
  {
    id: 'deep-mahogany',
    name: 'Deep Mahogany',
    hex: '#8C5F3F',
    shades: ['11', '12'],
    undertone: 'Mahogany · warm',
    description:
      'Medium-deep skin with a warm mahogany, red-brown undertone. Shade 11 for a soft finish, 12 for a deeper statement.',
  },
  {
    id: 'espresso-rich',
    name: 'Espresso Rich',
    hex: '#5C3A25',
    shades: ['35'],
    undertone: 'Espresso · deep neutral',
    description:
      'Deep skin with a rich espresso, neutral-cool undertone. Shade 35 gives full, even coverage without ashiness.',
  },
];

/** Builds a wa.me link with a pre-filled message. */
export const whatsappLink = (message: string) =>
  `https://wa.me/${STORE_WHATSAPP}?text=${encodeURIComponent(message)}`;

/** Formats a number as South African Rand, e.g. R550.00. */
export const rand = (value: number) =>
  `R${value.toLocaleString('en-ZA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const comboSelectionSummary = (
  combo: ChristmasCombo,
  selections: Record<string, string>,
) => combo.selectors.map((s) => `${s.label}: ${selections[s.key] || '—'}`).join(' · ');
