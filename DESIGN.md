# Barefeed Design Rules

## Motion
- **Easing tokens:** Always use `var(--bf-ease-out)` in `styles.css` and `var(--ease-out)` in `popup.html` (`cubic-bezier(0.22, 1, 0.36, 1)`) instead of built-in `ease`.
  Why: Keeps motion consistent and snappy across the extension.

## Interaction
- **Button press feedback:** Append `transform 100ms var(--ease-out)` to existing button/tile transitions (never overwrite them), apply `:active { transform: scale(0.97); }`, and set `transform: none` under `@media (prefers-reduced-motion: reduce)`.
  Why: Gives tactile press feedback without breaking existing hover transitions or reduced-motion settings.

## Surfaces
- **X.com toast wrapping:** Constrain `.toast` to `max-width: calc(100vw - 32px)` and set `white-space: normal; min-width: 0;` on `.msg` (avoid `flex-wrap: wrap` on `.toast`).
  Why: Prevents long messages from overflowing narrow screens without breaking icon/button alignment.

## Typography
- **Quick-toggle labels:** Keep single-line `text-overflow: ellipsis` on `.quick-label` in `popup.html` and always set a matching `title` attribute in `popup.js`.
  Why: Keeps the 2-column grid tidy while letting users hover to read truncated labels.
- **Local font loading:** Use `font-display: block` for `Figtree-Variable.woff2` in `popup.html` (never `swap` or `optional`).
  Why: Prevents a visible font-swap text jump in the local extension popup.

## Spacing & layout
- **Scrollable views:** Include `scrollbar-gutter: stable;` on `.view` in `popup.html`.
  Why: Stops content from shifting sideways when a scrollbar appears.
