import React, { useMemo, useState } from 'react';
import { Gift, PartyPopper } from 'lucide-react';
import { useCollection, createDocument } from '../../lib/cms/hooks';
import type { Giveaway } from '../../lib/cms/types';

export default function GiveawayBanner({ isDarkMode }: { isDarkMode: boolean }) {
  const { items: giveaways } = useCollection<Giveaway>('giveaways', undefined, 'desc', [
    { field: 'status', op: '==', value: 'live' },
  ]);
  const live = useMemo(() => giveaways[0], [giveaways]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!live) return null;

  const alreadyEntered = (() => {
    try {
      return localStorage.getItem(`profuse_giveaway_${live.id}`) === '1';
    } catch {
      return false;
    }
  })();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (honeypot) return;
    if (!name.trim() || !email.trim()) return;
    setBusy(true);
    setError('');
    try {
      await createDocument('giveaway_entries', {
        giveawayId: live.id,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        source: 'homepage',
      });
      try {
        localStorage.setItem(`profuse_giveaway_${live.id}`, '1');
      } catch {
        /* ignore */
      }
      setDone(true);
    } catch (err) {
      console.error(err);
      setError('Could not enter right now. Please try again later.');
    } finally {
      setBusy(false);
    }
  };

  const textPrimary = isDarkMode ? 'text-white' : 'text-[#1c1917]';
  const textSecondary = isDarkMode ? 'text-zinc-400' : 'text-zinc-600';

  return (
    <section aria-label="Giveaway" className="py-4">
      <div className={`relative overflow-hidden rounded-sm border border-[#d4af37]/40 ${isDarkMode ? 'bg-[#121215]' : 'bg-[#faf7ef]'} px-6 py-8 sm:px-10`}>
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#d4af37]/10 blur-2xl" />
        <div className="relative grid gap-6 md:grid-cols-[1fr_360px] md:items-center">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-[#d4af37]">
              <Gift className="h-4 w-4" /> Live giveaway
            </div>
            <h3 className={`mt-2 font-serif text-3xl font-light ${textPrimary}`}>{live.title}</h3>
            <p className={`mt-2 max-w-lg text-sm leading-relaxed ${textSecondary}`}>
              {live.description || `Win ${live.prize}. Enter your details below — one entry per person.`}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-[10px] uppercase tracking-widest text-zinc-500">
              <span>Prize: {live.prize}</span>
              {live.endsAt && <span>· Closes {new Date(live.endsAt).toLocaleDateString('en-ZA', { day: '2-digit', month: 'short' })}</span>}
            </div>
          </div>

          {done || alreadyEntered ? (
            <div className={`flex items-center gap-3 rounded-sm border border-[#d4af37]/30 px-4 py-5 text-sm ${textPrimary}`}>
              <PartyPopper className="h-5 w-5 text-[#d4af37]" /> You're entered. Good luck!
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Your name"
                className="w-full rounded-sm border border-zinc-300 bg-white/90 px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-[#d4af37]"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="Email address"
                className="w-full rounded-sm border border-zinc-300 bg-white/90 px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-[#d4af37]"
              />
              <input
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                className="hidden"
                aria-hidden="true"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-sm bg-[#d4af37] py-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-black hover:bg-[#e2c45c] disabled:opacity-60"
              >
                {busy ? 'Entering…' : 'Enter giveaway'}
              </button>
              {error && <p className="text-xs text-red-500">{error}</p>}
              <p className="text-[10px] leading-relaxed text-zinc-500">
                By entering you agree to receive the occasional Profuse email. Unsubscribe anytime.
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
