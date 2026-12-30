import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../../lib/firebase';
import { useCollection } from '../../lib/cms/hooks';
import { type CmsPopup, POPUP_THEMES } from '../../lib/cms/types';
import ChristmasEditPopup from './ChristmasEditPopup';

function seenKey(popup: CmsPopup): string {
  return `profuse_popup_${popup.frequency}_${popup.id}`;
}

function alreadySeen(popup: CmsPopup): boolean {
  try {
    if (popup.frequency === 'always') return false;
    if (popup.frequency === 'once-session') return sessionStorage.getItem(seenKey(popup)) === '1';
    const raw = localStorage.getItem(seenKey(popup));
    if (popup.frequency === 'once-week') {
      const seenAt = Number(raw);
      return Number.isFinite(seenAt) && Date.now() - seenAt < 7 * 24 * 60 * 60 * 1000;
    }
    return raw === new Date().toDateString();
  } catch {
    return false;
  }
}

function markSeen(popup: CmsPopup): void {
  try {
    if (popup.frequency === 'once-session') sessionStorage.setItem(seenKey(popup), '1');
    else if (popup.frequency === 'once-day') localStorage.setItem(seenKey(popup), new Date().toDateString());
    else if (popup.frequency === 'once-week') localStorage.setItem(seenKey(popup), String(Date.now()));
  } catch {
    /* storage can be unavailable in private modes */
  }
}

async function track(popupId: string, type: 'impression' | 'click'): Promise<void> {
  try {
    const callable = httpsCallable(functions, 'recordPopupEvent');
    await callable({ popupId, type });
  } catch {
    /* analytics is best-effort; never block the shopper */
  }
}

export default function PopupRenderer() {
  const { items: popups } = useCollection<CmsPopup>('popups', undefined, 'desc', [
    { field: 'status', op: '==', value: 'active' },
  ]);
  const [visible, setVisible] = useState<CmsPopup | null>(null);
  const [dismissed, setDismissed] = useState<string | null>(null);

  const path = typeof window !== 'undefined' ? window.location.pathname.replace(/\/$/, '') || '/' : '/';

  const candidate = useMemo(() => {
    return popups.find((popup) => {
      if (popup.status !== 'active') return false;
      if (dismissed === popup.id) return false;
      if (alreadySeen(popup)) return false;
      if (!popup.pages?.length) return true;
      return popup.pages.some((page) => {
        const normalized = page.replace(/\/$/, '') || '/';
        return normalized === path || (normalized !== '/' && path.startsWith(normalized));
      });
    }) || null;
  }, [popups, dismissed, path]);

  useEffect(() => {
    if (!candidate) return;
    let timer: number | undefined;
    let fired = false;

    const fire = () => {
      if (fired) return;
      fired = true;
      setVisible(candidate);
      markSeen(candidate);
      void track(candidate.id, 'impression');
    };

    if (candidate.trigger === 'on-load') {
      timer = window.setTimeout(fire, 400);
    } else if (candidate.trigger === 'delay') {
      timer = window.setTimeout(fire, Math.max(1, candidate.delaySeconds ?? 5) * 1000);
      // Match the original Christmas popup: also open on exit intent.
      const onLeave = (event: MouseEvent) => {
        if (event.clientY <= 0) {
          if (timer) window.clearTimeout(timer);
          fire();
          document.removeEventListener('mouseout', onLeave);
        }
      };
      document.addEventListener('mouseout', onLeave);
      return () => {
        if (timer) window.clearTimeout(timer);
        document.removeEventListener('mouseout', onLeave);
      };
    } else if (candidate.trigger === 'scroll') {
      const onScroll = () => {
        const doc = document.documentElement;
        const depth = ((window.scrollY + window.innerHeight) / Math.max(1, doc.scrollHeight)) * 100;
        if (depth >= (candidate.scrollPercent ?? 50)) {
          fire();
          window.removeEventListener('scroll', onScroll);
        }
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      return () => window.removeEventListener('scroll', onScroll);
    } else if (candidate.trigger === 'exit-intent') {
      const onLeave = (event: MouseEvent) => {
        if (event.clientY <= 0) {
          fire();
          document.removeEventListener('mouseout', onLeave);
        }
      };
      document.addEventListener('mouseout', onLeave);
      return () => document.removeEventListener('mouseout', onLeave);
    }

    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [candidate]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && visible) close();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [visible]);

  const close = () => {
    if (visible) setDismissed(visible.id);
    setVisible(null);
  };

  if (!visible) return null;
  if (visible.template === 'christmas-edit') {
    return <ChristmasEditPopup popup={visible} onClose={close} />;
  }
  const theme = POPUP_THEMES[visible.theme] || POPUP_THEMES.minimal;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={visible.name}
        onClick={(event) => event.stopPropagation()}
        className={`relative w-full max-w-md overflow-hidden rounded-lg p-7 shadow-2xl ${theme.wrapper}`}
      >
        <button
          onClick={close}
          aria-label="Close popup"
          className="absolute right-3 top-3 rounded p-1 opacity-60 transition-opacity hover:opacity-100"
        >
          <X className="h-4 w-4" />
        </button>
        {visible.imageUrl && (
          <img src={visible.imageUrl} alt="" className="mb-4 max-h-48 w-full rounded object-cover" />
        )}
        <h3 className={`text-2xl leading-snug ${theme.headline}`}>{visible.headline}</h3>
        {visible.body && <p className={`mt-2 text-sm leading-relaxed ${theme.body}`}>{visible.body}</p>}
        <a
          href={visible.ctaUrl || '/'}
          onClick={() => void track(visible.id, 'click')}
          className={`mt-5 inline-block rounded px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors ${theme.button}`}
        >
          {visible.ctaLabel || 'Shop now'}
        </a>
      </div>
    </div>
  );
}
