# Barefeed — Agent Rules

Zero-build, zero-dependency Manifest V3 browser extension for X.com (Chrome/Chromium + Safari).

## 0. Project File Map (Read Only What You Need)
- `manifest.json` — Extension metadata, permissions, commands, and `version` (`X.Y.Z`).
- `url-cleaner.js` — Shared tracking-parameter rules and `cleanTrackingUrl` helper (`BarefeedUrlCleaner`), loaded in both isolated and `MAIN` worlds.
- `schema.js` — Single source of truth (`SETTINGS_REGISTRY`): defaults, popup metadata, presets, migrations, storage (`extApi`), and `parseMessage`.
- `x-landmarks.js` — `xweb` selector registry (`BarefeedLandmarks.SELECTORS`), route names, nav/sidebar identification, dark-mode detection, and `data-bf-shell` layout landmark stamping, loaded before `content.js`.
- `x-timeline.js` — Timeline/feed classification (`BarefeedTimeline`): promoted/ad detection (incl. deferred re-check), home-repost hiding, Topics/Discover-More sequential detectors, `feedMode` switching, xweb-native sensitive-media/profile-gate handling, and follower-count tagging, loaded after `x-landmarks.js` and before `content.js`.
- `session.js` — Foreground daily time tracker + session-end gentle curtain (`BarefeedSession`), loaded before `content.js`.
- `zoom.js` — 60/120Hz Image Zoom & Pan engine + lazy HD upgrade (`BarefeedZoom`), loaded before `content.js`.
- `content.js` — Core X.com engine: zero-flash root attributes, single `MutationObserver` (`onDomTick`), signal detectors, session curtain, and live cleanup.
- `clipboard-main.js` — Approved `MAIN`-world helper strictly for stripping tracking params on clipboard copy using `BarefeedUrlCleaner` (do not expand without explicit approval).
- `background.js` — MV3 service worker for toolbar badge/icon state, session alarms, and toggle command.
- `popup.html` — Popup markup (links `popup.css` and loads `schema.js`, `popup-ui.js`, `popup.js`).
- `popup.css` — Popup styles and theme tokens (never put popup styles in `styles.css`).
- `popup-ui.js` — Reusable popup UI controls (`createToggle`, `createBeuiTabs`, `createNumberFlow`, `createWakeSlider`).
- `popup.js` — Lightweight popup UI & settings controller (zero feed scanning or heavy logic).
- `styles.css` — X.com `xweb`-only CSS injected at `document_start` (`html[data-bf-enabled="true"]`) for X.com's modern UI.
- `DESIGN.md` — Visual design rules (**read only when building or changing popup/in-page UI**).
- `graphify-out/GRAPH_REPORT.md` — Codebase dependency map (use to locate hubs/functions without blind full-repo scans).
*(Keep this File Map updated whenever modules are split or added.)*

## 1. How to Communicate With the User
- **Plain, simple English always:** The user has basic coding knowledge. Explain plans, changes, and trade-offs in everyday language. If a technical term is unavoidable (e.g., `MutationObserver`, `WeakMap`), explain what it does in a few simple words right beside it.
- **Plan first for bigger edits:** Before any multi-file or behavior-changing edit, share a 3–5 bullet plain-English plan (files touched, CSS vs. JS choice, and any trade-offs) and wait for a go-ahead if there are two meaningfully different approaches.
- **Standard 3-part summary after edits:**
  1. **What changed (and why):** 2–4 plain-English bullets.
  2. **Speed, language & Safari check:** Confirm CSS vs. JS choice, why it won't slow down X.com, that it works in all languages, and that Safari compatibility is safe.
  3. **Quick test steps:** 2–3 exact clicks on X.com to verify (toggle ON, scroll fast, toggle OFF, switch pages).

## 2. Token Efficiency (Smart Context, Zero Quality Loss)
- **No blind full-repo scans:** Use the File Map and `GRAPH_REPORT.md` to jump directly to relevant functions and `// === SECTION: ... ===` markers instead of reading unrelated files top to bottom.
- **On-demand docs only:** Read `DESIGN.md` *only* when changing UI/styling.
- **Surgical edits:** Patch only the targeted function, registry entry, or CSS block. Never rewrite entire files unnecessarily.
- **Strict scope:** No drive-by refactors, unrequested visual tweaks, or silent changes to default toggle states.

## 3. Tech-Stack Decision Ladder (CSS First, JS Second)
1. **Tier 1 — Pure CSS (`styles.css` + `html[data-bf-*]`):** Always use CSS first whenever hiding, resizing, or restyling relies on stable attributes (`data-testid`, `role`, `href` patterns, or layout containers). Toggling one attribute on `document.documentElement` runs at native browser speed with zero JS cost per tweet.
2. **Tier 2 — Scoped JS (`content.js`):** Escalate to JS only when CSS cannot decide (link resolution, stateful logic, or structural signals across React re-renders).
3. **`:has()` guardrail:** Avoid broad `:has()` selectors on top-level timeline rows (`li[data-index]`, `main`) and on multi-level layout wrapper chains (for example `div:has(> div > div > main + aside)`). Stamp structural layout wrappers once with lightweight `data-bf-shell` landmark attributes in JS instead of matching them with deep DOM-depth `:has()` chains in CSS. Use a lightweight JS `data-bf-*` marker attribute when targeting parents based on deeply nested content.
4. **`xweb`-only architecture:** Barefeed targets X.com's modern `xweb` UI (`main`, `main + aside`, `li[data-index]`, Base UI portals, `data-slot="xds-*"`) exclusively. Do not write, preserve, or add fallbacks for legacy RNW (`#react-root`, `primaryColumn`, `cellInnerDiv`, `style#react-native-stylesheet`, `.r-*` classes).

## 4. X.com Performance & Zero-Jank Engineering
- **One shared DOM watcher:** Never create separate `MutationObserver` instances per feature. Route DOM work through the single `domObserver` + `requestAnimationFrame` (`onDomTick`) pipeline.
- **Zero cost for turned-off features:** If a setting is OFF, skip its detector completely.
- **Cheapest checks first:** Exit early on tag names, attributes, or links before inspecting deeper nodes.
- **Recycle-safe caching:** Track processed nodes with `WeakMap`/`WeakSet` or lightweight cell signatures (`data-bf-cell-sig`) so virtualized nodes aren't re-evaluated repeatedly during scroll.
- **Virtualized-list safety:** Never slap raw `display: none` onto `xweb` virtualized feed rows (`li[data-index]`) where it breaks scroll height estimation; use the safe `1px` collapse pattern (`height: 1px; min-height: 0; overflow: hidden; opacity: 0; pointer-events: none;`).
- **Virtualized list ordering:** When a timeline detector depends on neighbor order (such as repost threads, suggestions, or Discover More), sort `li[data-index]` rows by `Number(el.dataset.index)` instead of assuming raw DOM order matches visual order.
- **React-safe media overlays:** Never mutate React-owned `<img>` `src` or `srcset` attributes directly when upgrading zoom media; render a separate Barefeed overlay layer that removes cleanly on reset.
- **Zero layout thrashing:** Never interleave DOM reads (`getBoundingClientRect`, `offsetHeight`, `getComputedStyle`) and writes inside loops, and never read `innerText` in bulk during scroll.
- **Buttery UI & popup:** Animate only GPU-composited properties (`transform`, `opacity`) and respect `prefers-reduced-motion`. Keep `popup.js` strictly for UI and settings storage.

## 5. Instant Live Updates (Zero Page Reloads)
Every feature must obey the **ON / OFF / Navigate** contract:
- **Instant ON:** Flipping a toggle ON must immediately update everything already visible on screen—not just newly loaded posts.
- **Instant OFF (100% Undo):** Every feature must have a matching cleanup step (e.g., `clearHiddenByType`, restoring links/attributes, detaching listeners) so turning it OFF or pausing Barefeed restores stock X.com immediately without a reload.
- **Instant tab sync:** Storage changes from the popup must broadcast live to all open X.com tabs via `BarefeedSchema.onSettingsChanged`.
- **SPA navigation awareness:** Handle X.com route changes (Home, Profile, Thread, Search, Explore, Bookmarks, Notifications, Modals) via `updateRouteAttribute` on `popstate`/`hashchange` and `onDomTick` pathname checks (no `setInterval` polling).

## 6. Language-Agnostic & Future-Resilient Engine
- **Signal Priority Order (language-proof first):**
  1. **URLs & structural attributes (100% language-proof):** `data-testid`, `role`, structural ARIA states (`aria-hidden`, `aria-expanded`, `aria-selected`), `data-icon`, SVG path prefixes, and link paths (`/i/grok`, `/i/premium_sign_up`, `twclid=`).
  2. **DOM structure second:** How an element is built and linked, not what language it displays.
  3. **Visible text & `aria-label` text as a strict last resort:** `aria-label` changes with X.com's UI language. Never rely *only* on English words or English `aria-label` strings.
- **RTL layout safety:** Prefer logical CSS properties (`margin-inline`, `padding-inline`, `inset-inline`) over hardcoded `left`/`right` for new layout rules.
- **Centralized registry & layered signals:** Keep X.com selectors in the dedicated landmark/selector module (`x-landmarks.js`). Prefer semantic anchors (`role`, `href`, `data-slot`, `data-icon`, `data-pinned-timeline`) over utility classes, inline RGB values, or SVG path prefixes. Combine 2–3 stable clues where possible so one X.com update doesn't break detection.
- **"Never hide real posts" law:** Explicitly protect organic tweets, replies, DMs, modals, and avatars. When a detector isn't 100% sure, leave the element visible.
- **Fault isolation:** Guard every feature with safe checks (`?.`, `runSafe`, early returns) so one broken X.com selector never breaks unrelated toggles.

## 7. Safari & Cross-Browser MV3 Compatibility
- Always use `BarefeedSchema.extApi` (`browser ?? chrome`) with safe feature guards so code runs identically in Chromium and Safari (macOS/iOS via Xcode).
- Never rely on Chrome-only APIs without a capability check or safe fallback.
- Keep `manifest.json` permissions minimal, Isolated World execution as the default (except `clipboard-main.js`), and zero remote scripts/fonts/CDNs (strictly rejected by Chrome & Apple Store reviewers).
- Verify popup sizing (`400x600`), scrolling, and CSS selectors are valid in both Chrome and Safari (e.g., no `>` inside `:is()`).

## 8. Code Simplicity, Conciseness & Pre-Finish Self-Check
- **Shortest clear solution wins:** Write tight, direct vanilla JS and CSS without over-abstraction, boilerplate wrappers, or redundant checks.
- **Delete dead code immediately:** When refactoring or replacing a selector/helper, remove the unused code instead of leaving stale fallbacks behind.
- **Reuse, don't repeat:** Share common helpers instead of copy-pasting logic across files.
- **Single source of truth:** Declare every new setting once in `SETTINGS_REGISTRY` in `schema.js`. Never scatter fallback defaults across files.
- **Small, single-purpose functions:** Name helpers by user-facing intent (`hidePromotedPosts`, `applyNavOrder`). Add short comments only for non-obvious X.com quirks, Safari workarounds, or performance trade-offs.
- **Safe DOM hygiene:** Never use `innerHTML` with dynamic/untrusted data (use `textContent`, `createElement`, or `replaceSvgContent`). Keep production code free of `console.log` spam.
- **Pre-finish self-check:** Before reporting done, verify zero JS/JSON syntax errors across all JS/JSON files (`url-cleaner.js`, `schema.js`, `x-landmarks.js`, `x-timeline.js`, `session.js`, `zoom.js`, `content.js`, `clipboard-main.js`, `background.js`, `popup-ui.js`, `popup.js`, `manifest.json`) and confirm any new setting is wired consistently across `schema.js`, `content.js`, `popup.js`, and `styles.css` (and `popup.css` / `popup-ui.js` / `zoom.js` if applicable).

## 9. Backwards Compatibility, Store Updates, Docs & Graphify
- **Silent Chrome Web Store updates:** Never add new `permissions` or `host_permissions` in `manifest.json` without explicit user approval (new permissions pause the extension for existing users until they re-accept).
- **Never break saved user setups:** Keep existing `chrome.storage` / `localStorage` keys (`barefeedSettings`, etc.) and setting names working across updates. If a setting key or value ever changes, bump `SCHEMA_VERSION` and add a step in `MIGRATIONS` inside `schema.js` so existing users and older exported `.json` backups upgrade automatically.
- **Graphify (`GRAPH_REPORT.md`):** Run `graphify update .` automatically after structural JS/manifest changes (adding, renaming, or removing functions, settings, or modules) so the code graph stays fresh (0 API/token cost). Skip for pure CSS or copy-only edits.
- **Daily edits vs. Releases (`CHANGELOG.md` & `manifest.json`):**
  - During normal coding edits, append a concise 1-line plain-English bullet under `## [Unreleased]` in `CHANGELOG.md` using `### Added`, `### Changed`, or `### Fixed`. **Do NOT bump `manifest.json` during normal edits.**
  - Skip `CHANGELOG.md` for pure internal refactors, comments, or formatting with zero user-visible impact.
  - **Only when the user asks to prepare a release:** bump `version` in `manifest.json` (always strictly higher than the published store version: `PATCH` `1.0.x` for fixes/selectors/perf, `MINOR` `1.x.0` for new features/settings, `MAJOR` `x.0.0` only with approval), move `## [Unreleased]` items into a dated `## [X.Y.Z] - YYYY-MM-DD` section, and leave a fresh empty `## [Unreleased]` header above it.
- **Update `PRIVACY.md` ONLY when data or permissions change:**
  - Do **not** touch `PRIVACY.md` for normal UI, CSS, or bug-fix work.
  - Update `PRIVACY.md` (and its "Last updated" date) if and only if a change adds/removes `manifest.json` permissions or `host_permissions`, adds a new storage data category beyond user preferences and detected nav/sidebar structure, changes clipboard/network/Layout Diagnostics behavior, or introduces any external request.
- **Packaging hygiene:** Never bundle `AGENTS.md`, `CHANGELOG.md`, `PRIVACY.md`, `GRAPH_REPORT.md`, or `.git/` into Chrome Web Store or Safari release packages.

## 10. Hard Prohibitions (Never Do)
- Never use `setInterval` polling to watch the DOM.
- Never run full-page `document.querySelectorAll(...)` on every DOM mutation.
- Never target obfuscated X.com class names (e.g., `r-1habvwh`, `css-175oi2r`) in new rules.
- Never rely solely on English UI text or English `aria-label` text for detection.
- Never use broad `:has()` selectors on top-level timeline wrappers.
- Never inject `innerHTML` with dynamic data, load remote code/fonts, or add build tools/dependencies.
- Never ship a feature that requires a page reload to turn ON or OFF.
- Never add new `manifest.json` permissions or break existing saved user settings without explicit approval and a `schema.js` migration.
- Never silently change default toggle states or hide organic user tweets when uncertain.
- Never add or preserve legacy X.com RNW selectors (`#react-root`, `primaryColumn`, `sidebarColumn`, `cellInnerDiv`, `style#react-native-stylesheet`, `.r-*` hashes).
- Never write 3+ level `:has(> div > ...)` layout depth chains or multi-level `.firstElementChild` traversals.
- Never mutate React-owned `<img>` `src`/`srcset` attributes directly in zoom logic.