// File: src/components/christmas/ChristmasShadeGuide.tsx
import React, { useState } from 'react';
import { ArrowUpRight, MessageCircle, Sparkles } from 'lucide-react';
import {
  FOUNDATION_SHADE_OPTIONS,
  SHADE_GUIDE,
  whatsappLink,
} from '../../data/christmas';

const FOUNDATION_HEX: Record<string, string> = {
  'Shade 05': '#E8C9A0',
  'Shade 06': '#DDBB8E',
  'Shade 07': '#D1A97A',
  'Shade 08': '#C3966A',
  'Shade 09': '#B3835A',
  'Shade 10': '#A0714C',
  'Shade 11': '#8C5F3F',
  'Shade 12': '#754C32',
  'Shade 35': '#5C3A25',
};

export default function ChristmasShadeGuide() {
  const [activeId, setActiveId] = useState(SHADE_GUIDE[1].id);
  const active = SHADE_GUIDE.find((entry) => entry.id === activeId) ?? SHADE_GUIDE[0];

  return (
    <section id="shades" className="relative overflow-hidden border-y border-[#D4AF37]/15 bg-[#0B0B0D] py-16 sm:py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-[#D4AF37]/10 blur-[120px]"
      />

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="font-inter text-[10px] font-bold uppercase tracking-[0.3em] text-[#D4AF37]">
            The Shade Guide
          </span>
          <h2 className="mt-3 font-serif text-[clamp(1.9rem,4.6vw,3rem)] font-semibold leading-tight text-[#F3E5AB]">
            Find your shade. <span className="italic text-[#D4AF37]">Without the guesswork.</span>
          </h2>
          <p className="mt-4 font-inter text-sm leading-relaxed text-[#F3E5AB]/60">
            Live virtual try-on is paused for the holidays, so we mapped our golden undertones by
            hand. Match your undertone below, note your shade number, or ask a human — our Shade
            Advisor replies on WhatsApp.
          </p>
        </div>

        {/* Continuous shade strip */}
        <div className="mx-auto mt-9 flex max-w-3xl overflow-hidden rounded-full border border-[#D4AF37]/25">
          {FOUNDATION_SHADE_OPTIONS.map((shade) => (
            <div
              key={shade}
              className="group relative h-9 flex-1"
              style={{ backgroundColor: FOUNDATION_HEX[shade] }}
              title={shade}
            >
              <span className="absolute inset-0 flex items-center justify-center font-inter text-[8px] font-bold uppercase tracking-wider text-[#08080A]/60 opacity-0 transition-opacity group-hover:opacity-100">
                {shade.replace('Shade ', '')}
              </span>
            </div>
          ))}
        </div>

        {/* Undertone cards */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {SHADE_GUIDE.map((entry) => {
            const isActive = entry.id === activeId;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => setActiveId(entry.id)}
                aria-pressed={isActive}
                className={`group flex flex-col items-center rounded-2xl border p-4 text-center transition-all ${
                  isActive
                    ? 'border-[#D4AF37] bg-[#D4AF37]/10 shadow-[0_18px_45px_-25px_rgba(212,175,55,0.7)]'
                    : 'border-[#D4AF37]/15 bg-[#121215] hover:border-[#D4AF37]/40'
                }`}
              >
                <span
                  className={`relative block h-14 w-14 rounded-full ring-1 ring-inset ring-black/20 transition-transform group-hover:scale-105 ${
                    isActive ? 'ring-2 ring-[#F3E5AB]/60' : ''
                  }`}
                  style={{
                    background: `radial-gradient(circle at 32% 28%, #ffffff33, transparent 45%), ${entry.hex}`,
                  }}
                >
                  <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border border-[#D4AF37]/50 bg-[#08080A]">
                    <Sparkles className="h-2.5 w-2.5 text-[#D4AF37]" />
                  </span>
                </span>
                <span className="mt-3 font-serif text-sm font-semibold leading-tight text-[#F3E5AB]">
                  {entry.name}
                </span>
                <span className="mt-1 font-inter text-[8px] uppercase tracking-[0.14em] text-[#D4AF37]/80">
                  {entry.undertone}
                </span>
                <span className="mt-2 rounded-full border border-[#D4AF37]/20 px-2 py-0.5 font-inter text-[8px] uppercase tracking-wider text-[#F3E5AB]/50">
                  {entry.shades.join(' · ')}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active undertone detail + WhatsApp advisor */}
        <div className="mt-8 grid gap-5 rounded-3xl border border-[#D4AF37]/20 bg-[#121215] p-6 sm:p-8 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div className="flex items-start gap-4">
            <span
              className="mt-1 h-14 w-14 shrink-0 rounded-full ring-1 ring-inset ring-black/20"
              style={{
                background: `radial-gradient(circle at 32% 28%, #ffffff33, transparent 45%), ${active.hex}`,
              }}
            />
            <div>
              <p className="font-inter text-[9px] uppercase tracking-[0.24em] text-[#D4AF37]">
                {active.undertone}
              </p>
              <h3 className="mt-1 font-serif text-xl text-[#F3E5AB]">
                {active.name} · Shade {active.shades.join(' or ')}
              </h3>
              <p className="mt-2 font-inter text-xs leading-relaxed text-[#F3E5AB]/60">
                {active.description}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#0B0B0D] p-4">
            <p className="font-inter text-[10px] leading-relaxed text-[#F3E5AB]/60">
              Still between two shades? Send us a selfie in natural light and we will match you
              personally.
            </p>
            <a
              href={whatsappLink(
                `Hi Profuse Beauty! I'm shopping the Christmas combos and I'd love a shade match. I think I'm ${active.name} (${active.undertone}). Could you advise between Shade ${active.shades.join(
                  ' and ',
                )}?`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 font-inter text-[10px] font-black uppercase tracking-[0.14em] text-[#04150b] transition-transform hover:-translate-y-0.5"
            >
              <MessageCircle className="h-4 w-4" />
              Ask a Shade Advisor
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <p className="mt-2 text-center font-inter text-[8px] uppercase tracking-[0.14em] text-[#F3E5AB]/35">
              Typically replies within the hour
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
