# Agent instructions

## Consent-gated third-party scripts (mandatory)

No analytics, tracking pixel, advertising tag, session-replay tool, or other non-essential third-party script may load, initialise, make a request, or store an identifier until the visitor clicks **Accept** on the cookie banner. Declining, dismissing, or ignoring loads nothing optional. Accept must load immediately without a reload.

- Use the first-party consent helper (`hasConsent()` / `HHConsent`) or declare HTML scripts as `<script type="text/plain" data-consent="analytics" data-src="...">`.
- Never put a tracker in `index.html`, a Next.js root layout, or a module that runs on page load.
- Strictly necessary first-party code (routing, auth, cart, product Firebase) is exempt but must be documented in `CONSENT.md`.
- Run `node scripts/consent-audit.mjs` and keep `.github/workflows/consent-audit.yml` green before finishing any change that touches scripts, analytics, or the cookie banner.

Full policy: `CONSENT.md` in this repository and the `consent-gated-analytics` skill at the happyhunterdigital workspace root.

## Design rules: luxury editorial, not SaaS (mandatory)

Read `DESIGN_RULES.md` before designing or restyling any page. In short, never on Profuse Beauty surfaces:

- No pricing-tier checkmarks (✓), sparkle icons/emojis (✨), or repetitive uppercase eyebrow labels above every heading or card. Product contents use "What's inside" hairline rows instead.
- No uniform card grids. Prefer borderless editorial layouts, 1px hairline dividers (`rgba(255,255,255,0.08)`), captions under sharp/`4px`-corner photography, and asymmetric or staggered rhythm over identical dark rounded boxes.
- Strict palette discipline: black `#08080A`, charcoal `#121215`, gold `#D4AF37`, champagne `#F3E5AB`. Never use bright third-party brand colours (for example neon WhatsApp `#25D366`) as button fills; WhatsApp gets a muted green icon (`#7D9B84`) on charcoal or gold-bordered buttons only.
- Buttons and badges use refined `4px` to `6px` corners, not full pills. The trust strip appears once, directly below the hero, and is never duplicated in hero footers or under product cards.
