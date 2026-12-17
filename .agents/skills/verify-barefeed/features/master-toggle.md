# Master Toggle (Pause / Resume)

## Sub-features
- Pause Barefeed globally from the popup header toggle.
- Resume Barefeed from the header toggle or by clicking `#pausedPill`.
- Live propagation to `html[data-bf-enabled]` on open `x.com` tabs without reload.

## How to get to it (user POV)
Open the Barefeed extension popup (`chrome-extension://<EXT_ID>/popup.html`). The master toggle is in the top-right of the header bar (`#masterToggleMount`).

## Driving it with CDP
1. Open `chrome-extension://<EXT_ID>/popup.html`.
2. Verify `#pausedPill` is hidden when enabled.
3. Click the toggle inside `#masterToggleMount` (e.g. `#masterToggleMount input[type="checkbox"]` or `#masterToggleMount button`).
4. Confirm `#pausedPill` becomes visible (`Paused`) and `chrome.storage` updates `enabled: false`.
5. Click `#pausedPill` or the toggle again to resume; confirm `#pausedPill` hides and `enabled: true`.

## Gotchas
- In an isolated profile without an `x.com` login, `x.com` shows the login gate, but `content.js` still stamps `data-bf-enabled` on `document.documentElement`.
