---
name: verify-barefeed
description: Verify Barefeed (MV3 Chrome/Safari extension for X.com) by launching an isolated Chrome instance with the unpacked extension, driving popup.html and X.com content-script state, and capturing screenshots and storage/DOM evidence. Use after any change to popup, schema, content scripts, or styles.
---

# Verify Barefeed

Barefeed is a zero-build, zero-dependency Manifest V3 browser extension for `https://x.com/*` and `https://twitter.com/*`.
This skill verifies it by running syntax checks, launching an isolated Google Chrome instance with the unpacked extension loaded, driving `popup.html` (and `x.com` when reachable), and capturing screenshots and storage/DOM evidence.

## Launch

1. **Pre-flight syntax check** (run from repo root `/Users/Pranav/Downloads/Barefeed_Conductor`):
   ```bash
   for f in url-cleaner.js schema.js x-landmarks.js x-timeline.js zoom.js content.js clipboard-main.js background.js theme-init.js popup-ui.js popup.js; do
     node --check "$f"
   done
   python3 -m json.tool manifest.json > /dev/null
   ```
2. **Start isolated Chrome** with a fresh `--user-data-dir` and `--enable-unsafe-extension-debugging` (official Google Chrome 137+ ignores `--load-extension`, so load the unpacked extension via CDP `Extensions.loadUnpacked`):
   ```bash
   BF_PROFILE="/tmp/bf-verify-profile-$$"
   BF_PORT=9229
   mkdir -p "$BF_PROFILE"
   "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
     --user-data-dir="$BF_PROFILE" \
     --remote-debugging-port="$BF_PORT" \
     --enable-unsafe-extension-debugging \
     --no-first-run \
     --no-default-browser-check \
     --headless=new \
     about:blank &
   BF_CHROME_PID=$!
   ```
3. **Load extension & ready check**: Poll `http://127.0.0.1:$BF_PORT/json/version` for `webSocketDebuggerUrl`, then call CDP `Extensions.loadUnpacked` with `{"path": "/Users/Pranav/Downloads/Barefeed_Conductor"}` to get `EXT_ID` (e.g. via Node 22+ `WebSocket`). Confirm `chrome-extension://$EXT_ID/background.js` appears in `http://127.0.0.1:$BF_PORT/json/list`.

## Doctor

Run this read-only check whenever anything looks off (pass `EXT_ID` from Launch):

```bash
curl -sf "http://127.0.0.1:${BF_PORT:-9229}/json/list" | python3 -c "
import sys, json
ext_id = '${EXT_ID:-}'
targets = json.load(sys.stdin)
sw = [t for t in targets if (f'chrome-extension://{ext_id}/background.js' if ext_id else 'background.js') in t.get('url', '')]
print('Targets:', len(targets), 'Extension SW:', [t['url'] for t in sw])
sys.exit(0 if sw else 1)
"
```

- Exits `0` if Chrome is up on `$BF_PORT` and Barefeed's `background.js` service worker is loaded.
- Exits `1` if Chrome is down or the extension failed to load (check `manifest.json` or console errors).

## Drive

Use CDP (via Node/WebSocket or `chrome-devtools-mcp` if attached) against `chrome-extension://<EXT_ID>/popup.html` and `https://x.com`:

- **Popup UI (`chrome-extension://<EXT_ID>/popup.html`)**:
  - Master toggle: `#masterToggleMount` (toggles `barefeedSettings.enabled`, shows/hides `#pausedPill`).
  - Quick Toggles grid: `#quickTogglesGrid` (buttons/toggles for top features).
  - Modes / Presets: `#presetPillMount` (switches presets; `#presetDesc` updates; `#presetTempNudge` appears on custom tweaks).
  - Search: `#searchToggleBtn` opens `#searchDrawer` and focuses `#searchInput`; typing filters `#searchResults`; `#searchClear` and `#searchCloseBtn` reset.
  - Subviews: `#openBackupBtn` opens `#viewBackup`; `#headerBackBtn` returns to `#viewMain`.
- **X.com Content Script (`https://x.com`)**:
  - Verify `document.documentElement.getAttribute('data-bf-enabled')` reflects `"true"` / `"false"` live when toggled, without page reload.
  - Note: `x.com` requires an authenticated session for full timeline feeds; in a fresh isolated profile, `x.com` will show the login/landing gate, which still loads `content.js` and `styles.css` at `document_start`.

## Evidence

Store all proof artifacts in `/tmp/bf-verify-evidence-<timestamp>/` (outside `$BF_PROFILE` so cleanup never deletes them):

- **What to capture**:
  1. Syntax check output (exit code 0 for all JS files + `manifest.json`).
  2. Doctor output showing `chrome-extension://<EXT_ID>/background.js` loaded.
  3. Before/after screenshots of `popup.html` (e.g. `01-popup-initial.png`, `02-popup-after-action.png`).
  4. Storage/DOM state assertion: `chrome.storage` / `localStorage` values and zero uncaught console/page errors.
- **Proof standards**:
  - Exercise the real UI controls (`click`, `fill`), not internal JS setters.
  - Capture both the action and the resulting state (screenshot + storage/DOM check).

## Cleanup

Always kill only the Chrome PID we started and remove the temporary profile directory — **never** `pkill Chrome` and **never** delete `/tmp/bf-verify-evidence-*`:

```bash
kill "$BF_CHROME_PID" 2>/dev/null || true
wait "$BF_CHROME_PID" 2>/dev/null || true
rm -rf "$BF_PROFILE"
```
