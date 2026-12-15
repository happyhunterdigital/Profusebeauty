// File: src/components/christmas/ChristmasShadeGuide.tsx
import { ArrowUpRight, MessageCircle } from 'lucide-react';
import {
  FOUNDATION_SHADE_OPTIONS,
  STORE_PHONE_DISPLAY,
  whatsappLink,
} from '../../data/christmas';

// Light to deep foundation range, shown as one continuous strip.
const FOUNDATION_RANGE_HEX: Record<string, string> = {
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
  return (
    <section
      id="shades"
      className="relative overflow-hidden border-y border-[#D4AF37]/15 bg-[#0B0B0D] py-16 sm:py-20"
      aria-label="Shade guide"
    >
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
            hand. See the full range below, or ask a human: our Shade Advisor replies on WhatsApp.
          </p>
        </div>

        <div
          role="img"
          aria-label="Full foundation shade range, from lightest to deepest"
          className="mx-auto mt-9 flex h-9 max-w-3xl overflow-hidden rounded-full border border-[#D4AF37]/25 sm:h-10"
        >
          {FOUNDATION_SHADE_OPTIONS.map((shade) => (
            <div
              key={shade}
              aria-hidden="true"
              className="h-full flex-1"
              style={{ backgroundColor: FOUNDATION_RANGE_HEX[shade] }}
            />
          ))}
        </div>

        <div className="mt-8 text-center">
          <a
            href={whatsappLink(
              "Hi Profuse Beauty! I'm shopping the Christmas combos and I'd love a shade match. Could you advise me?",
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-7 py-3.5 font-inter text-[11px] font-black uppercase tracking-[0.16em] text-[#04150b] shadow-[0_14px_40px_-16px_rgba(37,211,102,0.8)] transition-transform hover:-translate-y-0.5 sm:w-auto"
          >
            <MessageCircle className="h-4 w-4" />
            Ask a shade advisor
            <ArrowUpRight className="h-4 w-4" />
          </a>
          <p className="mt-4 font-inter text-[10px] uppercase tracking-[0.18em] text-[#F3E5AB]/40">
            WhatsApp {STORE_PHONE_DISPLAY}
          </p>
        </div>
      </div>
    </section>
  );
}
