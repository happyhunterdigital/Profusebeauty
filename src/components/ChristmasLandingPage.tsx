// File: src/components/ChristmasLandingPage.tsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Gift,
  Heart,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { motion } from 'framer-motion';
import Hero from './Hero';
import ChristmasComboCard from './christmas/ChristmasComboCard';
import ChristmasShadeGuide from './christmas/ChristmasShadeGuide';
import ChristmasBagDrawer from './christmas/ChristmasBagDrawer';
import {
  CHRISTMAS_BAG_STORAGE_KEY,
  CHRISTMAS_COMBOS,
  CHRISTMAS_DELIVERY_FEE,
  CHRISTMAS_PATH,
  CHRISTMAS_SOCIAL_IMAGE,
  ChristmasBagLine,
  ChristmasCombo,
  STORE_EMAIL,
  STORE_PHONE_DISPLAY,
  STORE_PHONE_E164,
  cld,
  rand,
  whatsappLink,
} from '../data/christmas';

interface ChristmasLandingPageProps {
  onBackToStore: () => void;
}

const EDITORIAL_IMAGES = [
  {
    src: 'https://res.cloudinary.com/dafc66cma/image/upload/v1785371956/Profuse_Beauty_model_wearing_HD_Liquid_Foundation_Shade_10_2_i5n4xr.jpg',
    caption: 'Shade 10, golden hour',
    note: 'HD Liquid Foundation · full coverage, matte finish',
  },
  {
    src: 'https://res.cloudinary.com/dafc66cma/image/upload/v1783192527/Profuse_Beauty_model_display_Soft-Eyeshadow_pallet1_dhjf8d.jpg',
    caption: 'Party-season pigment',
    note: '12-pan eyeshadow palette · mattes, shimmers, glitters',
  },
  {
    src: 'https://res.cloudinary.com/dafc66cma/image/upload/v1783190975/Profuse_Beauty_model_displaying_Waterproof_Makeup_remover_i4ypge.jpg',
    caption: 'Take it off, gently',
    note: 'Waterproof Makeup Remover · no greasy film',
  },
];

const FAQS = [
  {
    q: 'When will my Christmas order arrive?',
    a: `Orders are packed within 1 to 2 business days and travel nationwide by courier in 2 to 5 business days, with delivery charged at ${rand(CHRISTMAS_DELIVERY_FEE)}. Order early in December to beat the festive rush.`,
  },
  {
    q: 'What if my foundation shade is not quite right?',
    a: 'You have 30 days for a shade swap. Message our Shade Advisor on WhatsApp with a natural-light selfie and we will guide you to the closest match before or after you order.',
  },
  {
    q: 'How can I pay?',
    a: 'Card or Instant EFT through Payfast, a direct FNB EFT, an Ozow link on request, or a WhatsApp order. Every option is confirmed by a real person before dispatch.',
  },
  {
    q: 'Is the packaging gift-ready?',
    a: 'Yes. Every Christmas combo ships in Black & Gold gift-ready packaging, so it goes straight under the tree (or into a stocking) without extra wrapping.',
  },
  {
    q: 'Are the combos limited?',
    a: 'The Christmas Edit is a limited seasonal drop and only available while stock lasts. Once a combo sells out, it will not be restocked at the campaign price.',
  },
];

/**
 * Bags saved while the combo cards still had shade and tone dropdowns carry
 * those selections. The dropdowns have been removed in favour of the shade
 * advisor, so strip every saved selection and merge any lines that now
 * collapse onto the same key.
 */
const REMOVED_SELECTOR_KEYS = ['foundation', 'foundationOne', 'foundationTwo', 'highlighter'];

const normaliseStoredBag = (lines: ChristmasBagLine[]): ChristmasBagLine[] => {
  const merged = new Map<string, ChristmasBagLine>();
  for (const line of lines) {
    const selections = { ...line.selections };
    const selectorLabels = { ...line.selectorLabels };
    for (const key of REMOVED_SELECTOR_KEYS) {
      delete selections[key];
      delete selectorLabels[key];
    }
    const normalised: ChristmasBagLine = {
      ...line,
      key: line.comboId,
      selections,
      selectorLabels,
    };
    const existing = merged.get(normalised.key);
    merged.set(
      normalised.key,
      existing ? { ...existing, qty: existing.qty + normalised.qty } : normalised,
    );
  }
  return Array.from(merged.values());
};

export default function ChristmasLandingPage({ onBackToStore }: ChristmasLandingPageProps) {
  const [bag, setBag] = useState<ChristmasBagLine[]>(() => {
    try {
      const raw = localStorage.getItem(CHRISTMAS_BAG_STORAGE_KEY);
      return raw ? normaliseStoredBag(JSON.parse(raw) as ChristmasBagLine[]) : [];
    } catch {
      return [];
    }
  });
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Keep the Christmas bag between visits.
  useEffect(() => {
    try {
      localStorage.setItem(CHRISTMAS_BAG_STORAGE_KEY, JSON.stringify(bag));
    } catch {
      /* storage disabled: bag still works for this visit */
    }
  }, [bag]);

  // Campaign SEO + social share tags + scroll to top on arrival, restoring the
  // store title and meta on exit. The static defaults live in index.html so
  // crawlers that do not run JavaScript still get the hero share image.
  useEffect(() => {
    window.scrollTo(0, 0);
    const previousTitle = document.title;
    const descriptionTag = document.querySelector('meta[name="description"]');
    const previousDescription = descriptionTag?.getAttribute('content') ?? null;

    const title = 'Profuse Beauty Christmas Combos 2026 | Black & Gold Gift Edit';
    const description = `Shop Profuse Beauty Christmas combos: HD Liquid Foundation, waterproof makeup remover, eyeshadow palette and highlighter from R550. Nationwide delivery ${rand(CHRISTMAS_DELIVERY_FEE)} across South Africa.`;
    const pageUrl = `${window.location.origin}${CHRISTMAS_PATH}`;

    document.title = title;
    let tag = descriptionTag;
    if (!tag) {
      tag = document.createElement('meta');
      tag.setAttribute('name', 'description');
      document.head.appendChild(tag);
    }
    tag.setAttribute('content', description);

    const socialTags: { attribute: 'property' | 'name'; key: string; content: string }[] = [
      { attribute: 'property', key: 'og:type', content: 'website' },
      { attribute: 'property', key: 'og:site_name', content: 'Profuse Beauty' },
      { attribute: 'property', key: 'og:title', content: title },
      { attribute: 'property', key: 'og:description', content: description },
      { attribute: 'property', key: 'og:url', content: pageUrl },
      { attribute: 'property', key: 'og:image', content: CHRISTMAS_SOCIAL_IMAGE },
      {
        attribute: 'property',
        key: 'og:image:alt',
        content: 'Profuse Beauty Christmas gift edit in black and gold',
      },
      { attribute: 'name', key: 'twitter:card', content: 'summary_large_image' },
      { attribute: 'name', key: 'twitter:title', content: title },
      { attribute: 'name', key: 'twitter:description', content: description },
      { attribute: 'name', key: 'twitter:image', content: CHRISTMAS_SOCIAL_IMAGE },
    ];

    const previousSocialTags = socialTags.map(({ attribute, key, content }) => {
      let el = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
      const previousContent = el?.getAttribute('content') ?? null;
      const created = !el;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attribute, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
      return { el, previousContent, created };
    });

    return () => {
      document.title = previousTitle;
      if (previousDescription !== null) tag?.setAttribute('content', previousDescription);
      else tag?.remove();
      previousSocialTags.forEach(({ el, previousContent, created }) => {
        if (created) el?.remove();
        else if (previousContent !== null) el?.setAttribute('content', previousContent);
      });
    };
  }, []);

  const bagCount = useMemo(() => bag.reduce((sum, line) => sum + line.qty, 0), [bag]);
  const bagSubtotal = useMemo(
    () => bag.reduce((sum, line) => sum + line.price * line.qty, 0),
    [bag],
  );

  const scrollToCombos = () => {
    document.getElementById('combos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const addToBag = (combo: ChristmasCombo, selections: Record<string, string>) => {
    const selectorLabels = Object.fromEntries(
      combo.selectors.map((selector) => [selector.key, selector.label]),
    );
    const key =
      combo.selectors.length === 0
        ? combo.id
        : `${combo.id}::${combo.selectors.map((selector) => selections[selector.key]).join('|')}`;

    setBag((prev) => {
      const existing = prev.find((line) => line.key === key);
      if (existing) {
        return prev.map((line) =>
          line.key === key ? { ...line, qty: line.qty + 1 } : line,
        );
      }
      return [
        ...prev,
        {
          key,
          comboId: combo.id,
          name: combo.name,
          image: combo.image,
          price: combo.now,
          qty: 1,
          selections: { ...selections },
          selectorLabels,
        },
      ];
    });

    setToast(`${combo.shortName} added to your gift bag`);
    window.setTimeout(() => setToast(null), 3200);
  };

  const updateQty = (key: string, delta: number) => {
    setBag((prev) =>
      prev
        .map((line) =>
          line.key === key ? { ...line, qty: Math.max(0, line.qty + delta) } : line,
        )
        .filter((line) => line.qty > 0),
    );
  };

  const removeLine = (key: string) => {
    setBag((prev) => prev.filter((line) => line.key !== key));
  };

  const openBag = () => setIsBagOpen(true);

  return (
    <div className="min-h-screen bg-[#08080A] font-sans text-[#F3E5AB] selection:bg-[#D4AF37]/30 selection:text-[#08080A]">
      {/* Announcement bar */}
      <div className="relative z-40 bg-gradient-to-r from-[#D4AF37] via-[#F3E5AB] to-[#D4AF37] px-4 py-2 text-[#08080A]">
        <p className="mx-auto flex max-w-6xl items-center justify-center gap-2 text-center font-inter text-[9px] font-black uppercase tracking-[0.16em] sm:text-[10px] sm:tracking-[0.2em]">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">
            Christmas 2026 · Limited holiday combos · Nationwide delivery {rand(CHRISTMAS_DELIVERY_FEE)}
          </span>
          <span className="sm:hidden">
            Christmas Edit · Delivery {rand(CHRISTMAS_DELIVERY_FEE)}
          </span>
        </p>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#D4AF37]/15 bg-[#08080A]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-10">
          <button
            type="button"
            onClick={onBackToStore}
            className="flex shrink-0 items-center gap-2"
            aria-label="Profuse Beauty home"
          >
            <img
              src="https://res.cloudinary.com/dafc66cma/image/upload/v1779372708/Profuse_Beauty_Logo_ofjoiq.png"
              alt="Profuse Beauty"
              className="h-10 w-auto object-contain sm:h-11"
            />
          </button>

          <nav className="hidden items-center gap-7 lg:flex">
            {[
              ['Combos', '#combos'],
              ['Shade Guide', '#shades'],
              ['Gifting', '#gifting'],
              ['FAQ', '#faq'],
            ].map(([label, href]) => (
              <a
                key={href}
                href={href}
                className="font-inter text-[10px] font-bold uppercase tracking-[0.18em] text-[#F3E5AB]/55 transition-colors hover:text-[#D4AF37]"
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToStore}
              className="hidden rounded-full border border-[#D4AF37]/25 px-4 py-2 font-inter text-[9px] font-bold uppercase tracking-[0.16em] text-[#F3E5AB]/60 transition-colors hover:border-[#D4AF37]/60 hover:text-[#F3E5AB] sm:inline-flex"
            >
              Store
            </button>
            <button
              type="button"
              onClick={openBag}
              className="relative inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-4 py-2 font-inter text-[9px] font-black uppercase tracking-[0.16em] text-[#F3E5AB] transition-colors hover:bg-[#D4AF37]/20"
              aria-label={`Open gift bag, ${bagCount} item${bagCount === 1 ? '' : 's'}`}
            >
              <ShoppingBag className="h-4 w-4 text-[#D4AF37]" />
              <span className="hidden sm:inline">Gift Bag</span>
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D4AF37] px-1 font-inter text-[9px] font-black text-[#08080A]">
                {bagCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main>
        <Hero variant="christmas" onShopCombos={scrollToCombos} />

        {/* Trust strip */}
        <section aria-label="Why shop the Christmas edit" className="border-y border-[#D4AF37]/15 bg-[#0B0B0D]">
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-4 gap-y-5 px-5 py-6 sm:grid-cols-4 sm:px-8">
            {[
              { icon: Truck, title: 'Nationwide delivery', note: `Courier across South Africa (${rand(CHRISTMAS_DELIVERY_FEE)})` },
              { icon: Gift, title: 'Gift-ready', note: 'Black & Gold packaging' },
              { icon: ShieldCheck, title: 'Secure Payfast', note: 'Card & Instant EFT' },
              { icon: MessageCircle, title: 'Shade advisor', note: 'A real human on WhatsApp' },
            ].map(({ icon: Icon, title, note }) => (
              <div key={title} className="flex items-start gap-2.5">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                <div>
                  <p className="font-inter text-[10px] font-bold uppercase tracking-[0.12em] text-[#F3E5AB]/85">
                    {title}
                  </p>
                  <p className="mt-0.5 font-inter text-[9px] text-[#F3E5AB]/40">{note}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Combos */}
        <section id="combos" className="relative scroll-mt-24 overflow-hidden py-16 sm:py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[-10%] top-24 h-72 w-72 rounded-full bg-[#D4AF37]/10 blur-[120px]"
          />
          <div className="relative mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="mx-auto max-w-2xl text-center">
              <span className="font-inter text-[10px] font-bold uppercase tracking-[0.3em] text-[#D4AF37]">
                The Christmas Combos
              </span>
              <h2 className="mt-3 font-serif text-[clamp(2rem,4.8vw,3.25rem)] font-semibold leading-[1.05] text-[#F3E5AB]">
                Three ways to <span className="italic text-[#D4AF37]">gift the glow.</span>
              </h2>
              <p className="mt-4 font-inter text-sm leading-relaxed text-[#F3E5AB]/60">
                Bundled the way a makeup artist packs a kit: the foundation, the remover, the colour
                and the tools: one price, wrapped and ready.
              </p>
            </div>

            <div className="mt-10 grid items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3">
              {CHRISTMAS_COMBOS.map((combo) => (
                <ChristmasComboCard key={combo.id} combo={combo} onAdd={addToBag} />
              ))}
            </div>

            <p className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-center font-inter text-[9px] uppercase tracking-[0.16em] text-[#F3E5AB]/35">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3 w-3 text-[#D4AF37]" /> Nationwide delivery {rand(CHRISTMAS_DELIVERY_FEE)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3 w-3 text-[#D4AF37]" /> 30-day shade swaps
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3 w-3 text-[#D4AF37]" /> Secure SA checkout
              </span>
            </p>
          </div>
        </section>

        {/* Editorial / gifting */}
        <section id="gifting" className="scroll-mt-24 border-y border-[#D4AF37]/15 bg-[#0B0B0D] py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-xl">
                <span className="font-inter text-[10px] font-bold uppercase tracking-[0.3em] text-[#D4AF37]">
                  Wrapped &amp; ready
                </span>
                <h2 className="mt-3 font-serif text-[clamp(1.9rem,4.4vw,3rem)] font-semibold leading-tight text-[#F3E5AB]">
                  A December glow, <span className="italic text-[#D4AF37]">already gift-wrapped.</span>
                </h2>
              </div>
              <p className="max-w-sm font-inter text-xs leading-relaxed text-[#F3E5AB]/50">
                Summer in South Africa means long light, late nights and photographs. Every combo is
                built for camera-ready skin that lasts from lunch to the last dance.
              </p>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {EDITORIAL_IMAGES.map((image) => (
                <figure
                  key={image.caption}
                  className="group relative overflow-hidden rounded-3xl border border-[#D4AF37]/20 bg-[#121215]"
                >
                  <div className="aspect-[4/5] w-full overflow-hidden">
                    <img
                      src={cld(image.src, 'q_auto,f_auto,w_700')}
                      alt={image.caption}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-[center_18%] transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#08080A] via-[#08080A]/80 to-transparent p-4 pt-14">
                    <p className="font-serif text-lg text-[#F3E5AB]">{image.caption}</p>
                    <p className="mt-0.5 font-inter text-[9px] uppercase tracking-[0.12em] text-[#D4AF37]/75">
                      {image.note}
                    </p>
                  </div>
                </figure>
              ))}
            </div>

            <div className="mt-8 grid gap-4 rounded-3xl border border-[#D4AF37]/20 bg-[#121215] p-6 sm:grid-cols-3 sm:p-7">
              {[
                {
                  icon: Heart,
                  title: 'For her, from you',
                  note: 'Add a handwritten note at checkout: we will tuck it inside.',
                },
                {
                  icon: Gift,
                  title: 'Gift-set savings',
                  note: 'Up to R150 off compared with buying each product separately.',
                },
                {
                  icon: Star,
                  title: 'Artist-formulated',
                  note: 'Hypoallergenic, long-wear formulas made for SA skin tones.',
                },
              ].map(({ icon: Icon, title, note }) => (
                <div key={title} className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/5">
                    <Icon className="h-4 w-4 text-[#D4AF37]" />
                  </div>
                  <div>
                    <p className="font-serif text-base text-[#F3E5AB]">{title}</p>
                    <p className="mt-1 font-inter text-[10px] leading-relaxed text-[#F3E5AB]/45">
                      {note}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <ChristmasShadeGuide />

        {/* How it works */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-5 sm:px-8">
            <div className="text-center">
              <span className="font-inter text-[10px] font-bold uppercase tracking-[0.3em] text-[#D4AF37]">
                Ordering is easy
              </span>
              <h2 className="mt-3 font-serif text-[clamp(1.9rem,4.4vw,2.9rem)] font-semibold text-[#F3E5AB]">
                From cart to <span className="italic text-[#D4AF37]">Christmas morning.</span>
              </h2>
            </div>

            <div className="mt-9 grid gap-4 sm:grid-cols-3">
              {[
                {
                  step: '01',
                  title: 'Pick your combo',
                  note: 'Choose the trio, the duo or the colour edit, then chat to a shade advisor if you need help.',
                },
                {
                  step: '02',
                  title: 'Add delivery details',
                  note: 'Tell us where to send it: anywhere in South Africa.',
                },
                {
                  step: '03',
                  title: 'Pay your way',
                  note: 'Card, Instant EFT, direct EFT, Ozow or a WhatsApp order.',
                },
              ].map(({ step, title, note }) => (
                <div
                  key={step}
                  className="relative rounded-3xl border border-[#D4AF37]/20 bg-[#0B0B0D] p-6"
                >
                  <span className="font-serif text-3xl font-bold text-[#D4AF37]/40">{step}</span>
                  <h3 className="mt-2 font-serif text-lg text-[#F3E5AB]">{title}</h3>
                  <p className="mt-1.5 font-inter text-[11px] leading-relaxed text-[#F3E5AB]/50">
                    {note}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-3xl border border-[#D4AF37]/25 bg-gradient-to-r from-[#121215] to-[#0B0B0D] p-6 sm:flex-row">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#25D366]/15">
                  <MessageCircle className="h-5 w-5 text-[#25D366]" />
                </div>
                <div>
                  <p className="font-serif text-base text-[#F3E5AB]">Prefer to order on WhatsApp?</p>
                  <p className="font-inter text-[10px] text-[#F3E5AB]/45">
                    Send us your combo and shade: we will do the rest.
                  </p>
                </div>
              </div>
              <a
                href={whatsappLink(
                  'Hi Profuse Beauty! I would like to order a Christmas combo. Please help me choose.',
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 py-3 font-inter text-[10px] font-black uppercase tracking-[0.14em] text-[#04150b] transition-transform hover:-translate-y-0.5 sm:w-auto"
              >
                Chat to a stylist
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-24 border-t border-[#D4AF37]/15 bg-[#0B0B0D] py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-5 sm:px-8">
            <div className="text-center">
              <span className="font-inter text-[10px] font-bold uppercase tracking-[0.3em] text-[#D4AF37]">
                Good to know
              </span>
              <h2 className="mt-3 font-serif text-[clamp(1.9rem,4.4vw,2.9rem)] font-semibold text-[#F3E5AB]">
                Christmas <span className="italic text-[#D4AF37]">questions.</span>
              </h2>
            </div>

            <div className="mt-8 space-y-3">
              {FAQS.map((faq) => (
                <details
                  key={faq.q}
                  className="group rounded-2xl border border-[#D4AF37]/20 bg-[#121215] px-5 py-4 [&_summary::-webkit-details-marker]:hidden"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
                    <span className="font-inter text-xs font-bold text-[#F3E5AB]/85">{faq.q}</span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#D4AF37] transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 font-inter text-[11px] leading-relaxed text-[#F3E5AB]/50">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="relative overflow-hidden py-16 sm:py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-[40rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#D4AF37]/15 blur-[130px]"
          />
          <div className="relative mx-auto max-w-3xl px-5 text-center sm:px-8">
            <Sparkles className="mx-auto h-6 w-6 text-[#D4AF37]" />
            <h2 className="mt-4 font-serif text-[clamp(2.2rem,5.6vw,3.8rem)] font-semibold leading-[1.02] text-[#F3E5AB]">
              Don&apos;t gift ordinary.
            </h2>
            <p className="mx-auto mt-4 max-w-md font-inter text-sm leading-relaxed text-[#F3E5AB]/55">
              The Christmas Edit is limited. Choose your combo, pick your shade, and let us deliver
              a little Black &amp; Gold magic anywhere in South Africa.
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={scrollToCombos}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#D4AF37] via-[#F3E5AB] to-[#D4AF37] px-7 py-3.5 font-inter text-[11px] font-black uppercase tracking-[0.16em] text-[#08080A] shadow-[0_16px_45px_-16px_rgba(212,175,55,0.85)] transition-transform hover:-translate-y-0.5 sm:w-auto"
              >
                Shop the combos
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={openBag}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#D4AF37]/40 px-6 py-3.5 font-inter text-[11px] font-bold uppercase tracking-[0.16em] text-[#F3E5AB] transition-colors hover:bg-[#D4AF37]/10 sm:w-auto"
              >
                <ShoppingBag className="h-4 w-4" />
                View gift bag {bagCount > 0 && `(${bagCount})`}
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#D4AF37]/20 bg-[#050506]">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-10">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <img
                src="https://res.cloudinary.com/dafc66cma/image/upload/v1779372708/Profuse_Beauty_Logo_ofjoiq.png"
                alt="Profuse Beauty"
                className="h-11 w-auto object-contain"
              />
              <p className="mt-3 max-w-sm font-inter text-[11px] leading-relaxed text-[#F3E5AB]/40">
                Premium South African cosmetics, formulated by professional makeup artists for
                high-definition, hypoallergenic coverage.
              </p>
              <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/20 px-3 py-1.5 font-inter text-[8px] uppercase tracking-[0.16em] text-[#D4AF37]/80">
                <MapPin className="h-3 w-3" /> Proudly South African
              </p>
            </div>

            <div>
              <h3 className="font-inter text-[9px] font-bold uppercase tracking-[0.22em] text-[#D4AF37]">
                Talk to us
              </h3>
              <ul className="mt-3 space-y-2 font-inter text-[10px] text-[#F3E5AB]/50">
                <li>
                  <a
                    href={whatsappLink('Hi Profuse Beauty! I have a question about the Christmas combos.')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 hover:text-[#F3E5AB]"
                  >
                    <MessageCircle className="h-3 w-3" /> {STORE_PHONE_DISPLAY}
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${STORE_EMAIL}`}
                    className="inline-flex items-center gap-2 hover:text-[#F3E5AB]"
                  >
                    <Mail className="h-3 w-3" /> {STORE_EMAIL}
                  </a>
                </li>
                <li>
                  <a
                    href={`tel:${STORE_PHONE_E164}`}
                    className="inline-flex items-center gap-2 hover:text-[#F3E5AB]"
                  >
                    <Phone className="h-3 w-3" /> {STORE_PHONE_DISPLAY}
                  </a>
                </li>
                <li className="inline-flex items-center gap-2">
                  <Instagram className="h-3 w-3" /> @profusebeauty
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-inter text-[9px] font-bold uppercase tracking-[0.22em] text-[#D4AF37]">
                Christmas ordering
              </h3>
              <ul className="mt-3 space-y-2 font-inter text-[10px] text-[#F3E5AB]/50">
                <li>Nationwide delivery {rand(CHRISTMAS_DELIVERY_FEE)}</li>
                <li>Courier nationwide · 2 to 5 business days</li>
                <li>30-day shade swaps</li>
                <li>Card · Instant EFT · Ozow · EFT</li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-[#D4AF37]/10 pt-5 text-center font-inter text-[9px] text-[#F3E5AB]/30 sm:flex-row sm:items-center sm:justify-between sm:text-left">
            <p>
              © 2026 Profuse Beauty Cosmetics · Built by HappyHunterDigital.com
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button type="button" onClick={onBackToStore} className="hover:text-[#F3E5AB]">
                Back to store
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => document.dispatchEvent(new Event('hh:open-consent'))}
                className="hover:text-[#F3E5AB]"
              >
                Cookie settings
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile floating bag */}
      <button
        type="button"
        onClick={openBag}
        aria-label={`Open gift bag, ${bagCount} item${bagCount === 1 ? '' : 's'}`}
        className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#F3E5AB] to-[#D4AF37] shadow-[0_12px_35px_-10px_rgba(212,175,55,0.9)] lg:hidden"
      >
        <ShoppingBag className="h-5 w-5 text-[#08080A]" />
        {bagCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#08080A] bg-[#08080A] px-1 font-inter text-[9px] font-black text-[#D4AF37]">
            {bagCount}
          </span>
        )}
      </button>

      {/* Added-to-bag toast */}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 lg:bottom-8">
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="pointer-events-auto flex items-center gap-3 rounded-full border border-[#D4AF37]/40 bg-[#121215] px-4 py-2.5 shadow-2xl"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#D4AF37]">
              <Check className="h-3.5 w-3.5 text-[#08080A]" />
            </span>
            <span className="font-inter text-[10px] font-bold text-[#F3E5AB]">{toast}</span>
            <button
              type="button"
              onClick={openBag}
              className="font-inter text-[9px] font-black uppercase tracking-[0.14em] text-[#D4AF37] underline-offset-2 hover:underline"
            >
              View bag
            </button>
          </motion.div>
        )}
      </div>

      <ChristmasBagDrawer
        isOpen={isBagOpen}
        onClose={() => setIsBagOpen(false)}
        items={bag}
        onUpdateQty={updateQty}
        onRemove={removeLine}
        onBrowse={() => {
          setIsBagOpen(false);
          scrollToCombos();
        }}
      />

      {/* Live total for screen readers */}
      <p className="sr-only" aria-live="polite">
        {bagCount} item{bagCount === 1 ? '' : 's'} in your gift bag, subtotal {rand(bagSubtotal)}.
      </p>
    </div>
  );
}
