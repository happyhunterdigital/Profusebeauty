import React, { useEffect, useRef } from 'react';
import './christmasEdit.css';
import type { CmsPopup } from '../../lib/cms/types';

/**
 * Faithful port of "The Christmas Edit" popup used on the WordPress store:
 * same layout, typography, palette and copy slots, now driven by CMS data.
 */
export default function ChristmasEditPopup({
  popup,
  onClose,
}: {
  popup: CmsPopup;
  onClose: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    rootRef.current?.querySelector<HTMLElement>('.pb-close')?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !rootRef.current) return;
      const focusable = rootRef.current.querySelectorAll<HTMLElement>('a[href], button');
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previous?.focus?.();
    };
  }, []);

  return (
    <div
      id="pb-xmas"
      role="dialog"
      aria-modal="true"
      aria-label={popup.name}
      ref={rootRef}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="pb-card">
        <button className="pb-close" type="button" aria-label="Close" onClick={onClose}>
          &#215;
        </button>
        {popup.imageUrl && (
          <img
            className="pb-hero"
            src={popup.imageUrl}
            alt="Profuse Beauty models wearing the Christmas Edit looks"
          />
        )}
        <div className="pb-body">
          {popup.logoUrl && <img className="pb-logo" src={popup.logoUrl} alt="Profuse Beauty" />}
          <h2 className="pb-title">{popup.headline}</h2>
          <p className="pb-sub">{popup.body}</p>
          {(popup.items || []).length > 0 && (
            <ul className="pb-combos">
              {(popup.items || []).map((item, index) => (
                <li key={`${item.name}-${index}`}>
                  <span>
                    <span className="pb-name">{item.name}</span>
                    {item.was && <span className="pb-was">{item.was}</span>}
                  </span>
                  <span className="pb-price">{item.price}</span>
                </li>
              ))}
            </ul>
          )}
          <a className="pb-cta" href={popup.ctaUrl || '/'} onClick={onClose}>
            {popup.ctaLabel || 'Shop now'}
          </a>
          {popup.note && <p className="pb-note">{popup.note}</p>}
          <button className="pb-dismiss" type="button" onClick={onClose}>
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}
