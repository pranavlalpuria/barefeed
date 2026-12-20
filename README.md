<div align="center">

<!--
  LOGO / ICON
  Uses Barefeed's existing adaptive monochrome icons (light & dark).
  To swap to a full wordmark later (recommended: 480x120px @2x transparent PNG),
  replace the srcset paths below with assets/logo-dark.png and assets/logo-light.png.
-->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="icons/icon-dark-128.png">
  <source media="(prefers-color-scheme: light)" srcset="icons/icon-128.png">
  <img alt="Barefeed" src="icons/icon-128.png" width="76" height="76">
</picture>

<h1>Barefeed</h1>

<p><strong>Uncluttered X, your way.</strong></p>

<p>
  A zero-dependency Manifest V3 extension for X.com that removes feed noise, refines layout and typography, and adds native HD photo zoom. Built for Chrome, Chromium browsers, and Safari.
</p>

<p>
  <a href="CHANGELOG.md"><kbd>&nbsp;v1.0.0&nbsp;</kbd></a>
  <a href="manifest.json"><kbd>&nbsp;Manifest V3&nbsp;</kbd></a>
  <!-- TODO: Replace #chrome-web-store with your live Chrome Web Store URL once published -->
  <a href="#chrome-web-store"><kbd>&nbsp;Chrome Web Store: Coming Soon&nbsp;</kbd></a>
  <a href="LICENSE"><kbd>&nbsp;MIT License&nbsp;</kbd></a>
</p>

<p>
  <a href="#installation">Install</a> &middot;
  <a href="#modes">Modes</a> &middot;
  <a href="#features">Features</a> &middot;
  <a href="#keyboard-shortcuts">Shortcuts</a> &middot;
  <a href="#architecture">Architecture</a> &middot;
  <a href="#contributing">Contributing</a>
</p>

</div>

<br>

> **[VISUAL PLACEHOLDER 1: Hero Showcase (`assets/hero-showcase.png`)]**
> *Recommended: `1600×900px` (16:9, @2x). Clean browser window showing X.com in **Bare** mode (centered `700px` timeline, collapsed left icon rail, hidden right sidebar) with the `400×600px` Barefeed popup open on the right displaying Modes and Quick Toggles.*
>
> <!-- Uncomment once assets/hero-showcase.png is added:
> <p align="center">
>   <img src="assets/hero-showcase.png" alt="Barefeed running on X.com with the extension popup open" width="100%">
> </p>
> -->

<br>

## Why Barefeed

X.com ships with algorithmic feeds, promoted posts, upgrade prompts, sidebar cards, and floating panels competing for attention. Barefeed strips that noise back to the posts you came to read without slowing down the page or breaking X's layout.

| Principle | How Barefeed delivers it |
| --- | --- |
| **Instant ON and OFF** | Every toggle updates the active page immediately with zero reloads. Turning a feature off restores stock X.com cleanly. |
| **CSS-first speed** | Layout, typography, and most hiding rules run via `html[data-bf-*]` attributes injected at `document_start`. Dynamic classification shares one `MutationObserver` and `requestAnimationFrame` pipeline. |
| **Zero telemetry, minimal permissions** | No build step, no external dependencies, no analytics, and no remote requests. Requests only `storage` and host access to `x.com` and `twitter.com`. |
| **Language-proof and RTL-safe** | Detection relies on structural DOM attributes (`role`, `data-testid`, `href`, `data-slot`, `data-icon`) rather than English copy, with logical CSS properties for right-to-left layouts. |

> **[VISUAL PLACEHOLDER 2: Before & After Comparison (`assets/before-after.png`)]**
> *Recommended: `1600×840px` (50/50 split frame with subtle `Stock X` / `Barefeed` labels). Left side shows stock X.com with ads, right sidebar cards, and upgrade prompts; right side shows the same feed in Barefeed.*
>
> <!-- Uncomment once assets/before-after.png is added:
> <p align="center">
>   <img src="assets/before-after.png" alt="Side-by-side comparison of stock X.com and Barefeed" width="100%">
> </p>
> -->

---

## Modes

Switch setups in one click from the popup, or hover over any mode to preview it live on your current X.com tab before committing. Press `Alt+P` (`⌥P` on macOS) anytime on X to toggle **Paper** mode and return to your previous setup when you are done.

> **[VISUAL PLACEHOLDER 3: Modes Triptych (`assets/modes-overview.png`)]**
> *Recommended: `1600×640px` (3-panel horizontal strip). Side-by-side frames of **Bare**, **Paper**, and **Quiet** modes on the same X.com timeline.*
>
> <!-- Uncomment once assets/modes-overview.png is added:
> <p align="center">
>   <img src="assets/modes-overview.png" alt="Comparison of Bare, Paper, and Quiet modes" width="100%">
> </p>
> -->

| Mode | Best for | What it sets |
| --- | --- | --- |
| **Bare** *(Default)* | Clean everyday browsing | Hides ads, upgrade prompts, Topics to Follow, Discover More, Live Spaces, right sidebar, tab-title unread counts, and noisy nav items. Sets a `700px` centered timeline with on-hover nav labels. |
| **Paper** | Distraction-free reading | Widens timeline to `720px`, scales post text to `105%`, enables **Zen Mode**, hides header tabs, post/column borders, inline composer, and Grok controls, auto-expands long posts, and fades post actions until hover. |
| **Quiet** | Calm, metric-free feed | Hides engagement counts (replies, reposts, likes, views), follower/following counts, and Grok controls, and fades post actions until hover. |
| **My Setup** | Custom configuration | Activates automatically when you tweak preset settings, keeping your personal configuration intact across mode previews and Paper toggles. |

---

## Features

### Feed & Typography
- **Home feed control:** Keep default tabs, auto-switch to **Following** on load (while still letting you click back to **For You**), or lock to **Following Only** and hide **For You**.
- **Header tabs:** Keep the top tab bar sticky, unpin it so it scrolls away, or hide it completely.
- **Column width & text scale:** Adjust timeline width from `500px` to `800px` (`10px` steps) and post font size from `80%` to `140%` (`5%` steps).
- **Typography & borders:** Switch between **Default** (TwitterChirp), **System**, **Serif**, and **Mono** font stacks. Strip bold/italic styling with **Plain Post Text**, remove post or column borders, auto-expand "Show more" posts, and skip sensitive media warnings.
- **Zen Mode:** Collapse both sidebars and floating panels into a single focused reading column with an in-page **Exit Zen** button.

### Native HD Photo Zoom
Zoom and pan photos directly inside timeline posts, multi-image carousels, and fullscreen lightboxes up to `5×`.
- **Natural input:** Supports macOS Safari trackpad pinch, Chromium pinch / `Alt` or `Ctrl` + scroll wheel, click-and-drag panning, double-click zoom (`2.2×`) in lightboxes, and 2-finger pinch / 1-finger pan on touchscreens.
- **React-safe HD upgrades:** Lazily fetches the original `name=orig` image (falling back to `4096x4096`) and renders it on a separate overlay `<img>` so React-owned nodes are never mutated. Resets cleanly on `Esc`, double-click, badge click, or pointer leave on inline photos.

> **[VISUAL PLACEHOLDER 4: Native HD Photo Zoom (`assets/photo-zoom.png` or `.mp4`)]**
> *Recommended: `1400×788px` (16:9 static PNG, or a 6-8s silent looping `.mp4` uploaded directly to GitHub). Show an inline or lightbox photo zoomed to ~`2.4×` with crisp full-resolution detail and the monochrome zoom badge visible.*
>
> <!-- Uncomment once assets/photo-zoom.png is added:
> <p align="center">
>   <img src="assets/photo-zoom.png" alt="Native HD photo zoom on an X.com image" width="100%">
> </p>
> -->

### Clutter Filters
- **Ads & upsells:** Hide promoted posts and X upgrade prompts, with granular sub-toggles for Verified/Premium nags, analytics upsells on your own posts, and Creator Subscriptions.
- **Metrics & badges:** Hide all engagement counts or pick individually between **Replies**, **Reposts**, **Likes**, and **Views** (opened posts). Hide follower/following counts, verified badges, and company/affiliate badges.
- **Feed & post noise:** Hide **Topics to Follow** / **Who to Follow**, **Discover More** threads, reposts on Home, Live Spaces rings and banners, top-of-feed post box, **See New Posts** pill, post Grok actions, **Edit Image** buttons on photos, sidebar unread dots, and unread counts in the browser tab title. Fade post actions until hover.

### Sidebar & Navigation
- **Left rail styling:** Set label visibility to **Never**, **On Hover**, or **Always** (with automatic overlap protection against the feed column), adjust icon spacing (`Compact`, `Standard`, `Relaxed`), and center navigation vertically.
- **Custom navigation:** Hide or drag-and-drop reorder navigation items (with `ArrowUp` / `ArrowDown` keyboard support), and keep hidden items tucked inside X's **More** menu.
- **Chrome & floating panels:** Toggle the X logo, Post button, Account Switcher (with an optional split-click mode where clicking your avatar opens your profile and `···` switches accounts), Right Sidebar (with per-card visibility when enabled), Search Bar (plus transparent-until-focused mode), Grok panel, and Chat panel.

### Links & Privacy
- **Clean copied links:** Strips tracking parameters (`utm_*`, `fbclid`, `gclid`, `twclid`, `si`, `igsh`, `s`, `t`, and more) across X/Twitter, YouTube, Instagram, Spotify, TikTok, Reddit, Threads, and Amazon whenever you copy a URL.
- **Unshorten `t.co` links:** Replaces `t.co` redirect URLs in posts with their real destination links locally in the DOM, and restores them if turned off.

### Popup Craft & Power Tools
- **Customizable Quick Toggles:** Pin 1 to 6 of your most-used switches to the Cockpit grid.
- **Instant search & monochrome themes:** Search every setting by keyword in the `400×600px` popup, with automatic Light and Dark themes.
- **Backup & Diagnostics:** Export or drag-and-drop import JSON settings (with versioned schema migrations), review all customized settings in one view, and inspect **Layout Diagnostics** with local `SELECTOR HEALTH` checks.

> **[VISUAL PLACEHOLDER 5: Popup Light & Dark Themes (`assets/popup-themes.png`)]**
> *Recommended: `1400×720px` (dual-panel frame). Side-by-side view of the `400×600px` Barefeed popup in Light Mode (`#f5f5f7`) showing the Cockpit and Dark Mode (`#000000`) showing Feed Controls or Navigation Items reordering.*
>
> <!-- Uncomment once assets/popup-themes.png is added:
> <p align="center">
>   <img src="assets/popup-themes.png" alt="Barefeed popup interface in Light and Dark themes" width="100%">
> </p>
> -->

<details>
<summary><strong>View all settings &amp; defaults</strong></summary>

<br>

| Tab | Group | Controls |
| --- | --- | --- |
| **Feed** | Feed & Layout | Home Feed (`Default` / `Auto-Following` / `Following Only`), Header Tabs (`Sticky` / `Unpinned` / `Hidden`), Timeline Width (`500px`–`800px`, default `700px`), Zen Mode |
| **Feed** | Appearance | Typography (`Default` / `System` / `Serif` / `Mono`), Post Font Size (`80%`–`140%`, default `100%`), Plain Post Text, Hide Post Borders, Hide Column Borders |
| **Feed** | Posts & Media | Photo Zoom *(on by default)*, Auto-Expand "Show More", Skip Sensitive Warnings |
| **Feed** | Links & Privacy | Clean Copied Links *(on)*, Unshorten `t.co` Links *(on)* |
| **Clutter** | Hide Ads & Upsells | Ads *(on)*, X Upgrade Prompts *(on; children: Verified & Premium, Prompts on Your Own Posts, Creator Subscriptions)* |
| **Clutter** | Hide Metrics & Badges | Engagement Counts *(children: Replies, Reposts, Likes, Views)*, Follower & Following Counts, Verified Badges, Company Badges |
| **Clutter** | Hide Feed Noise | Topics to Follow *(on)*, "Discover More" Threads *(on)*, Reposts on Home, Live Spaces *(on)*, Top-of-Feed Post Box, "See New Posts" Button |
| **Clutter** | Hide Post Clutter | Grok Actions, Edit Image Button, Actions Until Hover |
| **Clutter** | Hide Notifications | Sidebar Unread Dots, Unread Count in Tab Title *(on)* |
| **Sidebar** | Left Sidebar Style | Show Labels (`Never` / `On Hover` / `Always`), Icon Spacing (`Compact` / `Standard` / `Relaxed`), Center Vertically |
| **Sidebar** | Left Sidebar Items | Navigation Items (hide & reorder), Keep Hidden Items in "More" *(on)*, X Logo *(on)*, Post Button *(on)*, Account Switcher *(on; child: Avatar Opens Profile)* |
| **Sidebar** | Right Sidebar | Show Right Sidebar *(off by default; per-card toggles when enabled)* |
| **Sidebar** | Search & Floating Panels | Search Bar *(on; child: Transparent Until Focused)*, Grok Panel *(on)*, Chat Panel *(off)* |

</details>

---

## Keyboard Shortcuts

All shortcuts work on X.com without interfering with text inputs.

| Action | macOS | Windows / Linux | Customizable |
| --- | --- | --- | --- |
| Pause or resume Barefeed | `⌥ ⇧ X` | `Alt + Shift + X` | Yes (in popup) |
| Toggle **Paper** mode | `⌥ P` | `Alt + P` | Built-in |
| Toggle **Zen Mode** | `⌥ ⇧ Z` | `Alt + Shift + Z` | Built-in |
| Focus Search Bar | `/` | `/` | Built-in (`Esc` collapses) |
| Reset active Photo Zoom | `Esc` | `Esc` | Built-in |

---

## Installation

### Chrome Web Store

<!-- TODO: Replace the placeholder link below with your live Chrome Web Store URL once published -->
> **Coming soon to the Chrome Web Store.**
> Once published, install directly in one click from the [Chrome Web Store](#chrome-web-store) (placeholder link).

### Chrome & Chromium Browsers (from source)

Works on Chrome, Arc, Brave, Edge, Vivaldi, and other Chromium-based browsers. No build step required.

1. Clone or download this repository.
2. Open `chrome://extensions` in your browser.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the repository root folder.
5. Open `x.com` and click the Barefeed icon in your toolbar.

### Safari on macOS (from source)

Requires Xcode and macOS.

1. Convert the extension into an Xcode project from the repository root:
   ```sh
   xcrun safari-web-extension-converter . \
     --project-location ../Barefeed-Safari \
     --app-name Barefeed \
     --bundle-identifier com.barefeed.extension \
     --macos-only
   ```
2. Open the generated Xcode project, then build and run **Barefeed**.
3. Enable the extension in **Safari** > **Settings** > **Extensions** and grant access to `x.com` and `twitter.com`.

---

## Privacy & Permissions

Barefeed runs 100% locally in your browser. It makes **zero external network requests**, loads **zero remote code**, and collects **zero telemetry**.

| Permission | Why it is needed |
| --- | --- |
| `storage` | Saves your settings locally and syncs them across your signed-in browser profiles. |
| `https://x.com/*`, `https://twitter.com/*` | Injects Barefeed's stylesheet and content scripts to apply layout, filter, photo zoom, and link-cleaning rules live. |

When you open **Layout Diagnostics**, Barefeed generates a local report containing only your customized settings, layout measurements, and landmark selector health counts. It never includes account names, handles, or post text, and never uploads anything. Read [PRIVACY.md](PRIVACY.md) for full details.

---

## Architecture

Barefeed targets X.com's modern `xweb` interface (`main`, `main + aside`, `li[data-index]`, and `xds-*` controls) using vanilla JavaScript, CSS, and a bundled local font (`Figtree-Variable.woff2`).

- **No bundler, no dependencies:** Load the repository root directly as an unpacked extension.
- **Single source of truth:** Every setting, default, preset, migration, and search keyword is declared once in `SETTINGS_REGISTRY` inside `schema.js`.
- **Virtualizer-safe hiding:** Timeline rows (`li[data-index]`) collapse using a `1px` height pattern instead of raw `display: none` to keep X's scroll virtualizer stable.
- **Cross-browser MV3:** Uses `browser ?? chrome` (`BarefeedSchema.extApi`) with capability guards for both Chromium and Safari.

<details>
<summary><strong>Project file map</strong></summary>

<br>

| File | Role |
| --- | --- |
| `manifest.json` | MV3 manifest, `storage` permission, host matches, CSP, and `toggle-barefeed` command. |
| `schema.js` | Single source of truth (`SETTINGS_REGISTRY`), defaults, presets, schema migrations, validation, and cross-browser storage. |
| `x-landmarks.js` | Centralized `xweb` selector registry (`BarefeedLandmarks.SELECTORS`), route detection, dark-mode detection, and `data-bf-shell` landmark stamping. |
| `x-timeline.js` | Timeline classification for ads, home reposts, Topics/Discover More runs, `feedMode` switching, sensitive media/profile gates, and follower counts. |
| `zoom.js` | Trackpad, wheel, mouse-drag, and touch zoom with React-safe lazy `name=orig` HD overlays. |
| `content.js` | Root attribute sync at `document_start`, single shared `MutationObserver` + `rAF` pipeline, `t.co` unshortening, shortcuts, and instant teardown. |
| `url-cleaner.js` | Shared tracking-parameter rules (`BarefeedUrlCleaner`) used by both isolated and `MAIN` worlds. |
| `clipboard-main.js` | Scoped `MAIN`-world clipboard hook that cleans copied URLs when enabled. |
| `styles.css` | X.com `xweb` stylesheet injected at `document_start` and gated behind `html[data-bf-enabled="true"]`. |
| `background.js` | MV3 service worker for adaptive toolbar icons, paused badge state, and the `toggle-barefeed` command. |
| `popup.html`, `popup.css`, `theme-init.js` | `400×600px` popup markup, monochrome design tokens, and pre-paint theme initialization. |
| `popup-ui.js`, `popup-effects.js`, `popup-tools.js`, `popup.js` | Reusable controls, SVG icon registry, spring/eye animations, JSON backup/diagnostics, and popup controller. |

</details>

### Verification & Testing

Run the syntax check across all 13 JavaScript files and `manifest.json` from the repository root:

```sh
for f in url-cleaner.js schema.js x-landmarks.js x-timeline.js zoom.js content.js clipboard-main.js background.js theme-init.js popup-ui.js popup-effects.js popup-tools.js popup.js; do node --check "$f" || exit 1; done && node -e 'JSON.parse(require("fs").readFileSync("manifest.json", "utf8"))'
```

Layout regression tests live in `qa-tests/` (Playwright):

```sh
cd qa-tests && npm install && npm run test:layout
```

---

## Contributing

Contributions, bug reports, and X.com selector fixes are welcome.

### Reporting a layout or selector issue
X.com updates its DOM frequently. If a filter stops working or a layout shifts:
1. Open the Barefeed popup on the affected X.com page.
2. Go to **Layout Diagnostics** and copy the report (it contains no personal data or post text).
3. Open a GitHub Issue with your browser, OS, and diagnostics snippet.

### Submitting a pull request
- **Update selectors in one place:** Start in [x-landmarks.js](x-landmarks.js), then update matching logic in [x-timeline.js](x-timeline.js) or rules in [styles.css](styles.css). Prefer stable structural attributes (`role`, `data-testid`, `href`, `data-slot`, `data-icon`) over utility classes or English strings.
- **Follow the CSS-first rule:** Use `html[data-bf-*]` rules in `styles.css` before adding JS DOM work. Never add a second `MutationObserver` or `setInterval`.
- **Honor instant ON / OFF:** Every feature must apply immediately when enabled and restore stock X.com cleanly when disabled without reloading the page.
- **Stay dependency-free and Safari-safe:** Keep vanilla JS/CSS, guard browser APIs via `BarefeedSchema.extApi`, and run the syntax check command above before opening a PR.

For full engineering and visual guidelines, see [AGENTS.md](AGENTS.md) and [DESIGN.md](DESIGN.md).

---

## License

Released under the [MIT License](LICENSE) &copy; 2026 Pranav Lalpuria.

Questions or support: `openmargin@gmail.com`
