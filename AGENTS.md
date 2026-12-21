# Barefeed agent rules

Barefeed is a zero-build, zero-dependency Manifest V3 browser extension for X.com (Chrome, Chromium browsers, and Safari).

## 0. Project file map

Read only the files needed for your task. Keep this map updated whenever modules are split or added.

- `manifest.json`. Extension metadata, permissions, commands, and `version` (`X.Y.Z`).
- `url-cleaner.js`. Shared tracking-parameter rules and `cleanTrackingUrl` (`BarefeedUrlCleaner`), loaded in both isolated and `MAIN` worlds.
- `schema.js`. Single source of truth (`SETTINGS_REGISTRY`) for defaults, popup metadata, presets, migrations, storage (`extApi`), and `parseMessage`.
- `x-landmarks.js`. `xweb` selector registry (`BarefeedLandmarks.SELECTORS`), route names, nav and sidebar identification, dark-mode detection, and `data-bf-shell` landmarks, loaded before `content.js`.
- `x-timeline.js`. Timeline classification (`BarefeedTimeline`) for ads, home reposts, Topics and Discover More runs, `feedMode` switching, sensitive media and profile gates, and follower-count tagging, loaded before `content.js`.
- `zoom.js`. Trackpad, wheel, mouse-drag, and touch zoom with lazy HD overlay upgrades (`BarefeedZoom`), loaded before `content.js`.
- `content.js`. Core X.com engine: root attribute sync at `document_start`, single `MutationObserver` (`onDomTick`), link unshortening, and live cleanup.
- `clipboard-main.js`. Approved `MAIN`-world helper that strips tracking parameters on clipboard copy using `BarefeedUrlCleaner`. Do not expand without explicit approval.
- `virtualizer-main.js`. Approved `MAIN`-world per-`<ul>` helper for frame-0 promoted detection via React fiber props and synchronous virtualizer height cache sync (`bf:sync-virtualizer-rows`). Fails silently if internals change; Isolated World remains the fallback. Do not expand without explicit approval.
- `background.js`. MV3 service worker for toolbar badge state and the `toggle-barefeed` command.
- `theme-init.js`. Synchronous `<head>` script that sets `data-theme` before first paint under MV3 CSP.
- `popup.html`. Popup markup linking `popup.css` and loading `theme-init.js`, `schema.js`, `popup-ui.js`, `popup-effects.js`, `popup-tools.js`, and `popup.js`.
- `popup.css`. Popup styles and theme tokens. Never put popup styles in `styles.css`.
- `popup-ui.js`. Reusable popup controls (`createToggle`, `createBeuiTabs`, `createWakeSlider`, `createRollingCounter`).
- `popup-effects.js`. Popup feature and fallback SVG icon registries, safe SVG helpers, spring stepper, eye-watcher animation, and About footer canvas.
- `popup-tools.js`. Popup JSON settings import and export plus live and offline Layout Diagnostics helpers.
- `popup.js`. Popup UI and settings controller with zero feed scanning or heavy logic.
- `styles.css`. X.com `xweb` stylesheet injected at `document_start` and gated behind `html[data-bf-enabled="true"]`.
- `DESIGN.md`. Visual design rules. Read only when changing popup or in-page UI styling.
- `README.md`. Open-source overview, install steps for Chrome and Safari, and selector maintenance guide.
- `LICENSE`. MIT license text.
- `graphify-out/GRAPH_REPORT.md`. Local codebase dependency map (gitignored).

## 1. How to communicate with the user

- **Plain, simple English always.** The user has basic coding knowledge. Explain plans, changes, and trade-offs in everyday words. If a technical term is unavoidable (such as `MutationObserver` or `WeakMap`), explain what it does in a few simple words right beside it.
- **Plan first for bigger edits.** Before any multi-file or behavior-changing edit, share a 3 to 5 bullet plain-English plan (files touched, CSS versus JS choice, and trade-offs) and wait for a go-ahead if two meaningfully different approaches exist.
- **Standard 3-part summary after edits.** Summarize what changed and why in 2 to 4 plain-English bullets, confirm speed, language independence, and Safari safety, and give 2 to 3 exact test clicks on X.com.

## 2. Token efficiency

- **No blind full-repo scans.** Use the Project file map and [graphify.md](file:///Users/Pranav/Downloads/Barefeed_Conductor/.agents/rules/graphify.md) to jump directly to target functions and `// === SECTION: ... ===` markers.
- **Surgical edits.** Patch only the targeted function, registry entry, or CSS block.
- **Strict scope.** Make no drive-by refactors, unrequested visual tweaks, or silent changes to default toggle states.

## 3. Tech-stack decision ladder

1. **Tier 1, Pure CSS (`styles.css` and `html[data-bf-*]`).** Use CSS first whenever hiding, resizing, or restyling relies on stable attributes (`data-testid`, `role`, `href` patterns, or layout containers). Toggling one attribute on `document.documentElement` runs at native browser speed with zero JS cost per post.
2. **Tier 2, Scoped JS (`content.js`, `x-timeline.js`, `x-landmarks.js`).** Escalate to JS only when CSS cannot decide (link resolution, stateful logic, or structural signals across React renders).
3. **Avoid broad `:has()` chains.** Never use broad `:has()` selectors on top-level timeline rows (`li[data-index]`, `main`) or multi-level layout wrapper chains (for example `div:has(> div > div > main + aside)`). Stamp structural wrappers once with lightweight `data-bf-shell` attributes in JS instead.
4. **Target `xweb` only.** Support X.com's modern `xweb` UI (`main`, `main + aside`, `li[data-index]`, Base UI portals, `data-slot="xds-*"`) exclusively. Never add or preserve legacy RNW fallbacks (`#react-root`, `primaryColumn`, `sidebarColumn`, `cellInnerDiv`, `style#react-native-stylesheet`, or `.r-*` utility classes).

## 4. X.com performance and zero-jank rules

- **One shared DOM watcher.** Never create separate `MutationObserver` instances per feature or poll with `setInterval`. Route DOM work through the single `domObserver` and `requestAnimationFrame` (`onDomTick`) pipeline (except `virtualizer-main.js`'s per-`<ul>` `childList` observer for synchronous timeline-row height sync), and never scan the whole page with `document.querySelectorAll` on every mutation.
- **Zero cost for turned-off features.** If a setting is OFF, skip its detector completely.
- **Cheapest checks first.** Exit early on tag names, attributes, or links before inspecting deeper nodes.
- **Recycle-safe caching.** Track processed nodes with `WeakMap`, `WeakSet`, or lightweight `data-bf-cell-sig` stamps so virtualized rows are not re-evaluated repeatedly during scroll.
- **Virtualized-list safety and ordering.** Never apply raw `display: none` to virtualized rows (`li[data-index]`) where it breaks scroll height estimation; use the `1px` collapse pattern (`height: 1px; min-height: 0; overflow: hidden; opacity: 0; pointer-events: none;`). Sort `li[data-index]` rows by `Number(el.dataset.index)` when neighbor order matters.
- **React-safe media overlays.** Never mutate React-owned `<img>` `src` or `srcset` attributes during zoom upgrades. Render a separate Barefeed overlay image that removes cleanly on reset.
- **Zero layout thrashing.** Never interleave DOM reads (`getBoundingClientRect`, `offsetHeight`, `getComputedStyle`) and writes inside loops, and never read `innerText` in bulk during scroll.
- **Composited animations.** Animate only GPU-composited properties (`transform`, `opacity`) and honor `prefers-reduced-motion`. Keep `popup.js` restricted to UI and settings storage.

## 5. Instant live updates

Every feature must obey the ON, OFF, and Navigate contract with zero page reloads.

- **Instant ON.** Flipping a toggle ON immediately updates everything already visible on screen.
- **Instant OFF.** Every feature cleans up completely (`clearHiddenByType`, restored links or attributes, detached listeners) so turning it OFF restores stock X.com immediately.
- **Instant tab sync.** Storage changes from the popup broadcast live to all open X.com tabs through `BarefeedSchema.onSettingsChanged`.
- **SPA navigation.** Handle X.com route changes via `updateRouteAttribute` on `popstate`, `hashchange`, and `onDomTick` pathname checks.

## 6. Language-proof and future-resilient detection

1. **URLs and structural attributes first.** Prefer `data-testid`, `role`, structural ARIA attributes (`aria-hidden`, `aria-expanded`, `aria-selected`), `data-icon`, and link paths (`/i/grok`, `/i/premium_sign_up`, `twclid=`).
2. **DOM structure second.** Inspect how an element is built and linked before reading copy.
3. **Visible text and `aria-label` strings last.** Never rely only on English words or English `aria-label` values.
- **RTL safety.** Prefer logical CSS properties (`margin-inline`, `padding-inline`, `inset-inline`) over `left` and `right` for new layout rules.
- **Centralized selectors.** Keep X.com selectors in `x-landmarks.js`. Combine 2 or 3 stable structural clues so one X.com markup update does not break detection, avoiding obfuscated utility classes (`r-*`, `css-*`).
- **Protect real posts.** Never hide organic tweets, replies, DMs, modals, or avatars when uncertain. Isolate each feature with `?.`, `runSafe`, and early returns.

## 7. Safari and cross-browser MV3 compatibility

- Use `BarefeedSchema.extApi` (`browser ?? chrome`) with capability guards across Chromium and Safari. Never call Chrome-only APIs without a guard or fallback.
- Keep `manifest.json` permissions minimal, Isolated World execution as default (except `clipboard-main.js` and `virtualizer-main.js`), and zero external scripts, fonts, or CDNs.
- Verify popup sizing (`400px` by `600px`), scrolling, and CSS selectors in both Chrome and Safari (for example, no `>` combinator inside `:is()` or `:where()`).

## 8. Code simplicity and pre-finish checks

- **Shortest clear solution wins.** Write direct vanilla JS and CSS without boilerplate wrappers or duplicate helpers. Delete dead code and stale fallbacks immediately.
- **Single source of truth.** Declare every new setting once in `SETTINGS_REGISTRY` inside `schema.js`.
- **Small functions and safe DOM writes.** Name helpers after user intent (`hidePromotedPosts`, `applyNavOrder`) and explain non-obvious quirks in short comments. Never inject dynamic `innerHTML` (use `textContent`, `createElement`, or `replaceSvgContent`) and remove `console.log` debug statements.
- **Pre-finish verification.** Run the syntax check command from [verify-barefeed](file:///Users/Pranav/Downloads/Barefeed_Conductor/.agents/skills/verify-barefeed/SKILL.md#L15) across all JS files and `manifest.json`. Confirm new settings are wired across `schema.js`, `content.js`, `popup.js`, and CSS.

## 9. Backwards compatibility, releases, and docs

- **No surprise permission prompts.** Never add `permissions` or `host_permissions` in `manifest.json` without explicit user approval.
- **Preserve saved settings.** Keep existing storage keys (`barefeedSettings`) and setting names compatible across updates. When a key or value format changes, increment `SCHEMA_VERSION` and add a step in `MIGRATIONS` inside `schema.js`.
- **Keep code graph current.** Follow the update rules in [graphify.md](file:///Users/Pranav/Downloads/Barefeed_Conductor/.agents/rules/graphify.md) after structural JS or manifest changes.
- **Daily edits versus releases (`CHANGELOG.md`).** Append a 1-line plain-English bullet under `## [Unreleased]` in `CHANGELOG.md` for user-visible edits, and skip it for internal refactors or formatting. Do not bump `version` in `manifest.json` until asked to prepare a release (`PATCH` `1.0.x` for fixes, `MINOR` `1.x.0` for features, `MAJOR` `x.0.0` with approval), then move `[Unreleased]` items into a dated `## [X.Y.Z] - YYYY-MM-DD` section.
- **Update `PRIVACY.md` only when data or permissions change.** Edit `PRIVACY.md` and its date only when adding or removing permissions, storing a new data category, changing diagnostics or clipboard behavior, or adding any external request.
- **Packaging hygiene.** Exclude `AGENTS.md`, `CHANGELOG.md`, `PRIVACY.md`, `graphify-out/`, `.agents/`, and `.git/` from store release archives.
