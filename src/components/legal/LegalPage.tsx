// File: src/components/legal/LegalPage.tsx
// Branded, crawlable Privacy Policy (/privacy) and Terms & Conditions (/terms)
// pages. Copy is based on the business's existing policies (migration/wp-pages)
// and the facts implemented in this app. No registration number or physical
// address is invented: those details are stated as available on request.
import React, { useEffect } from 'react';
import { ArrowLeft, Mail, MessageCircle } from 'lucide-react';
import { STORE_EMAIL, STORE_PHONE_DISPLAY, whatsappLink } from '../../data/christmas';

type LegalKind = 'privacy' | 'terms';

interface LegalPageProps {
  kind: LegalKind;
  onNavigate: (path: string) => void;
}

const LAST_UPDATED = '27 December 2026';
const HOME_URL = 'https://profusebeauty-682fb.web.app/';

type Section = { id: string; heading: string; body: React.ReactNode };

function InfoTable({ rows }: { rows: [string, string, string][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-left text-[13px] leading-relaxed text-zinc-300">
        <thead>
          <tr className="border-b border-white/10 text-[10px] uppercase tracking-[0.16em] text-[#D4AF37]">
            <th scope="col" className="py-3 pr-4 font-semibold">Purpose</th>
            <th scope="col" className="py-3 pr-4 font-semibold">Information</th>
            <th scope="col" className="py-3 font-semibold">Basis (POPIA)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([purpose, info, basis]) => (
            <tr key={purpose} className="border-b border-white/[0.06] align-top">
              <td className="py-3 pr-4 font-medium text-white">{purpose}</td>
              <td className="py-3 pr-4">{info}</td>
              <td className="py-3 text-zinc-400">{basis}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const privacySections: Section[] = [
  {
    id: 'who-we-are',
    heading: '1. Who we are',
    body: (
      <>
        <p>
          Profuse Beauty (“Profuse Beauty”, “we”, “us”, “our”) is a South African cosmetics brand
          formulated by professional makeup artists. We are the responsible party for the personal
          information described in this policy under the Protection of Personal Information Act 4 of
          2013 (POPIA).
        </p>
        <p>
          Our company registration details and registered address are available on request from our
          Information Officer at{' '}
          <a className="text-[#F3E5AB] underline decoration-[#D4AF37]/50 underline-offset-4" href={`mailto:${STORE_EMAIL}`}>
            {STORE_EMAIL}
          </a>
          . You can also reach us on {STORE_PHONE_DISPLAY} (phone and WhatsApp). Our online store is
          available at{' '}
          <a className="text-[#F3E5AB] underline decoration-[#D4AF37]/50 underline-offset-4" href={HOME_URL}>
            profusebeauty-682fb.web.app
          </a>
          .
        </p>
      </>
    ),
  },
  {
    id: 'information-we-collect',
    heading: '2. What information we collect and why',
    body: (
      <>
        <InfoTable
          rows={[
            [
              'Orders and delivery',
              'Name, email address, phone number, delivery or collection details, order contents and correspondence.',
              'Performance of a contract (s11(1)(b))',
            ],
            [
              'Payments',
              'Payfast processes card and instant EFT payments. For direct EFT orders we receive your proof of payment and payment reference. We receive transaction confirmations and limited details (amount, reference, status) and never store full card numbers.',
              'Performance of a contract',
            ],
            [
              'Accounts, affiliates and workshops',
              'Name, email address, phone number and account activity. Affiliates also provide bank details, which are stored in Firebase and used only for EFT commission payouts.',
              'Performance of a contract / consent',
            ],
            [
              'Giveaways, newsletter and marketing',
              'Name, email address and entry or subscription details. Marketing messages are sent only when you opt in and you can unsubscribe at any time.',
              'Consent (s11(1)(a)), which you may withdraw',
            ],
            [
              'AI Beauty Assistant',
              'Messages you send to the assistant are processed by our Firebase Cloud Function and forwarded to DeepSeek to generate a reply. Please do not share sensitive personal information in chat.',
              'Consent / legitimate interest',
            ],
            [
              'Shade matching and virtual try-on',
              'The information and photos you choose to submit are used only to provide the shade match or try-on result.',
              'Consent',
            ],
            [
              'Analytics (only after you click Accept)',
              'Pages viewed, device and browser type, approximate location, referral source and on-site events through Google Analytics 4, and only if a measurement ID is configured.',
              'Consent (s11(1)(a))',
            ],
            [
              'Security and fraud prevention',
              'IP address, device and browser details and security logs.',
              'Legitimate interest / legal obligation',
            ],
            [
              'Legal and tax records',
              'Invoices and transaction records.',
              'Legal obligation',
            ],
          ]}
        />
        <p>
          We collect this information directly from you, from your use of the website (cookies and
          similar technologies) and from our payment and service providers.
        </p>
      </>
    ),
  },
  {
    id: 'cookies-and-consent',
    heading: '3. Cookies, local storage and consent',
    body: (
      <>
        <p>
          Strictly necessary first-party storage keeps the store working: your cookie choice
          (<code className="text-zinc-200">hh-cookie-consent</code>), shopping cart and Christmas bag,
          affiliate referral code, liked testimonials and giveaway entry flag. These are exempt from
          consent because the service you request cannot work without them.
        </p>
        <p>
          Optional analytics (Google Analytics 4, Google LLC, United States) is used to understand
          which pages are visited and how the store is used so we can improve it. It is blocked until
          you click <strong className="text-white">Accept</strong> on the cookie banner. If you click{' '}
          <strong className="text-white">Decline</strong>, dismiss or ignore the banner, no analytics
          script loads and no analytics cookies are set. When you accept, Google Analytics loads
          immediately; if you withdraw consent later, measurement is disabled.
        </p>
        <p>
          You can change your choice at any time with the “Cookie settings” button below or in the
          footer, or by clearing cookies and site data in your browser.
        </p>
        <button
          type="button"
          onClick={() => document.dispatchEvent(new Event('hh:open-consent'))}
          className="inline-flex items-center gap-2 rounded-[4px] border border-[#D4AF37]/50 px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#F3E5AB] hover:bg-[#D4AF37]/10 transition-colors"
        >
          Open cookie settings
        </button>
      </>
    ),
  },
  {
    id: 'who-we-share-with',
    heading: '4. Who we share information with',
    body: (
      <>
        <p>We share personal information only as needed to run the store, with:</p>
        <ul className="list-disc space-y-2 pl-5 marker:text-[#D4AF37]">
          <li>
            <strong className="text-white">Google Firebase / Google Cloud</strong> — website hosting,
            Firestore database, authentication, storage and cloud functions.
          </li>
          <li>
            <strong className="text-white">Cloudinary</strong> — image and video delivery for product
            and campaign media.
          </li>
          <li>
            <strong className="text-white">Payfast</strong> — payment processing for card and instant
            EFT payments, and our bank for direct EFT settlements. Ozow payment links are used for
            selected orders.
          </li>
          <li>
            <strong className="text-white">DeepSeek</strong> — processes messages you send to the AI
            Beauty Assistant so it can reply.
          </li>
          <li>
            <strong className="text-white">Google Fonts and OnlineWebFonts</strong> — deliver the
            typefaces used on the site.
          </li>
          <li>
            <strong className="text-white">Google Analytics 4 (Google LLC, United States)</strong> —
            traffic analytics, only after you accept cookies.
          </li>
          <li>
            Professional advisers, regulators, courts or law enforcement where required by law.
          </li>
        </ul>
        <p>We do not sell your personal information.</p>
      </>
    ),
  },
  {
    id: 'cross-border',
    heading: '5. Cross-border transfers',
    body: (
      <p>
        Some of our service providers process information outside South Africa. Where personal
        information is transferred cross-border, we rely on POPIA section 72 — for example, the
        recipient is subject to a law, binding corporate rules or a binding agreement that provides an
        adequate level of protection, or you consented to the transfer.
      </p>
    ),
  },
  {
    id: 'retention',
    heading: '6. How long we keep information',
    body: (
      <ul className="list-disc space-y-2 pl-5 marker:text-[#D4AF37]">
        <li>Order and invoice records: 5 years to meet tax and consumer-law obligations.</li>
        <li>Account data: while your account is active, then for a reasonable period after last activity.</li>
        <li>Marketing data: until you unsubscribe or withdraw consent; we keep a suppression record afterwards.</li>
        <li>Analytics data: for the retention period configured in Google Analytics.</li>
        <li>Security logs: only for as long as needed for security and fraud prevention.</li>
      </ul>
    ),
  },
  {
    id: 'security',
    heading: '7. How we protect information',
    body: (
      <p>
        We use HTTPS/TLS encryption, access controls, Firebase security rules, authenticated
        administrator access and regular updates. No method of transmission or storage is completely
        secure. If a security compromise affects your personal information, we will notify you and the
        Information Regulator as required by POPIA section 22.
      </p>
    ),
  },
  {
    id: 'your-rights',
    heading: '8. Your rights',
    body: (
      <>
        <p>Under POPIA you may ask us to:</p>
        <ul className="list-disc space-y-2 pl-5 marker:text-[#D4AF37]">
          <li>confirm what personal information we hold and provide a copy;</li>
          <li>correct or delete information that is inaccurate, irrelevant, excessive or unlawfully obtained;</li>
          <li>stop or restrict processing, including withdrawing consent for marketing or analytics;</li>
          <li>object to processing based on legitimate interest.</li>
        </ul>
        <p>
          To exercise these rights, email{' '}
          <a className="text-[#F3E5AB] underline decoration-[#D4AF37]/50 underline-offset-4" href={`mailto:${STORE_EMAIL}`}>
            {STORE_EMAIL}
          </a>
          . We may need to verify your identity before acting on a request. You may also lodge a
          complaint with the Information Regulator (South Africa): JD House, 27 Stiemens Street,
          Braamfontein, Johannesburg, 2001; email complaints@inforegulator.org.za;
          www.inforegulator.org.za; telephone 010 023 5200.
        </p>
      </>
    ),
  },
  {
    id: 'children',
    heading: '9. Children',
    body: (
      <p>
        Our store and marketing are not directed at children under 18, and we do not knowingly collect
        personal information from children. Contact us if you believe a child has shared information
        with us and we will delete it.
      </p>
    ),
  },
  {
    id: 'changes-and-contact',
    heading: '10. Changes and contact',
    body: (
      <p>
        We may update this policy from time to time. The “Last updated” date shows when it changed.
        Material changes affecting marketing or analytics will be communicated or re-consented where
        required. Questions about this policy or your information: {STORE_EMAIL} / {STORE_PHONE_DISPLAY}.
      </p>
    ),
  },
];

const termsSections: Section[] = [
  {
    id: 'about-us',
    heading: '1. About us',
    body: (
      <p>
        This website and online store are operated by Profuse Beauty, a South African cosmetics brand
        (“we”, “us”, “our”). Our company registration details and registered address are available on
        request from {STORE_EMAIL}. You can also reach us on {STORE_PHONE_DISPLAY} (phone and
        WhatsApp). These terms apply to all purchases, accounts and use of our online store.
      </p>
    ),
  },
  {
    id: 'products-and-availability',
    heading: '2. Products and availability',
    body: (
      <p>
        We sell cosmetic products and related accessories while stocks last. Product images,
        descriptions, shade names and prices are provided in good faith; colours may look different
        depending on your screen and skin tones vary. All prices are in South African Rand (ZAR) and
        include VAT where applicable unless stated otherwise. We may change prices and discontinue
        products at any time, but changes do not affect orders we have already accepted. If you
        receive a product that is not as described, see our returns section below.
      </p>
    ),
  },
  {
    id: 'orders-and-payment',
    heading: '3. Orders and payment',
    body: (
      <>
        <p>
          Your order is an offer to buy. We confirm receipt by email or WhatsApp, and a contract is
          formed when we accept the order (normally when payment is confirmed). We may refuse or
          cancel an order if a product is unavailable, payment is not authorised, an obvious pricing
          or description error occurred, or we suspect fraud — in which case we refund any amount
          paid.
        </p>
        <p>
          Payment is processed securely by Payfast (card and instant EFT). Selected campaign orders,
          such as the Christmas Edit, may also be paid by direct EFT or via an Ozow payment link. We
          do not store full card details. We only ship after payment has cleared.
        </p>
      </>
    ),
  },
  {
    id: 'delivery-and-shipping',
    heading: '4. Delivery and collection',
    body: (
      <ul className="list-disc space-y-2 pl-5 marker:text-[#D4AF37]">
        <li>We deliver nationwide across South Africa.</li>
        <li>Standard delivery is R120.00 per order, shown at checkout. Free in-store collection is available by appointment; we will let you know when your order is ready.</li>
        <li>Orders are processed within 1–3 business days after payment clears (Monday–Friday, excluding public holidays). Delivery usually takes 2–5 business days after dispatch, depending on your location; outlying areas may take longer.</li>
        <li>If an item is delayed or out of stock after you order, we will notify you and offer a refund, replacement or wait-list option.</li>
        <li>We send tracking details to the email address on your order where the courier offers tracking. Contact us if you have not received tracking within 3 business days after dispatch.</li>
        <li>You are responsible for providing a complete, accurate delivery address and a reachable phone number. If the courier cannot deliver and returns the parcel to us, we will contact you to arrange redelivery at your cost. Please report missing or damaged parcels within 7 days of delivery.</li>
        <li>Risk in the goods passes to you on delivery or collection after payment in full.</li>
      </ul>
    ),
  },
  {
    id: 'returns-and-refunds',
    heading: '5. Consumer rights, returns and refunds',
    body: (
      <>
        <p>
          Nothing in these terms limits your rights under the Consumer Protection Act 68 of 2008
          (CPA). You have the right to receive goods that are reasonably suitable for their purpose,
          in good working order and of good quality, and to return defective or unsafe goods. If you
          bought online, you may also cancel the transaction without reason within 5 business days
          after receiving the goods and return them unopened and in their original packaging (CPA
          section 44).
        </p>
        <p>In addition to your statutory rights:</p>
        <ul className="list-disc space-y-2 pl-5 marker:text-[#D4AF37]">
          <li><strong className="text-white">Unopened items:</strong> you may return unopened, unused items in their original packaging within 30 days of delivery or collection.</li>
          <li><strong className="text-white">Opened cosmetics:</strong> for hygiene and safety reasons, opened cosmetics and used applicators or brushes cannot be returned unless they are defective, expired or not as described. If a shade is not right for you, contact us — we may offer a shade-match exchange on unopened items at our discretion.</li>
          <li><strong className="text-white">Defective, damaged or incorrect items:</strong> notify us within 7 days of delivery (or as soon as reasonably possible after discovering a defect) with photos of the item and outer packaging, and do not use the product. We will arrange a replacement, exchange or refund in line with the CPA.</li>
          <li><strong className="text-white">Promotional bundles and combos:</strong> all items in a bundle must be returned together for a refund, unless the bundle was faulty or not as described.</li>
          <li><strong className="text-white">Gift vouchers:</strong> not refundable and not exchangeable for cash unless required by law.</li>
        </ul>
        <p>
          <strong className="text-white">How to start a return:</strong> email {STORE_EMAIL} or
          WhatsApp {STORE_PHONE_DISPLAY} with your order number, the item(s) you want to return, the
          reason, and photos if the item is damaged, defective or incorrect. Wait for our written
          approval and return instructions before sending anything back. Package the item securely
          with its original packaging and order reference, and use a tracked courier — the risk of
          loss during return shipping remains with you until we receive the item.
        </p>
        <p>
          <strong className="text-white">Return shipping:</strong> if the item is damaged, defective,
          incorrect or expired, we pay reasonable return shipping and arrange collection or reimburse
          you. For a change of mind or unopened item, you pay the return shipping cost. If the return
          meets this policy we refund the item price; original delivery charges are not refunded
          unless the law requires it.
        </p>
        <p>
          <strong className="text-white">Refunds and exchanges:</strong> we inspect returned items
          promptly after receipt. Approved refunds are paid within 10 business days of approval (or
          sooner if required by law) using the original payment method where possible, or EFT if that
          method cannot be credited. We may withhold a refund until we have received the item or proof
          of return. Exchanges depend on availability; if the alternative costs more, you pay the
          difference.
        </p>
      </>
    ),
  },
  {
    id: 'accounts',
    heading: '6. Accounts',
    body: (
      <p>
        You are responsible for keeping your account password secure and for activity under your
        account. Tell us immediately at {STORE_EMAIL} if you suspect unauthorised access.
      </p>
    ),
  },
  {
    id: 'affiliate-programme',
    heading: '7. Affiliate programme',
    body: (
      <p>
        If you join our affiliate or MUA programme, you agree to the terms published on the affiliate
        page, including lawful promotion, no fake or misleading claims, and accurate disclosure that
        you may earn commission. We may approve or remove affiliates at our discretion.
      </p>
    ),
  },
  {
    id: 'acceptable-use',
    heading: '8. Acceptable use',
    body: (
      <p>
        You may not use the site to break the law, interfere with its security, upload malware, scrape
        it in a way that degrades service, or post reviews that are false, abusive or not based on
        your own experience.
      </p>
    ),
  },
  {
    id: 'reviews-and-user-content',
    heading: '9. Reviews and user content',
    body: (
      <p>
        If you submit a review or other content, you confirm it is your own genuine experience and you
        give us a non-exclusive, royalty-free licence to display it on the site and marketing
        channels. We may remove content that breaches these terms.
      </p>
    ),
  },
  {
    id: 'intellectual-property',
    heading: '10. Intellectual property',
    body: (
      <p>
        The Profuse Beauty name, logo, photographs, product descriptions and website content belong to
        us or our licensors. You may not copy or use them commercially without our written permission.
      </p>
    ),
  },
  {
    id: 'promotions-and-vouchers',
    heading: '11. Promotions and vouchers',
    body: (
      <p>
        Discount codes, combo offers, vouchers and competitions are subject to the specific terms
        published with them (minimum spend, expiry, exclusions, one per customer, no cash value) and
        may be withdrawn or corrected if abused or if an error occurs.
      </p>
    ),
  },
  {
    id: 'dispute-resolution',
    heading: '12. Dispute resolution, governing law and liability',
    body: (
      <>
        <p>
          These terms are governed by the laws of the Republic of South Africa. We prefer to resolve
          issues quickly — contact us first at {STORE_EMAIL} with your order number and a clear
          description of the issue. We aim to acknowledge complaints within 2 business days and give a
          substantive response within 5–10 business days. If we cannot resolve the matter, you can use
          free or low-cost dispute mechanisms under South African law, including the Consumer Goods
          and Services Ombud (cgso.org.za; complaints@cgso.org.za; 087 365 3208), the National
          Consumer Commission (thencc.org.za; complaints@thencc.org.za), consumer courts where
          available, and the Information Regulator for privacy complaints.
        </p>
        <p>
          To the extent permitted by law, we are not liable for indirect or consequential loss, and
          our total liability for an order is limited to the price paid for the affected product.
          Nothing here excludes liability that may not lawfully be excluded under the CPA.
        </p>
      </>
    ),
  },
  {
    id: 'changes',
    heading: '13. Changes',
    body: (
      <p>
        We may update these terms. The version in force at the time of your order governs that order.
        The “Last updated” date shows changes.
      </p>
    ),
  },
  {
    id: 'contact',
    heading: '14. Contact',
    body: (
      <p>
        Profuse Beauty · {STORE_EMAIL} · {STORE_PHONE_DISPLAY} (phone and WhatsApp). Our company
        registration details and registered address are available on request.
      </p>
    ),
  },
];

export default function LegalPage({ kind, onNavigate }: LegalPageProps) {
  const isPrivacy = kind === 'privacy';
  const title = isPrivacy ? 'Privacy Policy' : 'Terms & Conditions';
  const intro = isPrivacy
    ? 'How Profuse Beauty collects, uses, shares and protects your personal information under POPIA — and how our cookie consent gate works.'
    : 'The terms that apply when you shop with Profuse Beauty online: orders, payment, delivery, returns, promotions and dispute resolution.';
  const sections = isPrivacy ? privacySections : termsSections;

  useEffect(() => {
    const previousTitle = document.title;
    const previousDescription = document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '';
    document.title = `${title} | Profuse Beauty`;
    const description = document.querySelector('meta[name="description"]');
    if (description) description.setAttribute('content', intro);
    window.scrollTo(0, 0);
    return () => {
      document.title = previousTitle;
      if (description) description.setAttribute('content', previousDescription);
    };
  }, [title, intro]);

  const link = (path: string) => (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="min-h-screen bg-[#08080A] text-zinc-100 font-sans">
      <header className="border-b border-white/[0.08] bg-[#08080A]/95">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4 sm:px-8">
          <a
            href="/"
            onClick={link('/')}
            className="font-serif text-lg font-semibold tracking-wide text-[#F3E5AB] hover:text-white transition-colors"
          >
            Profuse Beauty
          </a>
          <a
            href="/"
            onClick={link('/')}
            className="inline-flex items-center gap-2 rounded-[4px] border border-[#D4AF37]/40 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#F3E5AB] hover:bg-[#D4AF37]/10 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to store
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 pb-24 pt-14 sm:px-8">
        <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#D4AF37]">Legal</p>
        <h1 className="mt-3 font-serif text-4xl font-light leading-tight text-[#F3E5AB] sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-zinc-300">{intro}</p>
        <p className="mt-3 text-[11px] uppercase tracking-[0.16em] text-zinc-400">Last updated: {LAST_UPDATED}</p>

        <nav aria-label="On this page" className="mt-10 border-y border-white/[0.08] py-5">
          <ol className="grid grid-cols-1 gap-x-8 gap-y-2 text-[12px] text-zinc-300 sm:grid-cols-2">
            {sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="hover:text-[#F3E5AB] transition-colors">
                  {section.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-4 divide-y divide-white/[0.08]">
          {sections.map((section) => (
            <section key={section.id} id={section.id} className="scroll-mt-8 py-9">
              <h2 className="font-serif text-2xl font-light text-[#D4AF37]">{section.heading}</h2>
              <div className="mt-4 space-y-4 text-sm leading-[1.85] text-zinc-300">{section.body}</div>
            </section>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-3 border border-white/[0.08] bg-[#121215] p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-serif text-lg text-[#F3E5AB]">Questions about this {isPrivacy ? 'policy' : 'agreement'}?</p>
            <p className="mt-1 text-xs text-zinc-300">Email {STORE_EMAIL} or WhatsApp {STORE_PHONE_DISPLAY}.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={`mailto:${STORE_EMAIL}`}
              className="inline-flex items-center gap-2 rounded-[4px] bg-gradient-to-r from-[#D4AF37] via-[#F3E5AB] to-[#D4AF37] px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#08080A]"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" /> Email us
            </a>
            <a
              href={whatsappLink(`Hi Profuse Beauty, I have a question about your ${title}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-[4px] border border-[#D4AF37]/40 px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F3E5AB] hover:bg-[#D4AF37]/10"
            >
              <MessageCircle className="h-3.5 w-3.5 text-[#7D9B84]" aria-hidden="true" /> WhatsApp
            </a>
          </div>
        </div>
      </main>

      <footer className="border-t border-white/[0.08] bg-black">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-5 py-8 text-[11px] text-zinc-400 sm:flex-row sm:px-8">
          <p>© {new Date().getFullYear()} Profuse Beauty Cosmetics.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <a href="/" onClick={link('/')} className="hover:text-white underline decoration-zinc-600 underline-offset-2">Store</a>
            <a
              href="/privacy"
              onClick={isPrivacy ? undefined : link('/privacy')}
              aria-current={isPrivacy ? 'page' : undefined}
              className="hover:text-white underline decoration-zinc-600 underline-offset-2"
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={!isPrivacy ? undefined : link('/terms')}
              aria-current={!isPrivacy ? 'page' : undefined}
              className="hover:text-white underline decoration-zinc-600 underline-offset-2"
            >
              Terms &amp; Conditions
            </a>
            <button
              type="button"
              onClick={() => document.dispatchEvent(new Event('hh:open-consent'))}
              className="hover:text-white underline decoration-zinc-600 underline-offset-2"
            >
              Cookie settings
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
