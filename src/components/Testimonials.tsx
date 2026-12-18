import React, { useMemo, useState } from 'react';
import { Heart, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import { doc, increment, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useCollection } from '../lib/cms/hooks';
import type { CmsTestimonial, GoogleReview } from '../lib/cms/types';

interface TestimonialsProps {
  isDarkMode: boolean;
}

const FALLBACK: { author: string; role: string; quote: string; rating: number }[] = [
  {
    author: 'Sarah J.',
    role: 'Verified Buyer',
    rating: 5,
    quote:
      'The waterproof makeup remover is absolutely unmatched. It literally melts away my heaviest waterproof mascara without any harsh rubbing. My skin feels so soft afterwards!',
  },
  {
    author: 'Nomvula M.',
    role: 'Masterclass Attendee',
    rating: 5,
    quote:
      'The 1-on-1 masterclass in Pretoria changed how I do my makeup forever. Marcia was incredibly patient and tailored everything exactly to my complex skin tone.',
  },
  {
    author: 'Chloe K.',
    role: 'Verified Buyer',
    rating: 5,
    quote:
      "I've struggled for years to find a foundation that matches my undertone without causing breakouts. The virtual try-on paired with the botanical ingredients is pure genius.",
  },
];

const LIKED_KEY = 'profuse_liked_testimonials';

function readLiked(): string[] {
  try {
    const raw = localStorage.getItem(LIKED_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function Stars({ rating, size = 16 }: { rating: number; size?: number }) {
  return (
    <span className="inline-flex gap-1 text-[#d4af37]">
      {[1, 2, 3, 4, 5].map((value) => (
        <Star key={value} size={size} fill={value <= rating ? 'currentColor' : 'none'} />
      ))}
    </span>
  );
}

export default function Testimonials({ isDarkMode }: TestimonialsProps) {
  const bgPrimary = isDarkMode ? 'bg-[#1c1917]' : 'bg-[#f5f5f4]';
  const textPrimary = isDarkMode ? 'text-white' : 'text-[#1c1917]';
  const textSecondary = isDarkMode ? 'text-[#e7e5e4]' : 'text-zinc-600';
  const border = isDarkMode ? 'border-white/5' : 'border-black/5';

  const { items: testimonials } = useCollection<CmsTestimonial>('testimonials', undefined, 'desc', [
    { field: 'status', op: '==', value: 'published' },
  ]);
  const { items: googleReviews } = useCollection<GoogleReview>('google_reviews', 'syncedAt', 'desc');
  const [liked, setLiked] = useState<string[]>(readLiked);
  const [localLikes, setLocalLikes] = useState<Record<string, number>>({});

  const published = useMemo(
    () => testimonials.filter((entry) => entry.status === 'published').slice(0, 6),
    [testimonials],
  );

  const like = async (entry: { id: string; likes?: number }) => {
    if (liked.includes(entry.id)) return;
    const next = [...liked, entry.id];
    setLiked(next);
    setLocalLikes((current) => ({ ...current, [entry.id]: (current[entry.id] ?? entry.likes ?? 0) + 1 }));
    try {
      localStorage.setItem(LIKED_KEY, JSON.stringify(next));
      await updateDoc(doc(db, 'testimonials', entry.id), { likes: increment(1) });
    } catch (error) {
      console.warn('Could not persist the like', error);
    }
  };

  const cards = published.length
    ? published.map((entry) => ({
        id: entry.id,
        author: entry.author,
        role: entry.role || (entry.source === 'google' ? 'Google review' : 'Verified Buyer'),
        quote: entry.quote,
        rating: entry.rating,
        likes: localLikes[entry.id] ?? entry.likes ?? 0,
        live: true,
      }))
    : FALLBACK.map((entry, index) => ({
        id: `fallback-${index}`,
        author: entry.author,
        role: entry.role,
        quote: entry.quote,
        rating: entry.rating,
        likes: 0,
        live: false,
      }));

  const googleAverage = googleReviews.length
    ? googleReviews.reduce((sum, review) => sum + (review.rating || 0), 0) / googleReviews.length
    : 0;

  return (
    <section id="trust-signals" aria-label="Customer Testimonials" className="py-8">
      <div className="text-center max-w-2xl mx-auto space-y-4 mb-12">
        <span className="text-[10px] font-mono uppercase tracking-widest text-[#d4af37]">Verified Client Results</span>
        <h3 className={`text-3xl font-serif font-light ${textPrimary}`}>The Profuse Beauty Standard</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {cards.map((entry, index) => {
          const isLiked = liked.includes(entry.id);
          return (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.08 }}
              className={`${bgPrimary} border ${border} p-8 flex flex-col justify-between ${index > 2 ? 'hidden lg:flex' : ''}`}
            >
              <div className="space-y-4">
                <Stars rating={entry.rating} />
                <p className={`text-sm ${textSecondary} leading-relaxed tracking-wide italic`}>
                  "{entry.quote}"
                </p>
              </div>
              <div className="mt-8 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-black rounded-full flex items-center justify-center text-[#d4af37] font-serif font-bold">
                    {entry.author
                      .split(/\s+/)
                      .map((part) => part[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div>
                    <div className={`text-xs font-bold ${textPrimary}`}>{entry.author}</div>
                    <div className="text-[10px] text-zinc-500 uppercase tracking-widest">{entry.role}</div>
                  </div>
                </div>
                {entry.live && (
                  <button
                    type="button"
                    onClick={() => like(entry)}
                    disabled={isLiked}
                    aria-label={isLiked ? 'Already liked' : 'Like this testimonial'}
                    className={`inline-flex items-center gap-1.5 rounded px-2 py-1 text-[10px] font-bold uppercase tracking-wider transition-colors ${
                      isLiked
                        ? 'text-[#d4af37]'
                        : isDarkMode
                          ? 'text-zinc-500 hover:text-[#d4af37]'
                          : 'text-zinc-400 hover:text-[#b8960f]'
                    }`}
                  >
                    <Heart size={13} fill={isLiked ? 'currentColor' : 'none'} />
                    {entry.likes}
                  </button>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {googleReviews.length > 0 && (
        <div className="mt-12">
          <div className="mb-5 flex items-center justify-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-zinc-300 text-sm font-bold text-[#4285F4]">
              G
            </span>
            <span className={`text-sm font-medium ${textPrimary}`}>Google reviews</span>
            <Stars rating={Math.round(googleAverage)} size={13} />
            <span className="text-xs text-zinc-500">{googleAverage.toFixed(1)} average</span>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {googleReviews.slice(0, 3).map((review) => (
              <div key={review.id} className={`${bgPrimary} border ${border} p-5`}>
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold ${textPrimary}`}>{review.authorName}</span>
                  <Stars rating={review.rating} size={12} />
                </div>
                <p className={`mt-2 line-clamp-4 text-xs leading-relaxed ${textSecondary}`}>{review.text}</p>
                {review.relativeTime && <p className="mt-2 text-[10px] uppercase tracking-wider text-zinc-500">{review.relativeTime}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
