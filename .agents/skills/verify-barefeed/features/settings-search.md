# Settings Search

## Sub-features
- Open search drawer (`#searchToggleBtn` -> `#searchDrawer`).
- Filter all settings live via `#searchInput` into `#searchResults`.
- Clear search (`#searchClear`) and close drawer (`#searchCloseBtn`).

## How to get to it (user POV)
Open the Barefeed popup (`popup.html`) and click the magnifying glass icon (`#searchToggleBtn`) in the header, or press `⌘F` / `/`.

## Driving it with CDP
1. Click `#searchToggleBtn`.
2. Verify `#searchToggleBtn` has `aria-expanded="true"` and `#searchInput` is focused.
3. Type a query (e.g., `zen` or `width`) into `#searchInput`.
4. Verify `#searchResults` is visible (`display !== 'none'`) and contains matching setting rows.
5. Click `#searchCloseBtn` and verify `#searchResults` hides and `#viewMain` returns to normal.

## Gotchas
- `#searchDrawer` uses `inert` when closed; always click `#searchToggleBtn` before typing into `#searchInput`.
