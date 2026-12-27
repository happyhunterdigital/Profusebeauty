/**
 * Consent-gated analytics loader (happyhunterdigital rule).
 *
 * Google Analytics 4 is only loaded when:
 *   1. a GA4 measurement ID is configured at build time through
 *      VITE_FIREBASE_MEASUREMENT_ID (or VITE_GA_MEASUREMENT_ID), AND
 *   2. the visitor has clicked Accept on the cookie banner (hasConsent()).
 *
 * Nothing is injected before Accept, after Decline, or when no ID is set.
 * Accept loads gtag immediately without a reload; withdrawing consent later
 * disables measurement via Google's ga-disable flag.
 */
import { getConsent, hasConsent, onConsentChange } from './consent';

const GA_ID_PATTERN = /^G-[A-Z0-9]{4,}$/i;

function resolveMeasurementId(): string | null {
  const env = import.meta.env as Record<string, string | undefined>;
  const raw = (env.VITE_FIREBASE_MEASUREMENT_ID || env.VITE_GA_MEASUREMENT_ID || '').trim();
  if (!raw || !GA_ID_PATTERN.test(raw)) return null;
  return raw;
}

let started = false;
let scriptLoaded = false;

function loadGtag(id: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const w = window as unknown as { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
  w.dataLayer = w.dataLayer || [];
  w.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments);
  };
  w.gtag('js', new Date());
  w.gtag('config', id, { anonymize_ip: true });

  if (scriptLoaded) return;
  scriptLoaded = true;
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  script.dataset.consentLoaded = 'analytics';
  document.head.appendChild(script);
}

function applyConsent(id: string, choice: string | null): void {
  const w = window as unknown as Record<string, unknown>;
  if (choice === 'accepted' && hasConsent()) {
    w[`ga-disable-${id}`] = false;
    loadGtag(id);
  } else {
    // Never load anything for declined / undecided visitors; stop hits if the
    // visitor withdraws consent after a script was already loaded.
    w[`ga-disable-${id}`] = true;
  }
}

/** Call once on app start. Safe when no measurement ID is configured. */
export function initConsentGatedAnalytics(): void {
  if (typeof window === 'undefined' || started) return;
  started = true;

  const id = resolveMeasurementId();
  if (!id) {
    // No GA4/Firebase measurement ID in the build config: stay silent.
    return;
  }

  applyConsent(id, getConsent());
  onConsentChange((choice) => applyConsent(id, choice));
}
