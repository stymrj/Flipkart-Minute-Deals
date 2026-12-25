# Changelog

## v2.3.0 — 2026-12-25
- New: Auto search, next to Top discounts and Deep scan. Pick lists or type your own words, and Hunter checks every aisle and keeps only the deals that match.
- The scan dialog keeps its place when you tap an option.
- The search box is wider, so its hint is no longer cut off.

## v2.2.0 — 2026-12-25
- The sidebar is gone, so deals use the full width. Export, self-test and settings open in a pop-up from the new Tools button.

## v2.1.2 — 2026-12-02
- Scans no longer stop early on aisles that only return Atlas/DLS cards: a low-discount recommendation card used to end paging before later pages with real deals were fetched.

## v2.1.1 — 2026-12-01
- Panel has its own Flipkart Minutes look: Flipkart blue header, yellow logo mark and Scan button, sharp corners, compact shadowed cards. Light and dark themes both updated; features unchanged.

## v2.1.0 — 2026-12-01
- Added: version badge (`v2.1.0`) in the header and an "Update available" banner with a Reload button when a newer release is published (`version.json`).
- Changed: the install button and mobile loader always fetch the latest build (no cache) and replace an older panel already open in the tab. The userscript gets `@updateURL`.
- Added: delivery-location chip under the header showing the Minutes pincode from your session. Tapping it opens Flipkart's location picker and the panel reopens with the new pincode, with a "Scan again" hint.
- Added: the full Amazon Now Deals v2.4.3 workspace, built on Flipkart's own Rome API, pincode and parser:
  - Scans: Top discounts mode (pages 1–2 of every aisle, with an optional keyword) and Deep scan mode (chosen aisles, 1–5 pages each).
  - Scan presets: Grocery steals, Biggest discounts and Wider search.
  - Filters: discount bands (0–29% … 80%+), price bands, a category picker, brand search, unit-price sort and deal signals (price drops, lowest ever, Save ₹100+).
  - Results: Best deals, All deals and Saved tabs, with a grid or list view.
  - Scan details: pages, parsed and kept counts and a stop reason for each aisle. Clear errors when the session has no Minutes address or Flipkart refuses it.
  - Tools: a debug report (pincode only, no address text) and formula-safe CSV and JSON exports.
- Changed: the theme defaults to light, and old price ranges carry over to the new price bands. The Telegram bot token is now kept only for the open panel and is no longer saved in the browser, so re-enter it after a reload.

## v2.0.0 — 2026-11-08
- Changed (2026-11-24): browser panel redesigned after Amazon Now Deals v2: white header, filters in a compact panel above the results instead of a sidebar (scan, pincode and export now sit in the ☰ menu drawer). The min-discount and max-price sliders are replaced by one-tap pills: discount (Any / 30 / 50 / 60 / 70%+) and price ranges (Under ₹50 … Above ₹500, pick up to 2). In stock / New or dropped / Saved are toggle pills, and a Quick search grid sets common grocery keywords. A bar above the results shows the deal count and each active filter with a remove button and Clear all. All deals adds a sub-category picker and a brand picker with counts. Cards are denser (5 across on a laptop) with uncropped product images and a stronger discount badge. No version bump (stays 2.0.0).
- Fixed (2026-11-23): Telegram bot — when Flipkart refuses the session (expired cookie, no Minutes address) the bot now sends one "Alerts are paused" message per day instead of going quiet, and still fails the Actions run. The daily digest keeps the "was ₹X" line for items that got cheaper. `--json` no longer publishes an empty feed when every aisle failed. Feed workflow: the `feed` branch now holds only `deals.json` (it was a copy of the whole repo) and a failed scan fails the scan step. Browser: shopping-list "Open all" now opens saved items that are not in the current scan; the second "Mobile Accessories" aisle is renamed "Electronics & Gadgets". New `test-bot.js` and a Tests workflow that runs every test on pull requests. No version bump (stays 2.0.0).
- Fixed (2026-11-09): install button now reads “Flipkart Minutes Deals” instead of the generic “PriceDrop Hunter”, so the dragged bookmark is named after this store instead of colliding with every other tool.
- Fixed (2026-11-09): highest-discount products were missed — the paging signal read the last card's discount, and a low-discount recommendation card trailing page 1 stopped the scan, so deeper pages were never fetched; it now reads the lowest discount in the discount-sorted listing. Also: object-shaped `totalDiscount` is now read (it parsed as 0% and the item was filtered out), and `LOW_STOCK` items are no longer treated as out of stock. Same fixes mirrored in `bot/platform.js`, and the bot's early-stop now uses the same tail discount in `bot/core.js`. No version bump (stays 2.0.0).
- Fixed (2026-11-09): install-page and README corrections — the desktop install step named the drag button "PriceDrop Hunter" (it reads "Flipkart Minutes Deals"); the "14 departments" stat is 12 groups / 39 sub-categories; the Telegram step named the button "Send test message" (it reads "Send test"); the full bookmarklet is about 70 KB, not 45 KB; the "never invents a pincode" line now says it applies to the browser tool (the bot falls back to the cookie pincode, else 560032). Telegram bot: a run with no token/chat ID now exits 1 instead of passing silently; the workflow schedule comment now states both UTC and IST. No version bump (stays 2.0.0).

- Fetch layer rewritten around discount-first requests: every category is fetched
  with `sort=discount`; pages after the first are plain `page=N` requests, taken
  only while the previous page still ends on a discount worth showing
  (50% off, 40% for staples). The pagination-token flow is removed.
- Atlas / DLS card shapes (search-grid and recommendation widgets) are now
  parsed — pages that served only those cards used to come back blank.
- Price repair: selling price above MRP is swapped back instead of hiding the
  discount; a missing MRP is rebuilt from `totalDiscount`; a MRP with the
  discount digits glued on the end is repaired; `tracking.fsp`/`tracking.mrp`
  prices are now read.
- Pincode is read from the page's session state, then cookies, then storage.
  It is never invented and never switched.
- HTML fallback: if the page-fetch API returns nothing usable, the category
  page's embedded `__INITIAL_STATE__` JSON is parsed instead.
- Empty-state diagnostics: an empty scan now reports why (signed out, no
  delivery address, rate-limited, empty categories) instead of a blank page.
- In-browser Self-test button (sidebar) runs the parser on a built-in sample
  payload and reports PASS/FAIL.
- Depth default 2 → 3 pages per category; 12 groups / 39 sub-categories
  (added Sports & Fitness, Fashion Accessories, Mobile Accessories, Paan
  Corner; fixed the broken Health & First Aid link).
- Multi-keyword search (comma = OR, spaces = AND) and JSON export alongside CSV.
- Bot: `bot/platform.js` mirrors the browser parser (same shapes, same price
  repair, same page=N gating); pincode falls back to the one in the session
  cookie; `bot/config.json` gains the new groups. No new tokens or secrets.
- UI shell (filters, saved items, price history, themes, CSV export) unchanged.

## v1.0.0 — 2026-10-25

- Initial PriceDrop Hunter release for Flipkart Minutes.
