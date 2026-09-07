# Development handoff

## Current implementation

- React / TypeScript / Vite PWA named komi.
- Decimal.js calculation engine, tax-exclusive/inclusive input, fee addition and gross-up, selectable rounding.
- Compact phone-first single-column calculator. The top display holds the formula until =/Enter, then shows its result; two boxes show tax-inclusive subtotal and card-payment total only after confirmation. Digits start a new calculation and operators continue from the result. Save/basket actions require a successful confirmation. History preserves the original formula. Tax/fee conditions open in a dialog; the receipt breakdown is collapsed by default.
- Three visual themes, latest 50 saved receipts with notes, restore/delete actions, guarded localStorage access.
- Each saved receipt has a Share action using native Web Share when supported. Unsupported/failed sharing opens a copy dialog, with manual selection if clipboard access fails. Cancelling native share does not copy or retry. Shared amounts use saved settings, not current calculator settings.
- Removed the calculation hints, introduction, online-storage badge, redundant currency label, theme descriptions and decorative footer text. Error and tax-inclusive indicators remain.
- Temporary basket: choose input amount or tax-inclusive subtotal per item, combine up to 50 fixed amounts, switch cash/card after combining. Fee is applied once to the sum; per-basket fee/mode/rounding controls. sessionStorage preserves reloads, with an in-memory fallback and warning on write failure.
- Simplified geometric SVG characters: rounded calculator, round rabbit, one-eyed blob. Visible in the header; theme-picker characters were removed at the user request to prevent text overlap. Character simplification follows the user request for the initial level of stylization.
- SVG source and generated PNG/maskable icons, production service worker, Vercel configuration, GitHub Actions CI.

## Verification (2026-09-08)

- Unit tests: 10 passed.
- TypeScript check and production build: passed.
- Oxlint: passed without findings.
- Prettier check: passed.
- Browser E2E: 34 passed across mobile and desktop Chromium. Covers calculation, saved history after reload, themes/settings, deletion, corrupt/unavailable storage, manifest assets, offline reload, equals-based display transitions, keyboard input, restarting/chaining calculations, original-formula history restoration, and compact viewport/touch-target checks.
- Latest screenshots inspected at 375x667 and 320x568 plus the cute theme. At 375x667, all three results, keypad, and save action fit in the viewport. Tests also cover 390x844, keys at least 44x44 CSS pixels, and large totals without horizontal overflow. On 320x568, saving may require a short scroll.
- The previous fixed bottom total bar and large mobile introduction were removed. The amount input uses inputmode=none to avoid an overlapping software keyboard; the on-screen keypad, physical keyboard, and paste remain available.
- npm dependency audit during installation: 0 vulnerabilities.

Initial environment obstacles: sandbox could not fetch npm packages or launch the test server. Installation and browser tests were run with authorized escalation. The system Node binary lacks built-in TypeScript support; tests use tsx. Playwright's matching Chromium was installed. No tests are skipped.

## Deployment and remaining manual checks

Vercel is linked through GitHub. The previous basket/mascot revision b9b42ff has a successful Production deployment recorded. Earlier commit 19cd72c was rate limited. Deployment-specific URL redirects to Vercel SSO, so its live UI was not inspected. Check the final pushed commit status separately from GitHub Actions; CI success does not imply a successful Vercel deployment.

Real iPhone/Android home-screen installation and the newest Vercel-hosted UI have not been verified. Browser E2E uses Chromium device emulation, not physical devices. Histories are local to each browser/device.

## Useful commands

```sh
npm ci
npm run dev
npm run format:check
npm run lint
npm test
npm run build
npm run test:e2e
```

`npm run test:e2e` owns port 4178 for the duration of its run and does not reuse an existing server. Browser traces and screenshots are ignored under `test-results/`.

Latest visual checks: simplified characters inspected on all three mobile themes; temporary basket card total and controls inspected at 375x667. The development server was restarted on http://127.0.0.1:5173/ for local review.

Equals UI revision: formula/result display and text-only theme choices visually checked at 375x667. Unit tests (9), browser tests (24), lint, formatting and production build passed. The equals key occupies the bottom-right position; 00 was removed to retain the five-row keypad.

Sharing revision: 10 unit tests and 34 browser tests passed, along with formatting, lint and production build. Native share and clipboard are mocked during browser tests; no real LINE messages were sent. Mobile copy-dialog and simplified-settings screenshots inspected. Real-device LINE transmission remains unverified.
