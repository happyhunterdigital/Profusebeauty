# Profusebeauty - Agent Instructions

<!--
Keep this file under ~150 lines. It is always loaded for this repo.
Only repo-specific facts belong here: universal rules live in ~/.config/opencode/AGENTS.md.
Deep reference goes in docs/ and is linked below with one line per file.
-->

## What this is

Profuse Beauty is a premium South African beauty storefront: product catalogue, shade matching and virtual try-on, cart and Payfast checkout, blog and admin editors, plus Firebase Cloud Functions for Payfast signatures/webhooks and the beauty chat assistant. A Vite single-page app is deployed to Firebase Hosting on project `profusebeauty-682fb` (default branch `main`).

## Stack

- Vite 6 + React 19 + TypeScript 5.6 SPA; Tailwind CSS 4 (`@tailwindcss/vite`), framer-motion, lucide-react, firebase 13, `@mediapipe/tasks-vision`
- Cloud Functions in `functions/` (Node 22, `firebase-functions` v2, `firebase-admin`), region `us-central1`
- Firebase project `profusebeauty-682fb`: Hosting (`dist` + SPA rewrite), Firestore rules, Hosting headers with CSP, Functions secrets
- npm lockfiles: `package-lock.json` and `functions/package-lock.json`

## Commands

| Task | Command |
|---|---|
| Install | `npm install` and `npm --prefix functions install` |
| Dev | `npm run dev` |
| Build | `npm run build` (`tsc && vite build`) |
| Functions build | `npm --prefix functions run build` (`tsc`) |
| Preview | `npm run preview` |
| Lint / Typecheck | none separate - `npm run build` runs `tsc`; no lint script |
| Test | none configured |
| Content reseed | `npm run reseed` / `npm run reseed:blog` (admin scripts; use deliberately) |
| **Verify (required before done)** | `npm run build && npm --prefix functions run build` (+ `node scripts/consent-audit.mjs` when touching scripts, analytics or the banner) |

## Folder map

- `src/` - React app: `components/` (storefront, `CookieConsent.tsx`, `editors/BlogEditor.tsx` and `ProductEditor.tsx`), `data/`, `lib/` (incl. `consent.ts`, `firebase.ts`, `discountEngine.ts`), `App.tsx`.
- `functions/src/` - `index.ts` (`generatePayfastSignature`, `payfastWebhook`), `chatEndpoint.ts` (`beautyChat`), `deepseekService.ts`, `knowledge.ts`.
- `public/` - `consent.js`, `shade-match/`; `index.html` loads the consent gate.
- `scripts/` - `consent-audit.mjs`, `reseedProducts.ts`, `reseedBlog.ts`.
- `.agents/AGENTS.md` - project-scoped video and carousel rules.
- `firebase.json`, `firestore.rules`, `storage.rules`, `.firebaserc` - deploy surface.
- `DESIGN_RULES.md`, `CONSENT.md`, `EMAIL_EXTENSION_SETUP.md` - design, consent and email-extension docs.
- `marketing-bridge/`, `popups/` - standalone marketing/popup work.

## Invariants (never break)

- **Never read, print or commit `.env.local`, `serviceAccountKey.json` or any secret.** They are gitignored and local-only. Payfast and DeepSeek secrets are Firebase Secret Manager values (`PAYFAST_MERCHANT_ID`, `PAYFAST_MERCHANT_KEY`, `PAYFAST_PASSPHRASE`, `PAYFAST_ENV`, `SITE_DOMAIN`, `DEEPSEEK_API_KEY`), never workflow inputs or source literals.
- **Payfast webhook integrity:** keep IP allow-list, signature validation and `pfValid` checks in order; never bypass them. `PAYFAST_ENV` controls sandbox vs live; return URLs stay relative so a tampered request cannot redirect them.
- **CSP is a hard boundary.** Hosting headers in `firebase.json` pin scripts, styles, fonts, images, media, frames, workers and connections (self, Firebase, Cloud Functions `us-central1-profusebeauty-682fb.cloudfunctions.net`, Google, jsdelivr, Cloudinary, onlinewebfonts). Adding any external origin means deliberately updating CSP and the consent gate - never loosen with `*` or remove headers.
- **Hosting serves `dist/`** with a `** -> /index.html` rewrite; `dist/` and `functions/lib/` are build output, gitignored, never edited by hand.
- **Design rules: luxury editorial, not SaaS (`DESIGN_RULES.md`).** Palette: black `#08080A`, charcoal `#121215`, gold `#D4AF37`, champagne `#F3E5AB`, hairlines `rgba(255,255,255,0.08)`. No pricing-tier checkmarks, sparkle icons/emojis, repetitive uppercase eyebrows above every heading/card, uniform card grids, full pills, or repeated trust strips. Buttons/badges use 4-6px corners; the trust strip appears once directly below the hero; WhatsApp uses a muted green icon (`#7D9B84`) on charcoal or gold-bordered buttons only, never bright `#25D366` fills.
- **Video and carousel rules (`.agents/AGENTS.md`):** explicit booleans in React (`autoPlay={true}`, `muted={true}`, `playsInline={true}`, `loop={true}`), `preload="auto"` with a nested `<source type="video/mp4">`, Cloudinary URLs carry `q_auto,f_auto`; carousels pre-render all slides stacked and crossfade `opacity` directly (no mount/unmount animations) to avoid black frames.
- **Consent:** optional scripts load only after Accept via the first-party gate (`public/consent.js`, `src/lib/consent.ts`, `CookieConsent.tsx`); update `CONSENT.md` and keep `node scripts/consent-audit.mjs` passing.

## Never do

- Do not print or open `.env.local` / `serviceAccountKey.json`; do not commit them.
- Do not add inline third-party scripts or pixels to `index.html` or components without consent gating and a CSP entry.
- Do not put Payfast/DeepSeek secrets in `.github/workflows` or source; use Secret Manager.
- Do not commit `dist/` or `functions/lib/`, and do not edit them to fix a bug.
- Do not introduce new brand hues, bright WhatsApp green fills, sparkle/eyebrow SaaS motifs or dense card grids.
- Do not run reseed scripts against production data without explicit approval.

## Deep reference

- `DESIGN_RULES.md` - read before any page, component or campaign visual change.
- `.agents/AGENTS.md` - read before video, Cloudinary or carousel work.
- `CONSENT.md` - consent storage keys, helper usage and audit contract.
- `EMAIL_EXTENSION_SETUP.md` - email extension setup.
- `firebase.json` - hosting rewrites, CSP/security headers and Functions config.
- `.github/workflows/deploy.yml` and `firebase-deploy.yml` - CI build, `npm audit --omit=dev --audit-level=high`, Hosting/rules/functions deploy on push to `main`.

## Verification notes

- There is no test or lint script; the build pair above is the gate. Quote real output.
- The hardened deploy pipeline runs `npm audit --omit=dev --audit-level=high` and builds with production `VITE_FIREBASE_*` env from CI secrets; Functions deploy is `continue-on-error` because Cloud Build API may be disabled.
- If a check cannot run in this environment, say exactly which check and why.
