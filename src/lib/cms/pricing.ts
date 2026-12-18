import type { BogoRule, ComboItem, ComboOffer } from './types';

export interface PricedLine {
  productId: string;
  price: number;
  qty: number;
  category?: string;
}

export interface BogoResult {
  discount: number;
  rewardUnits: number;
  appliedRules: { ruleId: string; ruleName: string; rewardUnits: number; discount: number }[];
}

function ruleMatches(rule: BogoRule, line: PricedLine): boolean {
  if (rule.status !== 'active') return false;
  switch (rule.scope) {
    case 'selected':
      return rule.productIds.includes(line.productId);
    case 'category':
      return Boolean(rule.category) && line.category === rule.category;
    case 'same-product':
    case 'any-product':
      return true;
    default:
      return false;
  }
}

/**
 * Applies BOGO rules over cart lines.
 *
 * Group model: one group = buyQty paid units + getQty rewarded units. Rewards
 * are valued against the cheapest eligible unit, which is the standard (and
 * most customer-friendly) way to discount "get one free".
 */
export function applyBogoRules(lines: PricedLine[], rules: BogoRule[]): BogoResult {
  const result: BogoResult = { discount: 0, rewardUnits: 0, appliedRules: [] };

  for (const rule of rules) {
    if (rule.status !== 'active') continue;
    const eligible = lines.filter((line) => ruleMatches(rule, line));
    if (!eligible.length) continue;

    const totalUnits = eligible.reduce((sum, line) => sum + line.qty, 0);
    const groupSize = Math.max(1, rule.buyQty) + Math.max(1, rule.getQty);
    const groups = Math.floor(totalUnits / groupSize);
    if (groups <= 0) continue;

    let rewardUnits = groups * Math.max(1, rule.getQty);
    if (rule.maxRewards && rule.maxRewards > 0) {
      rewardUnits = Math.min(rewardUnits, rule.maxRewards);
    }

    // Expand eligible units into a price list, cheapest first, and consume.
    const unitPrices: number[] = [];
    eligible.forEach((line) => {
      for (let i = 0; i < line.qty; i += 1) unitPrices.push(line.price);
    });
    unitPrices.sort((a, b) => a - b);

    const rewardValue = unitPrices
      .slice(0, rewardUnits)
      .reduce((sum, price) => sum + price, 0);
    const discount =
      rule.reward === 'free'
        ? rewardValue
        : rewardValue * (Math.min(100, Math.max(0, rule.rewardPercent ?? 50)) / 100);

    result.discount += discount;
    result.rewardUnits += rewardUnits;
    result.appliedRules.push({
      ruleId: rule.id,
      ruleName: rule.name,
      rewardUnits,
      discount,
    });
  }

  return result;
}

export interface ComboPricing {
  regularPrice: number;
  salePrice: number;
  savings: number;
  savingsPercent: number;
  itemCount: number;
}

/** Auto-calculates the regular and sale price for a combo bundle. */
export function priceCombo(
  items: ComboItem[],
  pricingMode: ComboOffer['pricingMode'],
  opts: { fixedPrice?: number; discountPercent?: number } = {},
): ComboPricing {
  const regularPrice = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const itemCount = items.reduce((sum, item) => sum + item.qty, 0);

  let salePrice = regularPrice;
  if (pricingMode === 'fixed' && typeof opts.fixedPrice === 'number' && opts.fixedPrice > 0) {
    salePrice = opts.fixedPrice;
  } else if (typeof opts.discountPercent === 'number' && opts.discountPercent > 0) {
    salePrice = regularPrice * (1 - Math.min(100, opts.discountPercent) / 100);
  }

  salePrice = Math.max(0, Math.min(salePrice, regularPrice));
  const savings = Math.max(0, regularPrice - salePrice);
  const savingsPercent = regularPrice > 0 ? (savings / regularPrice) * 100 : 0;

  return {
    regularPrice: round2(regularPrice),
    salePrice: round2(salePrice),
    savings: round2(savings),
    savingsPercent: round2(savingsPercent),
    itemCount,
  };
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatZAR(value: number): string {
  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}
