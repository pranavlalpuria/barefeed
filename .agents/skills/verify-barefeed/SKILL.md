---
name: verify-barefeed
description: Verify Barefeed (MV3 extension for Chrome and Safari on X.com) by launching an isolated Chrome instance with the unpacked extension, driving popup.html and X.com content-script state, and capturing screenshots plus storage and DOM evidence. Use after any change to popup, schema, content scripts, or styles.
---

# Verify Barefeed

Barefeed is a zero-build, zero-dependency Manifest V3 browser extension for `https://x.com/*` and `https://twitter.com/*`. Run syntax checks first, load the unpacked extension in an isolated Chrome instance via CDP, test `popup.html` and `x.com`, and confirm zero runtime errors.

## Launch

1. Run syntax checks from the repository root:
   ```bash
   for f in url-cleaner.js schema.js x-landmarks.js x-timeline.js zoom.js content.js clipboard-main.js background.js theme-init.js popup-ui.js popup-effects.js popup-tools.js popup.js; do
     node --check "$f" || exit 1
   done
   node -e 'JSON.parse(require("fs").readFileSync("manifest.json", "utf8"))'
   ```
2. Start an isolated Google Chrome instance with `--enable-unsafe-extension-debugging` (Chrome 137 and newer ignore `--load-extension` for unpacked popup inspection, so load via CDP `Extensions.loadUnpacked`):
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
3. Wait for `http://127.0.0.1:$BF_PORT/json/version`, connect a WebSocket, and call `Extensions.loadUnpacked`:
   ```bash
   node -e '
   (async () => {
     const ver = await (await fetch("http://127.0.0.1:9229/json/version")).json();
     const ws = new WebSocket(ver.webSocketDebuggerUrl);
     await new Promise((r) => ws.addEventListener("open", r));
     ws.send(JSON.stringify({ id: 1, method: "Extensions.loadUnpacked", params: { path: process.cwd() } }));
     ws.addEventListener("message", (ev) => { console.log(ev.data); ws.close(); });
   })();
   '
   ```

## Doctor

Run this read-only check when the service worker fails to respond (pass `EXT_ID` from Launch):

```bash
node -e '
(async () => {
  const list = await (await fetch("http://127.0.0.1:9229/json/list")).json();
  const extId = process.env.EXT_ID || "";
  const sw = list.filter((t) => (t.url || "").includes(extId ? `chrome-extension://${extId}/background.js` : "background.js"));
  console.log("Targets:", list.length, "Extension SW:", sw.map((t) => t.url));
  process.exit(sw.length ? 0 : 1);
})();
'
```

## Drive

Inspect `chrome-extension://<EXT_ID>/popup.html` and `https://x.com` via CDP or `chrome-devtools-mcp`.

- **Popup UI.** Drive `#masterToggleMount` (updates `barefeedSettings.enabled` and `#pausedPill`), `#quickTogglesGrid`, `#presetPillMount` (updates `#presetDesc` and `#presetTempNudge`), `#searchToggleBtn` with `#searchDrawer`, `#searchInput`, `#searchResults`, `#searchClear`, and `#searchCloseBtn`, `#openBackupBtn` (`#viewBackup`), and `#headerBackBtn` (`#viewMain`).
- **X.com content script.** Confirm `document.documentElement.getAttribute('data-bf-enabled')` switches live between `"true"` and `"false"` without a page reload. A fresh profile hits the unauthenticated login gate on `https://x.com`, which still injects `content.js` and `styles.css` at `document_start`.

## Evidence

Save proof artifacts in `/tmp/bf-verify-evidence-<timestamp>/` outside `$BF_PROFILE`.

- Syntax check exit code `0` across all `13` JavaScript files and `manifest.json`.
- Doctor output confirming `chrome-extension://<EXT_ID>/background.js` loaded.
- Before and after screenshots of `popup.html` (`01-popup-initial.png`, `02-popup-after-action.png`).
- `chrome.storage.local` or `localStorage` state assertions after clicking real UI controls, plus zero uncaught console or runtime exceptions.

## Cleanup

Kill only the Chrome PID started by Launch and delete `$BF_PROFILE`. Never kill the user's running Chrome session or delete `/tmp/bf-verify-evidence-*`.

```bash
kill "$BF_CHROME_PID" 2>/dev/null || true
wait "$BF_CHROME_PID" 2>/dev/null || true
rm -rf "$BF_PROFILE"
```
