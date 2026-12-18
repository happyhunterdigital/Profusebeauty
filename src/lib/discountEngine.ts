import { CartItem } from '../types';
import type { BogoRule } from './cms/types';
import { applyBogoRules } from './cms/pricing';

export interface DiscountResult {
  discountedCart: (CartItem & { 
    originalItemTotal: number;
    discountedItemTotal: number;
    isBogoApplied: boolean;
  })[];
  subtotal: number;
  promoDiscount: number;
  bogoDiscount: number;
  affiliateDiscount: number;
  appliedAffiliateCode: string | null;
  totalDiscount: number;
  finalTotal: number;
}

const VALID_PROMOS: Record<string, number> = {
  'PROFUSE10': 0.10, // 10% off
  'AFFILIATE20': 0.20, // 20% off
};

export function calculateCartTotals(
  cart: CartItem[],
  promoCode: string = '',
  bogoRules: BogoRule[] = [],
): DiscountResult {
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  // BOGO: use the managed promotion rules when available, otherwise fall back
  // to the legacy "every 2nd identical item is free" behaviour.
  let bogoDiscount = 0;
  if (bogoRules.length > 0) {
    const result = applyBogoRules(
      cart.map(item => ({
        productId: item.id,
        price: item.price,
        qty: item.qty,
        category: item.category,
      })),
      bogoRules,
    );
    bogoDiscount = Math.min(result.discount, subtotal);
  } else {
    cart.forEach(item => {
      bogoDiscount += Math.floor(item.qty / 2) * item.price;
    });
  }

  const discountFactor = subtotal > 0 ? (subtotal - bogoDiscount) / subtotal : 1;
  const discountedCart = cart.map(item => {
    const originalItemTotal = item.price * item.qty;
    const discountedItemTotal = originalItemTotal * discountFactor;
    return {
      ...item,
      originalItemTotal,
      discountedItemTotal,
      isBogoApplied: bogoDiscount > 0,
    };
  });

  // Apply Promo Code (Percentage Off) to the remaining balance AFTER Bogo
  let promoDiscount = 0;
  let affiliateDiscount = 0;
  let appliedAffiliateCode = null;
  const balanceAfterBogo = subtotal - bogoDiscount;
  
  const normalizedCode = promoCode.trim().toUpperCase();
  if (VALID_PROMOS[normalizedCode]) {
    promoDiscount = balanceAfterBogo * VALID_PROMOS[normalizedCode];
  }

  // Affiliate Logic: Check localStorage for active referral
  try {
    const affiliateData = localStorage.getItem('profuse_beauty_affiliate_ref');
    if (affiliateData) {
      const parsed = JSON.parse(affiliateData);
      if (parsed.expires > Date.now()) {
        // Apply a 10% affiliate discount to the remaining balance
        const balanceAfterPromo = balanceAfterBogo - promoDiscount;
        affiliateDiscount = balanceAfterPromo * 0.10; // 10% off
        appliedAffiliateCode = parsed.code;
      } else {
        localStorage.removeItem('profuse_beauty_affiliate_ref');
      }
    }
  } catch (e) {
    console.warn("Could not read affiliate data", e);
  }

  const totalDiscount = bogoDiscount + promoDiscount + affiliateDiscount;
  const finalTotal = subtotal - totalDiscount;

  return {
    discountedCart,
    subtotal,
    promoDiscount,
    bogoDiscount,
    affiliateDiscount,
    appliedAffiliateCode,
    totalDiscount,
    finalTotal
  };
}
