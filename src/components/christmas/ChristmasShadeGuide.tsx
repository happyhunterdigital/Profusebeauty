// File: src/components/christmas/ChristmasShadeGuide.tsx
import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { STORE_PHONE_DISPLAY, whatsappLink } from '../../data/christmas';

export default function ChristmasShadeGuide() {
  return (
    <section
      id="shades"
      className="relative overflow-hidden border-y border-[#D4AF37]/15 bg-[#0B0B0D] py-16 sm:py-20"
      aria-label="Shade advisor"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-[#D4AF37]/10 blur-[120px]"
      />

      <div className="relative mx-auto max-w-3xl px-5 text-center sm:px-8">
        <span className="font-inter text-[10px] font-bold uppercase tracking-[0.3em] text-[#D4AF37]">
          Shade Help
        </span>
        <h2 className="mt-3 font-serif text-[clamp(1.9rem,4.6vw,3rem)] font-semibold leading-tight text-[#F3E5AB]">
          Not sure about your shade?
        </h2>
        <p className="mx-auto mt-4 max-w-md font-inter text-sm leading-relaxed text-[#F3E5AB]/60">
          Send us a selfie in natural light on WhatsApp and a shade advisor will match you
          personally before you order.
        </p>

        <a
          href={whatsappLink(
            "Hi Profuse Beauty! I'm shopping the Christmas combos and I'd love a shade match. Could you advise me?",
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="mx-auto mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-7 py-3.5 font-inter text-[11px] font-black uppercase tracking-[0.16em] text-[#04150b] shadow-[0_14px_40px_-16px_rgba(37,211,102,0.8)] transition-transform hover:-translate-y-0.5 sm:w-auto"
        >
          <MessageCircle className="h-4 w-4" />
          Ask a shade advisor
          <ArrowUpRight className="h-4 w-4" />
        </a>

        <p className="mt-4 font-inter text-[10px] uppercase tracking-[0.18em] text-[#F3E5AB]/40">
          WhatsApp {STORE_PHONE_DISPLAY}
        </p>
      </div>
    </section>
  );
}
