// File: src/components/christmas/ChristmasComboCard.tsx
import React, { useMemo, useState } from 'react';
import { Check, Gift, MessageCircle, ShieldCheck, ShoppingBag, Sparkles } from 'lucide-react';
import {
  ChristmasCombo,
  cld,
  rand,
  whatsappLink,
} from '../../data/christmas';

interface ChristmasComboCardProps {
  combo: ChristmasCombo;
  onAdd: (combo: ChristmasCombo, selections: Record<string, string>) => void;
}

export default function ChristmasComboCard({ combo, onAdd }: ChristmasComboCardProps) {
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [justAdded, setJustAdded] = useState(false);

  const isComplete = useMemo(
    () => combo.selectors.every((selector) => Boolean(selections[selector.key])),
    [combo.selectors, selections],
  );

  const handleSelect = (key: string, value: string) => {
    setSelections((prev) => ({ ...prev, [key]: value }));
  };

  const handleAdd = () => {
    if (!isComplete) return;
    onAdd(combo, selections);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 2200);
  };

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-[#D4AF37]/25 bg-[#121215] shadow-[0_25px_70px_-40px_rgba(0,0,0,0.95)] transition-colors duration-300 hover:border-[#D4AF37]/55">
      {/* Product photography */}
      <div className="relative overflow-hidden">
        <div className="aspect-[4/5] w-full overflow-hidden bg-[#0B0B0D]">
          <img
            src={cld(combo.image, 'q_auto,f_auto,w_820')}
            alt={combo.imageAlt}
            loading="lazy"
            decoding="async"
            width={820}
            height={1025}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
          />
        </div>

        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#F3E5AB] to-[#D4AF37] px-3 py-1.5 font-inter text-[9px] font-black uppercase tracking-[0.16em] text-[#08080A] shadow-lg">
            <Sparkles className="h-3 w-3" />
            {combo.badge}
          </span>
          <span className="rounded-full border border-[#D4AF37]/40 bg-[#08080A]/75 px-3 py-1.5 font-inter text-[9px] font-bold uppercase tracking-[0.14em] text-[#F3E5AB] backdrop-blur-md">
            Save {rand(combo.save)}
          </span>
        </div>

        {combo.freeGift && (
          <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2.5 rounded-2xl border border-[#D4AF37]/45 bg-[#08080A]/80 p-2.5 backdrop-blur-md">
            <img
              src={cld(combo.freeGift.image, 'q_auto,f_auto,w_140')}
              alt={combo.freeGift.label}
              loading="lazy"
              decoding="async"
              className="h-11 w-11 shrink-0 rounded-full border border-[#D4AF37]/50 object-cover"
            />
            <div className="text-left">
              <p className="font-inter text-[8px] uppercase tracking-[0.2em] text-[#D4AF37]">
                Included free
              </p>
              <p className="font-serif text-sm leading-tight text-[#F3E5AB]">
                {combo.freeGift.label}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Details */}
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="font-inter text-[9px] uppercase tracking-[0.24em] text-[#D4AF37]/70">
          Christmas Combo
        </p>
        <h3 className="mt-1.5 min-h-[3.6rem] font-serif text-[1.55rem] font-semibold leading-tight text-[#F3E5AB]">
          {combo.name}
        </h3>
        <p className="mt-2 font-inter text-xs leading-relaxed text-[#F3E5AB]/60">
          {combo.tagline}
        </p>

        <div className="mt-4 flex items-end gap-3">
          <span className="font-serif text-[2rem] font-bold leading-none text-[#D4AF37]">
            {rand(combo.now)}
          </span>
          <span className="pb-1 font-inter text-sm text-[#F3E5AB]/40 line-through">
            {rand(combo.was)}
          </span>
        </div>
        <p className="mt-1 inline-flex items-center gap-1.5 font-inter text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-300/80">
          <ShieldCheck className="h-3.5 w-3.5" /> You save {rand(combo.save)}
        </p>

        <ul className="mt-5 space-y-2.5 border-t border-[#D4AF37]/15 pt-5">
          {combo.includes.map((line) => (
            <li key={line} className="flex items-start gap-2.5">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
              <span className="font-inter text-[11px] leading-relaxed text-[#F3E5AB]/75">
                {line}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-5 space-y-3">
          {combo.selectors.map((selector) => (
            <label key={selector.key} className="block text-left">
              <span className="mb-1.5 block font-inter text-[9px] font-bold uppercase tracking-[0.18em] text-[#F3E5AB]/55">
                {selector.label}
              </span>
              <div className="relative">
                <select
                  value={selections[selector.key] || ''}
                  onChange={(event) => handleSelect(selector.key, event.target.value)}
                  className="w-full appearance-none rounded-xl border border-[#D4AF37]/30 bg-[#0B0B0D] px-4 py-3 pr-10 font-inter text-xs text-[#F3E5AB] outline-none transition-colors focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37]/40"
                >
                  <option value="" disabled>
                    {selector.placeholder || 'Choose an option'}
                  </option>
                  {selector.options.map((option) => (
                    <option key={option} value={option} className="bg-[#0B0B0D]">
                      {option}
                    </option>
                  ))}
                </select>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D4AF37]"
                >
                  <path d="M5 7.5 10 12.5 15 7.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              {selector.helper && (
                <span className="mt-1 block font-inter text-[9px] leading-snug text-[#F3E5AB]/35">
                  {selector.helper}
                </span>
              )}
            </label>
          ))}
        </div>

        {combo.showShadeAdvisorButton && (
          <div className="mt-4">
            <a
              href={whatsappLink(
                "Hi Profuse Beauty! I'm shopping The Festive Colour Edit and I'd love help choosing the right highlighter tone. Could you advise me?",
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#25D366]/45 bg-[#25D366]/10 px-4 py-3 font-inter text-[10px] font-black uppercase tracking-[0.16em] text-[#25D366] transition-colors hover:bg-[#25D366]/20"
            >
              <MessageCircle className="h-4 w-4" />
              Ask a shade advisor
            </a>
            <p className="mt-1.5 font-inter text-[9px] leading-snug text-[#F3E5AB]/35">
              Not sure about the highlighter tone? Chat to us first. You can still add the combo
              straight away.
            </p>
          </div>
        )}

        <div className="mt-auto pt-5">
          <button
            type="button"
            onClick={handleAdd}
            disabled={!isComplete}
            aria-disabled={!isComplete}
            data-analytics-id={`xmas-add-${combo.id}`}
            className={`flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 font-inter text-[11px] font-black uppercase tracking-[0.16em] transition-all ${
              isComplete
                ? justAdded
                  ? 'bg-emerald-400 text-[#08080A]'
                  : 'bg-gradient-to-r from-[#D4AF37] to-[#F3E5AB] text-[#08080A] hover:shadow-[0_14px_35px_-14px_rgba(212,175,55,0.85)] active:scale-[0.99]'
                : 'cursor-not-allowed border border-[#D4AF37]/20 bg-[#0B0B0D] text-[#F3E5AB]/35'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-4 w-4" /> Added to bag
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" /> Add to Bag · {rand(combo.now)}
              </>
            )}
          </button>
          <p className="mt-2.5 flex items-center justify-center gap-1.5 text-center font-inter text-[9px] uppercase tracking-[0.14em] text-[#F3E5AB]/35">
            <Gift className="h-3 w-3" /> Gift-ready Black &amp; Gold packaging
          </p>
        </div>
      </div>
    </article>
  );
}
