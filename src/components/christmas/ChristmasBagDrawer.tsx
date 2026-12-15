// File: src/components/christmas/ChristmasBagDrawer.tsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  CreditCard,
  Gift,
  Landmark,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import { motion } from 'framer-motion';
import {
  ChristmasBagLine,
  CHRISTMAS_DELIVERY_FEE,
  EFT_DETAILS,
  FREE_DELIVERY_THRESHOLD,
  cld,
  rand,
  whatsappLink,
} from '../../data/christmas';
import PayfastCheckout from '../PayfastCheckout';

type CheckoutMethod = 'payfast' | 'eft' | 'ozow' | 'whatsapp';

interface ChristmasBagDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: ChristmasBagLine[];
  onUpdateQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  onBrowse: () => void;
}

const METHOD_META: {
  id: CheckoutMethod;
  label: string;
  hint: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'payfast',
    label: 'Card / Instant EFT',
    hint: 'Secure hosted checkout',
    icon: <CreditCard className="h-4 w-4" />,
  },
  {
    id: 'eft',
    label: 'Direct EFT',
    hint: 'FNB bank transfer',
    icon: <Landmark className="h-4 w-4" />,
  },
  {
    id: 'ozow',
    label: 'Ozow',
    hint: 'Link sent on WhatsApp',
    icon: <Zap className="h-4 w-4" />,
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp order',
    hint: 'Chat to place your order',
    icon: <MessageCircle className="h-4 w-4" />,
  },
];

const selectionText = (line: ChristmasBagLine) =>
  Object.entries(line.selections)
    .map(([key, value]) => `${line.selectorLabels[key] || key}: ${value}`)
    .join(' · ');

export default function ChristmasBagDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onRemove,
  onBrowse,
}: ChristmasBagDrawerProps) {
  const [method, setMethod] = useState<CheckoutMethod | null>(null);
  const [payfastOpen, setPayfastOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [details, setDetails] = useState({ name: '', phone: '', address: '' });
  const [orderRef] = useState(
    () => `${EFT_DETAILS.referencePrefix}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
  );

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onClose]);

  const subtotal = useMemo(
    () => items.reduce((sum, line) => sum + line.price * line.qty, 0),
    [items],
  );
  const delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : CHRISTMAS_DELIVERY_FEE;
  const total = subtotal + delivery;
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100);
  const detailsComplete = Boolean(
    details.name.trim() && details.phone.trim() && details.address.trim(),
  );

  const orderLines = items
    .map((line) => {
      const options = selectionText(line);
      return `• ${line.name}${options ? ` (${options})` : ''} ×${line.qty} — ${rand(
        line.price * line.qty,
      )}`;
    })
    .join('\n');

  const customerBlock = `Name: ${details.name || '—'}\nPhone: ${details.phone || '—'}\nDelivery address: ${
    details.address || '—'
  }\nOrder ref: ${orderRef}`;

  const totalsBlock = `Subtotal: ${rand(subtotal)}\nDelivery: ${
    delivery === 0 ? 'FREE' : rand(delivery)
  }\nTotal: ${rand(total)}`;

  const buildWhatsAppMessage = (intro: string) =>
    whatsappLink(
      `Hi Profuse Beauty! ${intro}\n\n${orderLines}\n\n${totalsBlock}\n\n${customerBlock}`,
    );

  const copyEftDetails = async () => {
    const text = `Profuse Beauty Christmas order ${orderRef}\n${EFT_DETAILS.accountName}\nBank: ${EFT_DETAILS.bank}\nAccount number: ${EFT_DETAILS.accountNumber}\nBranch code: ${EFT_DETAILS.branchCode}\nAmount: ${rand(total)}\nReference: ${orderRef}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const canProceed = items.length > 0 && detailsComplete && method !== null;

  const handlePrimaryAction = () => {
    if (!canProceed || !method) return;
    if (method === 'payfast') {
      setPayfastOpen(true);
      return;
    }
    if (method === 'eft') {
      window.open(
        buildWhatsAppMessage(
          `I've paid by EFT for my Christmas order (${orderRef}) and I'm sending my proof of payment now.`,
        ),
        '_blank',
        'noopener,noreferrer',
      );
      return;
    }
    if (method === 'ozow') {
      window.open(
        buildWhatsAppMessage(
          'Please send me a secure Ozow payment link for my Christmas order.',
        ),
        '_blank',
        'noopener,noreferrer',
      );
      return;
    }
    window.open(
      buildWhatsAppMessage('I would like to place this Christmas order, please.'),
      '_blank',
      'noopener,noreferrer',
    );
  };

  const primaryLabel = (() => {
    if (!method) return 'Choose a payment method';
    if (!detailsComplete) return 'Add delivery details to continue';
    if (method === 'payfast') return `Pay ${rand(total)} securely`;
    if (method === 'eft') return 'Send proof of payment';
    if (method === 'ozow') return 'Request Ozow link';
    return 'Send order on WhatsApp';
  })();

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-[120] flex justify-end" role="presentation">
        <button
          type="button"
          aria-label="Close shopping bag"
          onClick={onClose}
          className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        />

        <motion.aside
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          role="dialog"
          aria-modal="true"
          aria-label="Christmas shopping bag"
          className="relative flex h-full w-full max-w-md flex-col border-l border-[#D4AF37]/25 bg-[#0B0B0D] shadow-2xl"
        >
          <header className="flex items-center justify-between border-b border-[#D4AF37]/20 px-5 py-4">
            <div>
              <p className="font-inter text-[9px] uppercase tracking-[0.24em] text-[#D4AF37]">
                Christmas Edit
              </p>
              <h2 className="mt-0.5 flex items-center gap-2 font-serif text-xl text-[#F3E5AB]">
                <ShoppingBag className="h-4.5 w-4.5 text-[#D4AF37]" />
                Your Gift Bag
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#D4AF37]/25 p-2 text-[#F3E5AB]/70 transition-colors hover:border-[#D4AF37] hover:text-[#F3E5AB]"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto px-5 py-5">
            {items.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/5">
                  <Gift className="h-7 w-7 text-[#D4AF37]" />
                </div>
                <p className="mt-4 font-serif text-lg text-[#F3E5AB]">Your bag is waiting</p>
                <p className="mt-1 max-w-[15rem] font-inter text-xs leading-relaxed text-[#F3E5AB]/50">
                  Add a Christmas combo and we will keep it here for you.
                </p>
                <button
                  type="button"
                  onClick={onBrowse}
                  className="mt-5 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F3E5AB] px-6 py-3 font-inter text-[10px] font-black uppercase tracking-[0.16em] text-[#08080A]"
                >
                  Browse the combos
                </button>
              </div>
            ) : (
              <>
                {/* Free delivery progress */}
                <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#121215] p-4">
                  <div className="flex items-center gap-2">
                    <Truck className="h-4 w-4 text-[#D4AF37]" />
                    <p className="font-inter text-[10px] font-bold uppercase tracking-[0.12em] text-[#F3E5AB]/80">
                      {remainingForFree === 0
                        ? 'Free nationwide delivery unlocked'
                        : `${rand(remainingForFree)} away from free delivery`}
                    </p>
                  </div>
                  <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#08080A]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F3E5AB] transition-all duration-500"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="mt-2 font-inter text-[9px] text-[#F3E5AB]/40">
                    Free delivery on orders over {rand(FREE_DELIVERY_THRESHOLD)}.
                  </p>
                </div>

                {/* Lines */}
                <ul className="mt-5 space-y-4">
                  {items.map((line) => (
                    <li
                      key={line.key}
                      className="flex gap-3 border-b border-[#D4AF37]/10 pb-4 last:border-0"
                    >
                      <img
                        src={cld(line.image, 'q_auto,f_auto,w_160')}
                        alt={line.name}
                        className="h-20 w-16 shrink-0 rounded-xl border border-[#D4AF37]/20 object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-serif text-sm leading-tight text-[#F3E5AB]">
                            {line.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => onRemove(line.key)}
                            aria-label={`Remove ${line.name}`}
                            className="text-[#F3E5AB]/35 transition-colors hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="mt-1 font-inter text-[9px] leading-relaxed text-[#D4AF37]/80">
                          {selectionText(line)}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center gap-2 rounded-lg border border-[#D4AF37]/20 px-1.5 py-1">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(line.key, -1)}
                              aria-label="Decrease quantity"
                              className="text-[#F3E5AB]/60 hover:text-[#F3E5AB]"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-4 text-center font-inter text-[10px] text-[#F3E5AB]">
                              {line.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(line.key, 1)}
                              aria-label="Increase quantity"
                              className="text-[#F3E5AB]/60 hover:text-[#F3E5AB]"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="font-inter text-xs font-bold text-[#D4AF37]">
                            {rand(line.price * line.qty)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                {/* Delivery details */}
                <div className="mt-5">
                  <p className="font-inter text-[9px] font-bold uppercase tracking-[0.2em] text-[#F3E5AB]/50">
                    Delivery details
                  </p>
                  <div className="mt-2 space-y-2">
                    <input
                      type="text"
                      value={details.name}
                      onChange={(event) =>
                        setDetails((prev) => ({ ...prev, name: event.target.value }))
                      }
                      placeholder="Full name"
                      autoComplete="name"
                      className="w-full rounded-xl border border-[#D4AF37]/20 bg-[#121215] px-3.5 py-2.5 font-inter text-xs text-[#F3E5AB] outline-none placeholder:text-[#F3E5AB]/25 focus:border-[#D4AF37]"
                    />
                    <input
                      type="tel"
                      value={details.phone}
                      onChange={(event) =>
                        setDetails((prev) => ({ ...prev, phone: event.target.value }))
                      }
                      placeholder="Phone number"
                      autoComplete="tel"
                      className="w-full rounded-xl border border-[#D4AF37]/20 bg-[#121215] px-3.5 py-2.5 font-inter text-xs text-[#F3E5AB] outline-none placeholder:text-[#F3E5AB]/25 focus:border-[#D4AF37]"
                    />
                    <textarea
                      value={details.address}
                      onChange={(event) =>
                        setDetails((prev) => ({ ...prev, address: event.target.value }))
                      }
                      placeholder="Delivery address (street, suburb, city, postal code)"
                      rows={2}
                      autoComplete="street-address"
                      className="w-full resize-none rounded-xl border border-[#D4AF37]/20 bg-[#121215] px-3.5 py-2.5 font-inter text-xs text-[#F3E5AB] outline-none placeholder:text-[#F3E5AB]/25 focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                {/* Payment method */}
                <div className="mt-5">
                  <p className="font-inter text-[9px] font-bold uppercase tracking-[0.2em] text-[#F3E5AB]/50">
                    How would you like to pay?
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {METHOD_META.map((option) => {
                      const active = method === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setMethod(option.id)}
                          aria-pressed={active}
                          className={`flex items-start gap-2 rounded-xl border p-3 text-left transition-colors ${
                            active
                              ? 'border-[#D4AF37] bg-[#D4AF37]/10'
                              : 'border-[#D4AF37]/15 bg-[#121215] hover:border-[#D4AF37]/40'
                          }`}
                        >
                          <span className={active ? 'text-[#D4AF37]' : 'text-[#F3E5AB]/45'}>
                            {option.icon}
                          </span>
                          <span>
                            <span className="block font-inter text-[10px] font-bold text-[#F3E5AB]">
                              {option.label}
                            </span>
                            <span className="mt-0.5 block font-inter text-[8px] leading-snug text-[#F3E5AB]/40">
                              {option.hint}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Method panel */}
                {method === 'eft' && (
                  <div className="mt-3 rounded-2xl border border-[#D4AF37]/25 bg-[#121215] p-4">
                    <p className="font-inter text-[9px] font-bold uppercase tracking-[0.18em] text-[#D4AF37]">
                      EFT details · use {orderRef}
                    </p>
                    <dl className="mt-2 space-y-1 font-inter text-[10px] text-[#F3E5AB]/70">
                      <div className="flex justify-between gap-3">
                        <dt className="text-[#F3E5AB]/40">Account</dt>
                        <dd className="text-right">{EFT_DETAILS.accountName}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-[#F3E5AB]/40">Bank</dt>
                        <dd>{EFT_DETAILS.bank}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-[#F3E5AB]/40">Account no.</dt>
                        <dd className="font-mono">{EFT_DETAILS.accountNumber}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-[#F3E5AB]/40">Branch code</dt>
                        <dd className="font-mono">{EFT_DETAILS.branchCode}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-[#F3E5AB]/40">Reference</dt>
                        <dd className="font-mono text-[#F3E5AB]">{orderRef}</dd>
                      </div>
                    </dl>
                    <button
                      type="button"
                      onClick={copyEftDetails}
                      className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#D4AF37]/30 px-3 py-2 font-inter text-[9px] font-bold uppercase tracking-[0.14em] text-[#F3E5AB]/80 hover:bg-[#D4AF37]/10"
                    >
                      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copied ? 'Copied' : 'Copy bank details'}
                    </button>
                  </div>
                )}

                {method === 'ozow' && (
                  <div className="mt-3 rounded-2xl border border-[#D4AF37]/25 bg-[#121215] p-4 font-inter text-[10px] leading-relaxed text-[#F3E5AB]/60">
                    Tap <span className="text-[#F3E5AB]">Request Ozow link</span> and we will send a
                    secure Ozow payment link to this WhatsApp chat. Your bag stays reserved while
                    you pay.
                  </div>
                )}

                {method === 'whatsapp' && (
                  <div className="mt-3 rounded-2xl border border-[#D4AF37]/25 bg-[#121215] p-4 font-inter text-[10px] leading-relaxed text-[#F3E5AB]/60">
                    We will open WhatsApp with your combos, shades, totals and delivery details
                    already written out. Just hit send — a stylist will confirm stock and payment.
                  </div>
                )}

                {method === 'payfast' && (
                  <div className="mt-3 rounded-2xl border border-[#D4AF37]/25 bg-[#121215] p-4 font-inter text-[10px] leading-relaxed text-[#F3E5AB]/60">
                    You will be redirected to Payfast&apos;s secure hosted page to pay by card or
                    Instant EFT. Your reference is{' '}
                    <span className="font-mono text-[#F3E5AB]">{orderRef}</span>.
                  </div>
                )}
              </>
            )}
          </div>

          {items.length > 0 && (
            <footer className="border-t border-[#D4AF37]/20 bg-[#08080A] px-5 py-4">
              <div className="space-y-1.5 font-inter text-[11px]">
                <div className="flex justify-between text-[#F3E5AB]/55">
                  <span>Subtotal</span>
                  <span>{rand(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#F3E5AB]/55">
                  <span className="inline-flex items-center gap-1.5">
                    <Truck className="h-3 w-3" /> Delivery
                  </span>
                  <span className={delivery === 0 ? 'text-emerald-300' : undefined}>
                    {delivery === 0 ? 'FREE' : rand(delivery)}
                  </span>
                </div>
                <div className="flex items-end justify-between border-t border-[#D4AF37]/15 pt-2">
                  <span className="font-inter text-[10px] font-bold uppercase tracking-[0.16em] text-[#F3E5AB]/70">
                    Total
                  </span>
                  <span className="font-serif text-2xl font-bold text-[#D4AF37]">
                    {rand(total)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handlePrimaryAction}
                disabled={!canProceed}
                className={`mt-3 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 font-inter text-[11px] font-black uppercase tracking-[0.14em] transition-all ${
                  canProceed
                    ? 'bg-gradient-to-r from-[#D4AF37] to-[#F3E5AB] text-[#08080A] hover:shadow-[0_14px_35px_-14px_rgba(212,175,55,0.85)]'
                    : 'cursor-not-allowed border border-[#D4AF37]/20 bg-[#121215] text-[#F3E5AB]/35'
                }`}
              >
                {primaryLabel}
                {canProceed && <ArrowRight className="h-4 w-4" />}
              </button>
              <p className="mt-2 text-center font-inter text-[8px] uppercase tracking-[0.14em] text-[#F3E5AB]/30">
                Secure checkout · Nationwide courier · 30-day shade swaps
              </p>
            </footer>
          )}
        </motion.aside>
      </div>

      {payfastOpen && (
        <PayfastCheckout
          amount={total}
          itemName={`Profuse Beauty Christmas Order ${orderRef}`.slice(0, 100)}
          itemDescription={`${orderLines.replace(/\n/g, ' | ')} | ${customerBlock.replace(
            /\n/g,
            ', ',
          )}`.slice(0, 240)}
          onCancel={() => setPayfastOpen(false)}
          orderRef={orderRef}
          returnPath={`/thanks?ref=${orderRef}`}
          cancelPath="/christmas"
        />
      )}
    </>
  );
}
