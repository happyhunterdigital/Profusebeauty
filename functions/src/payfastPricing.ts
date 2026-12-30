import { HttpsError } from "firebase-functions/v2/https";
import type { Firestore } from "firebase-admin/firestore";

export type OrderChannel = "store" | "christmas";
export type OrderFulfillment = "delivery" | "collection";

export interface PricedOrderItem {
  productId?: string;
  comboId?: string;
  name: string;
  unitPriceCents: number;
  qty: number;
  lineTotalCents: number;
}

export interface PricedOrder {
  currency: "ZAR";
  channel: OrderChannel;
  items: PricedOrderItem[];
  subtotalCents: number;
  discountCents: number;
  deliveryCents: number;
  totalCents: number;
  fulfillment?: OrderFulfillment;
  promoCode?: string;
  affiliateCode?: string;
  orderRef?: string;
}

interface ResolvedProduct {
  name: string;
  unitPriceCents: number;
}

// Mirrors src/lib/discountEngine.ts, src/components/CartDrawer.tsx and src/data/christmas.ts.
const SHIPPING_CENTS = 12000;
const CHRISTMAS_DELIVERY_CENTS = 12000;
const PROMO_RATES: Record<string, number> = {
  PROFUSE10: 0.10,
  AFFILIATE20: 0.20,
};
const AFFILIATE_RATE = 0.10;

const CHRISTMAS_COMBOS: Record<string, ResolvedProduct> = {
  "xmas-flawless-trio": { name: "The Flawless Foundation Trio", unitPriceCents: 55000 },
  "xmas-foundation-duo": { name: "The Two-Shade Foundation Duo", unitPriceCents: 64000 },
  "xmas-colour-edit": { name: "The Festive Colour Edit", unitPriceCents: 57000 },
};

// Client-side product cards with hardcoded IDs/prices that are not seeded to Firestore.
const LEGACY_PRODUCT_PRICES: Record<string, ResolvedProduct> = {
  "sale-default": { name: "HD Liquid Concealer and Contour", unitPriceCents: 24999 },
  "sale-powder": { name: "HD Perfecting powder and Powder brush", unitPriceCents: 25000 },
  "sale-highlighter": { name: "Highlighter and brush", unitPriceCents: 28000 },
  "sale-gloss": { name: "Buy 2 get gloss free", unitPriceCents: 32000 },
  "sale-bogo": { name: "Buy 1 get 1 50% off High Definition Foundation", unitPriceCents: 52500 },
  p2: { name: "Profuse Beauty Lip Glosses", unitPriceCents: 16000 },
  p4: { name: "Matte Lipsticks", unitPriceCents: 18500 },
  p10: { name: "Lip Colour [MK01] (MK Collection)", unitPriceCents: 17000 },
  "foundation-3": { name: "HD Liquid Foundation - Shade 3", unitPriceCents: 37000 },
};

const PRODUCT_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;
const ORDER_REF_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const CODE_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normaliseOptionalCode(value: unknown, field: string): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") {
    throw new HttpsError("invalid-argument", `Invalid ${field}.`);
  }
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (!CODE_PATTERN.test(trimmed)) {
    throw new HttpsError("invalid-argument", `Invalid ${field}.`);
  }
  return trimmed.toUpperCase();
}

async function resolveStoreProduct(
  id: string,
  db: Firestore,
  cache: Map<string, ResolvedProduct>,
): Promise<ResolvedProduct> {
  const cached = cache.get(id);
  if (cached) return cached;

  const snapshot = await db.collection("products").doc(id).get();
  let resolved: ResolvedProduct;

  if (snapshot.exists) {
    const data = snapshot.data() ?? {};
    const name = typeof data.name === "string" ? data.name.trim() : "";
    if (!name) {
      throw new HttpsError("failed-precondition", "Product data is invalid.");
    }
    if (typeof data.price !== "number" || !Number.isFinite(data.price) || data.price < 0) {
      throw new HttpsError("failed-precondition", "Product price is invalid.");
    }
    if (data.inStock === false) {
      throw new HttpsError("failed-precondition", "Product is out of stock.");
    }
    const unitPriceCents = Math.round(data.price * 100);
    if (!Number.isSafeInteger(unitPriceCents) || unitPriceCents < 0) {
      throw new HttpsError("failed-precondition", "Product price is invalid.");
    }
    resolved = { name: name.slice(0, 200), unitPriceCents };
  } else {
    const legacy = LEGACY_PRODUCT_PRICES[id];
    if (!legacy) {
      throw new HttpsError("not-found", "Unknown product.");
    }
    resolved = legacy;
  }

  cache.set(id, resolved);
  return resolved;
}

export async function priceOrderDraft(rawDraft: unknown, db: Firestore): Promise<PricedOrder> {
  if (!isRecord(rawDraft)) {
    throw new HttpsError("invalid-argument", "Order draft is required.");
  }

  const channel = rawDraft.channel;
  if (channel !== "store" && channel !== "christmas") {
    throw new HttpsError("invalid-argument", "Invalid order channel.");
  }

  const rawItems = rawDraft.items;
  if (!Array.isArray(rawItems) || rawItems.length < 1 || rawItems.length > 50) {
    throw new HttpsError("invalid-argument", "Order must contain between 1 and 50 items.");
  }

  let fulfillment: OrderFulfillment | undefined;
  let orderRef: string | undefined;
  if (channel === "store") {
    if (rawDraft.fulfillment !== "delivery" && rawDraft.fulfillment !== "collection") {
      throw new HttpsError("invalid-argument", "Fulfillment method is required.");
    }
    fulfillment = rawDraft.fulfillment;
  } else {
    if (typeof rawDraft.orderRef !== "string" || !ORDER_REF_PATTERN.test(rawDraft.orderRef)) {
      throw new HttpsError("invalid-argument", "A valid order reference is required.");
    }
    orderRef = rawDraft.orderRef;
  }

  const promoCode = normaliseOptionalCode(rawDraft.promoCode, "promo code");
  const affiliateCode = normaliseOptionalCode(rawDraft.affiliateCode, "affiliate code");

  const cache = new Map<string, ResolvedProduct>();
  const items: PricedOrderItem[] = [];
  let subtotalCents = 0;
  let bogoDiscountCents = 0;

  for (const rawItem of rawItems) {
    if (!isRecord(rawItem)) {
      throw new HttpsError("invalid-argument", "Invalid order item.");
    }
    const qty = rawItem.qty;
    if (typeof qty !== "number" || !Number.isInteger(qty) || qty < 1 || qty > 99) {
      throw new HttpsError("invalid-argument", "Invalid item quantity.");
    }

    let resolved: ResolvedProduct;
    let productId: string | undefined;
    let comboId: string | undefined;

    if (channel === "store") {
      if (typeof rawItem.productId !== "string" || !PRODUCT_ID_PATTERN.test(rawItem.productId)) {
        throw new HttpsError("invalid-argument", "Invalid product ID.");
      }
      productId = rawItem.productId;
      resolved = await resolveStoreProduct(productId, db, cache);
    } else {
      if (typeof rawItem.comboId !== "string" || !PRODUCT_ID_PATTERN.test(rawItem.comboId)) {
        throw new HttpsError("invalid-argument", "Invalid combo ID.");
      }
      comboId = rawItem.comboId;
      const combo = CHRISTMAS_COMBOS[comboId];
      if (!combo) {
        throw new HttpsError("invalid-argument", "Unknown Christmas combo.");
      }
      resolved = combo;
    }

    const originalCents = resolved.unitPriceCents * qty;
    if (!Number.isSafeInteger(originalCents)) {
      throw new HttpsError("invalid-argument", "Order total is too large.");
    }
    const freeItems = Math.floor(qty / 2);
    const bogoCents = freeItems * resolved.unitPriceCents;
    if (!Number.isSafeInteger(bogoCents)) {
      throw new HttpsError("invalid-argument", "Order total is too large.");
    }

    subtotalCents += originalCents;
    bogoDiscountCents += bogoCents;
    if (!Number.isSafeInteger(subtotalCents) || !Number.isSafeInteger(bogoDiscountCents)) {
      throw new HttpsError("invalid-argument", "Order total is too large.");
    }

    items.push({
      ...(productId ? { productId } : {}),
      ...(comboId ? { comboId } : {}),
      name: resolved.name,
      unitPriceCents: resolved.unitPriceCents,
      qty,
      lineTotalCents: originalCents - bogoCents,
    });
  }

  const balanceAfterBogo = subtotalCents - bogoDiscountCents;
  const promoRate = promoCode ? PROMO_RATES[promoCode] : undefined;
  const promoDiscountCents =
    promoRate !== undefined ? Math.round(balanceAfterBogo * promoRate) : 0;
  const affiliateDiscountCents = affiliateCode
    ? Math.round((balanceAfterBogo - promoDiscountCents) * AFFILIATE_RATE)
    : 0;

  const discountCents = bogoDiscountCents + promoDiscountCents + affiliateDiscountCents;
  const deliveryCents =
    channel === "christmas"
      ? CHRISTMAS_DELIVERY_CENTS
      : fulfillment === "delivery"
        ? SHIPPING_CENTS
        : 0;
  const totalCents = subtotalCents - discountCents + deliveryCents;

  if (
    !Number.isSafeInteger(discountCents) ||
    !Number.isSafeInteger(totalCents) ||
    totalCents <= 0
  ) {
    throw new HttpsError("invalid-argument", "Order total must be positive.");
  }

  return {
    currency: "ZAR",
    channel,
    items,
    subtotalCents,
    discountCents,
    deliveryCents,
    totalCents,
    ...(fulfillment ? { fulfillment } : {}),
    ...(promoCode ? { promoCode } : {}),
    ...(affiliateCode ? { affiliateCode } : {}),
    ...(orderRef ? { orderRef } : {}),
  };
}

/** Strict Payfast money-string parser: digits with at most two decimal places. */
export function parseMoneyToCents(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(trimmed)) return null;
  const [whole, fraction = ""] = trimmed.split(".");
  const cents = Number(whole) * 100 + Number(`${fraction}00`.slice(0, 2));
  if (!Number.isSafeInteger(cents) || cents < 0) return null;
  return cents;
}

export function formatCents(cents: number): string {
  if (!Number.isSafeInteger(cents) || cents < 0) {
    throw new Error("Invalid cents value");
  }
  const whole = Math.floor(cents / 100);
  const fraction = cents % 100;
  return `${whole}.${String(fraction).padStart(2, "0")}`;
}

/** Parses a stored order total (number in rand) or money string to cents. */
export function parseStoredTotalToCents(value: unknown): number | null {
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 0) return null;
    const cents = Math.round(value * 100);
    return Number.isSafeInteger(cents) && cents >= 0 ? cents : null;
  }
  if (typeof value === "string") {
    return parseMoneyToCents(value);
  }
  return null;
}
