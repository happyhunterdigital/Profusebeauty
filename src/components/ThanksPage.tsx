import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Copy, MessageCircle, ShoppingBag, Truck } from 'lucide-react';
import {
  CHRISTMAS_BAG_STORAGE_KEY,
  STORE_PHONE_DISPLAY,
  whatsappLink,
} from '../data/christmas';

interface ThanksPageProps {
  /** Payfast m_payment_id, passed back as ?ref=. */
  orderRef: string | null;
  onBackToStore: () => void;
  onShopChristmas: () => void;
}

/**
 * Landing page after Payfast. Payfast redirects with no query string, so the
 * reference we hand it as m_payment_id is carried in our own return_path
 * (/thanks?ref=PB-XMAS-…). Card and Instant EFT payments are confirmed by the
 * payfastWebhook ITN, so this page never claims more than "payment received".
 */
export default function ThanksPage({ orderRef, onBackToStore, onShopChristmas }: ThanksPageProps) {
  const [copied, setCopied] = useState(false);
  const isChristmasOrder = !!orderRef && orderRef.startsWith('PB-XMAS');

  useEffect(() => {
    document.title = 'Payment received | Profuse Beauty';
  }, []);

  // A completed payment means the bag it came from is done. Only clear the bag
  // that matches this order, so a store purchase never empties a gift bag.
  useEffect(() => {
    try {
      if (isChristmasOrder) {
        localStorage.removeItem(CHRISTMAS_BAG_STORAGE_KEY);
      } else if (orderRef) {
        localStorage.removeItem('profuse_beauty_cart');
      }
    } catch {
      /* storage unavailable — nothing to clear */
    }
  }, [isChristmasOrder, orderRef]);

  const copyRef = async () => {
    if (!orderRef) return;
    try {
      await navigator.clipboard.writeText(orderRef);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const confirmMessage = orderRef
    ? `Hi Profuse Beauty! I've just paid for order ${orderRef}. Please confirm my order and delivery details.`
    : 'Hi Profuse Beauty! I have just paid for an order and would like to confirm my delivery details.';

  return (
    <main
      aria-label="Payment confirmation"
      className="relative isolate flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#08080A] px-5 py-16"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-[-12%] h-96 w-96 -translate-x-1/2 rounded-full bg-[#D4AF37]/15 blur-[130px]" />
        <div className="absolute bottom-[-10%] right-[-8%] h-72 w-72 rounded-full bg-[#D4AF37]/10 blur-[120px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="relative w-full max-w-xl overflow-hidden rounded-[1.9rem] border border-[#D4AF37]/30 bg-[#121215]/95 p-7 text-center shadow-[0_40px_120px_-50px_rgba(0,0,0,0.95)] sm:p-10"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#D4AF37]/45 bg-[#D4AF37]/12">
          <Check className="h-7 w-7 text-[#D4AF37]" />
        </div>

        <p className="mt-6 font-inter text-[9px] font-bold uppercase tracking-[0.28em] text-[#D4AF37]">
          Payment received
        </p>
        <h1 className="mt-3 font-serif text-[clamp(2rem,6vw,2.9rem)] font-semibold leading-[1.02] text-[#F3E5AB]">
          Thank you,
          <br />
          <span className="italic text-[#D4AF37]">gorgeous.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-sm font-inter text-sm leading-relaxed text-[#F3E5AB]/65">
          Your payment was accepted and your order is queued. We&rsquo;ll send your confirmation on
          WhatsApp during business hours, then courier nationwide in 2&ndash;5 working days.
        </p>

        {orderRef && (
          <div className="mt-6 rounded-2xl border border-[#D4AF37]/20 bg-[#08080A]/70 px-4 py-3">
            <p className="font-inter text-[8px] font-bold uppercase tracking-[0.24em] text-[#F3E5AB]/45">
              Your order reference
            </p>
            <div className="mt-1.5 flex items-center justify-center gap-2">
              <span className="font-mono text-sm font-bold tracking-wide text-[#F3E5AB]">
                {orderRef}
              </span>
              <button
                type="button"
                onClick={copyRef}
                aria-label="Copy order reference"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#D4AF37]/30 text-[#D4AF37] transition-colors hover:bg-[#D4AF37]/15"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        )}

        <div className="mt-7 flex flex-col gap-3">
          <a
            href={whatsappLink(confirmMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#D4AF37] via-[#F3E5AB] to-[#D4AF37] px-6 py-3.5 font-inter text-[11px] font-black uppercase tracking-[0.18em] text-[#08080A] shadow-[0_14px_40px_-14px_rgba(212,175,55,0.85)] transition-transform hover:-translate-y-0.5"
          >
            <MessageCircle className="h-4 w-4" />
            Confirm on WhatsApp
          </a>
          {isChristmasOrder ? (
            <button
              type="button"
              onClick={onShopChristmas}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-[#D4AF37]/35 px-6 py-3.5 font-inter text-[11px] font-bold uppercase tracking-[0.18em] text-[#F3E5AB] transition-colors hover:border-[#D4AF37] hover:bg-[#D4AF37]/10"
            >
              <ShoppingBag className="h-4 w-4" />
              Shop the Christmas combos
            </button>
          ) : (
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-[#D4AF37]/35 px-6 py-3.5 font-inter text-[11px] font-bold uppercase tracking-[0.18em] text-[#F3E5AB] transition-colors hover:border-[#D4AF37] hover:bg-[#D4AF37]/10"
            >
              <ArrowRight className="h-4 w-4" />
              Back to the store
            </button>
          )}
        </div>

        <div className="mt-7 grid gap-2 border-t border-[#D4AF37]/15 pt-5 font-inter text-[10px] text-[#F3E5AB]/45">
          <p className="inline-flex items-center justify-center gap-2">
            <Truck className="h-3.5 w-3.5 text-[#D4AF37]/80" />
            Nationwide courier &middot; tracking shared on WhatsApp
          </p>
          <p>
            Closed the payment page early? Nothing was charged &mdash; message us on{' '}
            <a
              href={whatsappLink(confirmMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#D4AF37] underline decoration-[#D4AF37]/40 underline-offset-2"
            >
              +27 60 101 6673
            </a>{' '}
            and we&rsquo;ll send a fresh link.
          </p>
        </div>
      </motion.div>

      <p className="relative mt-8 font-inter text-[10px] uppercase tracking-[0.2em] text-[#F3E5AB]/30">
        Profuse Beauty Cosmetics &middot; {STORE_PHONE_DISPLAY}
      </p>
    </main>
  );
}
