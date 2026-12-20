# Barefeed design rules

## Motion
- **Easing tokens.** Use `var(--bf-ease-out)` in `styles.css` and `var(--ease-out)` in `popup.css` (`cubic-bezier(0.22, 1, 0.36, 1)`) instead of built-in `ease`.

## Interaction
- **Button press feedback.** Append `transform 100ms var(--ease-out)` to existing button and tile transitions, apply `:active { transform: scale(0.97); }`, and set `transform: none` inside `@media (prefers-reduced-motion: reduce)`.
- **Hit targets and concentric radii.** Keep tight interactive controls at least `28px` tall (`.quick-edit-btn` at `28px`, `.section-action` `min-height: 28px`, `.bf-counter` at `32px` with `26px` buttons). Keep concentric radii on `.beui-tabs` (`12px` outer, `3px` padding, `9px` inner) and `.bf-dropdown-menu` (`14px` outer, `4px` padding, `10px` inner), and keep `font-variant-numeric: tabular-nums` on `.wks-value` and `.bf-counter-readout`.

## Surfaces
- **Toast wrapping.** Constrain `#bf-toast` in `styles.css` and `.feedback-toast` in `popup.css` to `max-width: calc(100vw - 32px)` with `white-space: normal`, avoiding `flex-wrap: wrap` on `.feedback-toast`.
- **Dark-mode luminance and disabled opacity.** In `html[data-theme="dark"]`, set `--bw-ink` and `--bw-track-on` to `#f2f2f5` instead of `#ffffff` to prevent halation on `#000000`. Use `var(--bw-ink-muted)` for `.row-desc`, `var(--bw-surface-recessed)` for `.beui-tablist` in both themes, and `--bw-disabled-opacity` (`0.38`) uniformly across disabled and inactive states.
- **Monochrome surface ladder.** Surfaces step from Canvas to Recessed Trough, Elevated Control, Secondary Fill, Interactive Thumb, and Active Ink.

  | Token | Light mode | Dark mode | Role |
  | --- | --- | --- | --- |
  | `--bw-canvas` | `#f5f5f7` | `#000000` | Popup background canvas |
  | `--bw-surface-recessed` | `#e8e8ed` | `#141416` | Recessed troughs (`.beui-tablist`, `.bf-counter`, textareas, callouts) |
  | `--bw-surface` | `#ffffff` | `#1c1c1e` | Elevated controls (`.quick-tile`, `.btn-pearl`, menus, search input) |
  | `--bw-surface-alt` | `#ececef` | `#2a2a2d` | Secondary fills (`.quick-icon`, selected items, `.btn-pearl:hover`) |
  | `--bw-track-off` | `#d1d1d6` | `#36363a` | Unchecked `.bf-toggle-track` and inactive `.wks-bar` ticks |
  | `--bw-pill-bg` | `#ffffff` | `#36363a` | Raised `.bf-counter-btn` and dropdown pills |
  | `--bw-knob-off` | `#ffffff` | `#d1d1d6` | Unchecked `.bf-toggle-track::after` thumb |
  | `--bw-hairline` | `rgba(0, 0, 0, 0.09)` | `rgba(255, 255, 255, 0.12)` | Control borders |
  | `--bw-divider` | `rgba(0, 0, 0, 0.04)` | `rgba(255, 255, 255, 0.08)` | Hairline row dividers |

- **Component state contrast.** `.bf-toggle` swaps `--bw-track-off` and `--bw-knob-off` for `--bw-track-on` and `--bw-on-ink` when checked. `.btn-pearl` uses `--bw-surface` with `--bw-pill-shadow` and shifts to `--bw-surface-alt` on hover. `.beui-tablist` and `.bf-counter` share `--bw-surface-recessed` without outer borders. `.wks-bar` uses `--bw-track-off` and `--bw-track-on`, paired with `--bw-ink` on `.wks-value`.

## Typography
- **Quick-toggle labels.** Keep single-line `text-overflow: ellipsis` on `.quick-label` in `popup.css` and set a matching `title` attribute in `popup.js`.
- **Local font loading.** Use `font-display: block` for `Figtree-Variable.woff2` in `popup.css` (never `swap` or `optional`) so local popup text never jumps after paint.

## Spacing and layout
- **Popup viewport.** Size the extension popup body to `400px` wide by `600px` tall.
- **Scrollable views.** Keep `scrollbar-gutter: stable;` on `.view` in `popup.css` so scrollbars never shift layout sideways.
- **Spacing rail.** Use `--space-1` through `--space-6` (`4px` to `24px`) for popup spacing. Lock `.header` (`20px` side padding) and `.view` (`15px` right padding plus `5px` `scrollbar-gutter`, `20px` left padding) to the same vertical rail, with nested indentation at `32px` (`20px` `.row-icon` plus `12px` `.row-main` gap). Move layout and spacing styles into `popup.css` classes rather than inline `style` attributes in `popup.html`.

## Submenu action and placement
- **Single screen-level action.** Place a direct `.header-action-btn` in `.header-right` and hide it when at default. Never wrap one action in a `···` menu.
- **Multiple infrequent bulk actions.** Group them inside a header `···` menu (`.bf-dropdown-wrap`).
- **Control-level actions.** Keep them next to the control and hide Reset when at default.
- **Primary workflow actions.** Place inline in `.btn-grid` or `.btn-grid-3`, using `.btn-pill` for the primary action and `.btn-pearl` for secondary actions.
- **Global destructive actions.** Separate an explicit `.btn-danger` button at the bottom of its section.
- **Section metadata and guidance.** Show counts and status with `.tweak-badge` on the right of `.section-title`, and center passive guidance in `.nav-footer-hint` at the bottom of the list.
