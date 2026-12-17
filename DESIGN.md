# Barefeed Design Rules

## Motion
- **Easing tokens:** Always use `var(--bf-ease-out)` in `styles.css` and `var(--ease-out)` in `popup.css` (`cubic-bezier(0.22, 1, 0.36, 1)`) instead of built-in `ease`.
  Why: Keeps motion consistent and snappy across the extension.

## Interaction
- **Button press feedback:** Append `transform 100ms var(--ease-out)` to existing button/tile transitions (never overwrite them), apply `:active { transform: scale(0.97); }`, and set `transform: none` under `@media (prefers-reduced-motion: reduce)`.
  Why: Gives tactile press feedback without breaking existing hover transitions or reduced-motion settings.
- **Compact control hit targets & concentric radii:** Keep tight interactive controls at least `28px` (`.quick-edit-btn` `28px`, `.section-action` `min-height: 28px`, `.bf-counter` `32px` with `26px` buttons), preserve concentric radii on `.beui-tabs` (`12px` / `3px` / `9px`) and `.bf-dropdown-menu` (`14px` / `4px` / `10px`), and keep `font-variant-numeric: tabular-nums` on `.wks-value` and `.bf-counter-readout`.
  Why: Improves Fitts's Law tap accuracy without bloating compact rows and prevents numeric jitter.

## Surfaces
- **X.com toast wrapping:** Constrain `#bf-toast` in `styles.css` and `.feedback-toast` in `popup.css` to `max-width: calc(100vw - 32px)` with `white-space: normal;` (avoid `flex-wrap: wrap` on `.feedback-toast`).
  Why: Prevents long messages from overflowing narrow screens without breaking icon/button alignment.
- **Dark-mode luminance & disabled opacity:** In `html[data-theme="dark"]`, use `#f2f2f5` for `--bw-ink` and `--bw-track-on` (avoid pure `#ffffff` on `#000000`), use `var(--bw-ink-muted)` for `.row-desc`, use `var(--bw-surface-recessed)` for `.beui-tablist` in both themes, and apply `--bw-disabled-opacity` (`0.38`) uniformly across all disabled/inactive states.
  Why: Reduces white halation on pure black, keeps titles clearly ahead of subtitles, and makes disabled controls visually consistent.
- **Monochrome surface ladder (`Canvas -> Recessed Trough -> Elevated Control -> Secondary Fill -> Interactive Thumb -> Active Ink`):**
  | Token | Light Mode | Dark Mode | Role |
  | --- | --- | --- | --- |
  | `--bw-canvas` | `#f5f5f7` | `#000000` | Popup background canvas |
  | `--bw-surface-recessed` | `#e8e8ed` | `#141416` | Recessed troughs (`.beui-tablist`, `.bf-counter`, textareas, inline callouts) |
  | `--bw-surface` | `#ffffff` | `#1c1c1e` | Elevated controls (`.quick-tile`, `.btn-pearl`, dropdown menus, search input) |
  | `--bw-surface-alt` | `#ececef` | `#2a2a2d` | Secondary fills inside surfaces (`.quick-icon`, selected dropdown items, `.btn-pearl:hover`) |
  | `--bw-track-off` | `#d1d1d6` | `#36363a` | Unchecked `.bf-toggle-track` and inactive `.wks-bar` ticks |
  | `--bw-pill-bg` | `#ffffff` | `#36363a` | Raised `.bf-counter-btn` and dropdown pills |
  | `--bw-knob-off` | `#ffffff` | `#d1d1d6` | Unchecked `.bf-toggle-track::after` thumb |
  | `--bw-hairline` | `rgba(0, 0, 0, 0.09)` | `rgba(255, 255, 255, 0.12)` | Control borders |
  | `--bw-divider` | `rgba(0, 0, 0, 0.04)` | `rgba(255, 255, 255, 0.08)` | Hairline row dividers |
  Why: Separates recessed troughs, elevated buttons, and interactive thumbs cleanly in both Light and Dark modes without adding background hover rails to `.row` or `.drill-btn`.
- **Component state contrast:** `.bf-toggle` uses `--bw-track-off` / `--bw-knob-off` when unchecked and `--bw-track-on` / `--bw-on-ink` when checked; `.btn-pearl` sits at `--bw-surface` with `--bw-pill-shadow` (shifting to `--bw-surface-alt` on hover); `.beui-tablist` and `.bf-counter` share `--bw-surface-recessed` without outer borders; `.wks-bar` uses `--bw-track-off` / `--bw-track-on` with `--bw-ink` on `.wks-value`.
  Why: Keeps switches, secondary buttons, segmented tracks, steppers, and sliders visually legible at a glance.

## Typography
- **Quick-toggle labels:** Keep single-line `text-overflow: ellipsis` on `.quick-label` in `popup.css` and always set a matching `title` attribute in `popup.js`.
  Why: Keeps the 2-column grid tidy while letting users hover to read truncated labels.
- **Local font loading:** Use `font-display: block` for `Figtree-Variable.woff2` in `popup.css` (never `swap` or `optional`).
  Why: Prevents a visible font-swap text jump in the local extension popup.

## Spacing & layout
- **Scrollable views:** Include `scrollbar-gutter: stable;` on `.view` in `popup.css`.
  Why: Stops content from shifting sideways when a scrollbar appears.
- **4px spacing system & 20px outer rail:** Use `--space-1` through `--space-6` (`4px`–`24px`) for popup spacing, lock `.header` (`20px` side padding) and `.view` (`15px` right + `5px` `scrollbar-gutter` = `20px` visual edge, `20px` left) to the same vertical rail, and keep nested indentation at `32px` (`20px` `.row-icon` + `12px` `.row-main` gap).
  Why: Creates consistent Gestalt proximity, clean vertical alignment, and predictable visual rhythm.
- **No inline spacing overrides in `popup.html`:** Keep layout, sizing, and spacing rules in `popup.css` classes rather than `style="..."` attributes on HTML elements.
  Why: Keeps styling centralized and prevents off-grid overrides from drifting out of sync.

### Submenu Action & Placement Grammar
- **1 screen-level action:** Place a direct `.header-action-btn` in `.header-right` and hide it when already at default; never wrap a single action in a `···` menu.
- **2+ infrequent bulk actions:** Group them in a header `···` overflow menu (`.bf-dropdown-wrap`).
- **Control-level actions:** Keep them inline next to the control, hiding Reset when already at default.
- **Primary workflow actions:** Place inline in `.btn-grid` / `.btn-grid-3` using `.btn-pill` for the primary action and `.btn-pearl` for secondary actions.
- **Global destructive actions:** Use an explicit `.btn-danger` button visibly separated at the bottom of its section.
- **Section metadata & passive guidance:** Show counts/status with `.tweak-badge` on the right side of `.section-title`, and place passive guidance in a centered `.nav-footer-hint` at the bottom of the list.
