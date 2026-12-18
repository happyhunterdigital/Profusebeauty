import React, { useMemo } from 'react';
import { Layers, Plus } from 'lucide-react';
import { useCollection } from '../../lib/cms/hooks';
import type { ComboOffer } from '../../lib/cms/types';
import { formatZAR, priceCombo } from '../../lib/cms/pricing';
import type { Product } from '../../types';

export default function ComboShowcase({
  isDarkMode,
  onAddToCart,
}: {
  isDarkMode: boolean;
  onAddToCart: (product: Product, shade?: string | null, qty?: number) => void;
}) {
  const { items: combos } = useCollection<ComboOffer>('combo_offers', undefined, 'desc', [
    { field: 'status', op: '==', value: 'active' },
  ]);
  const active = useMemo(() => combos.slice(0, 3), [combos]);

  if (!active.length) return null;

  const textPrimary = isDarkMode ? 'text-white' : 'text-[#1c1917]';
  const textSecondary = isDarkMode ? 'text-zinc-400' : 'text-zinc-600';
  const cardBg = isDarkMode ? 'bg-[#1c1917]' : 'bg-[#f5f5f4]';
  const border = isDarkMode ? 'border-white/5' : 'border-black/5';

  const addCombo = (combo: ComboOffer) => {
    const priced = priceCombo(combo.items, combo.pricingMode, {
      fixedPrice: combo.fixedPrice,
      discountPercent: combo.discountPercent,
    });
    const image = combo.items.find((item) => item.image)?.image;
    const product: Product = {
      id: `combo:${combo.id}`,
      name: combo.name,
      category: 'Combos',
      price: priced.salePrice,
      desc: combo.description || `A curated ${combo.items.length}-piece Profuse set.`,
      swatches: combo.items.map((item) => item.image).filter(Boolean) as string[],
      image,
    };
    onAddToCart(product, null, 1);
  };

  return (
    <section aria-label="Combo offers" className="py-4">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#d4af37]">Curated sets</span>
          <h3 className={`mt-2 font-serif text-3xl font-light ${textPrimary}`}>Combo offers</h3>
        </div>
        <p className={`max-w-sm text-xs leading-relaxed ${textSecondary}`}>
          Bundled by our artists, priced below the sum of their parts.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {active.map((combo) => {
          const priced = priceCombo(combo.items, combo.pricingMode, {
            fixedPrice: combo.fixedPrice,
            discountPercent: combo.discountPercent,
          });
          return (
            <article key={combo.id} className={`${cardBg} border ${border} flex flex-col`}>
              <div className="flex h-40 -space-x-6 overflow-hidden p-5">
                {combo.items.slice(0, 4).map((item, index) => (
                  <div
                    key={item.id}
                    className="h-full flex-1 overflow-hidden rounded-sm border border-black/10 bg-zinc-200"
                    style={{ zIndex: 10 - index }}
                  >
                    {item.image ? (
                      <img src={item.image} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[10px] uppercase tracking-wider text-zinc-400">
                        {item.name.slice(0, 12)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex flex-1 flex-col justify-between p-5 pt-0">
                <div>
                  <div className="flex items-center gap-2">
                    <Layers className="h-3.5 w-3.5 text-[#d4af37]" />
                    <span className="text-[10px] uppercase tracking-widest text-zinc-500">{combo.badge || 'Combo'} · {priced.itemCount} pieces</span>
                  </div>
                  <h4 className={`mt-1 font-serif text-xl ${textPrimary}`}>{combo.name}</h4>
                  <p className={`mt-1 line-clamp-2 text-xs leading-relaxed ${textSecondary}`}>{combo.description || combo.items.map((i) => i.name).join(' · ')}</p>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className={`text-lg font-semibold ${textPrimary}`}>{formatZAR(priced.salePrice)}</span>
                      {priced.savings > 0 && <span className="text-xs text-zinc-500 line-through">{formatZAR(priced.regularPrice)}</span>}
                    </div>
                    {priced.savings > 0 && <span className="text-[10px] uppercase tracking-wider text-[#d4af37]">Save {formatZAR(priced.savings)}</span>}
                  </div>
                  <button
                    onClick={() => addCombo(combo)}
                    className="inline-flex items-center gap-1.5 rounded-sm bg-[#d4af37] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-black hover:bg-[#e2c45c]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
