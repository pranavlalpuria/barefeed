# Barefeed Privacy Policy

Last updated December 22, 2026.

Barefeed is a browser extension designed to keep your experience on X.com (`x.com` and `twitter.com`) clean and customizable. It runs entirely inside your browser and does not collect, sell, share, or transmit personal data.

## Summary

- **No data collection:** Barefeed collects no personal information, account details, post content, browsing history, cookies, analytics, or telemetry.
- **No servers or ads:** Barefeed has no backend server, no third-party SDKs, no trackers, and no ads.
- **No external requests:** Barefeed makes zero requests to outside servers. Its only `fetch` call reads its own bundled `manifest.json` file to display the extension version.

## Permissions & Host Access

Barefeed requests only the minimum permissions needed to work:

- **`storage`:** Saves your preferences and syncs them across open X.com tabs.
- **Host access for `https://x.com/*` and `https://twitter.com/*`:** Applies your layout styles, feed filters, zoom overlays, and optional link cleaning on X.com and Twitter. Barefeed does not run on any other websites.

## What Data Is Stored & Where

- **Extension settings (`storage.local` and `storage.sync`):** Your toggles and preferences are saved locally in `storage.local` and mirrored (best-effort) to `storage.sync`. If you are signed into your browser's sync feature (such as Chrome or Safari sync), your browser vendor may sync those settings across your own devices under its own privacy policy. Barefeed cannot access that data.
- **Popup & page caches (`localStorage` / `sessionStorage`):** Small UI conveniences—such as your popup theme, active tab, dismissed tips, share-text rotation index, `My Setup` snapshot, and X dark-mode/initial style caches—are stored strictly on your device.

## Clipboard & Backups

- **Tracking-parameter stripping:** When enabled on `x.com` or `twitter.com`, Barefeed wraps `navigator.clipboard.writeText` to strip tracking parameters from URLs you copy. It runs locally in your browser and never reads existing clipboard contents.
- **JSON backup import/export:** Importing or exporting settings runs locally in your browser. Export writes your settings JSON to your clipboard only when you click the button (or saves a local file).

## Layout Diagnostics

Barefeed generates a Layout Diagnostics report only when you open the **Layout Diagnostics** sub-page (or refresh/save/copy it). The report includes your customized settings, page layout measurements, structural labels from X.com, and selector health counts showing which page landmarks Barefeed detects.

The report contains no account names, handles, or post text. Barefeed never uploads it automatically—it is only copied or saved as a `.txt` file if you choose to do so.

## External Links

Clicking optional links inside the popup—such as GitHub, X (`@pranavlalpuria`), Share on X, Buy Me a Coffee, or this Privacy Policy—opens those websites in a new tab. Once you leave Barefeed, those sites operate under their own privacy policies.

## Data Retention & Deletion

Because Barefeed stores no data on remote servers, you have full control over your data:

- Use **Reset** in the popup to restore default settings.
- Uninstall Barefeed to remove its local extension storage.
- Clear browser-synced settings from your browser's extension/sync data settings if you use Chrome or Safari sync.

## Changes to This Policy

If Barefeed's permissions, storage behavior, or data practices change, this file will be updated with a new **Last updated** date at the top.

## Contact

For privacy questions or issues, reach out via:

- **GitHub Issues:** https://github.com/pranavlalpuria/barefeed/issues
- **X:** https://x.com/pranavlalpuria
