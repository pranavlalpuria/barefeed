# Backup & Settings Subview

## Sub-features
- Open the Settings / Backup subview (`#openBackupBtn` -> `#viewBackup`).
- Navigate back to the main view (`#headerBackBtn`).

## How to get to it (user POV)
Open the Barefeed popup (`popup.html`) and click the gear icon (`#openBackupBtn`) in the header.

## Driving it with CDP
1. Click `#openBackupBtn`.
2. Verify `#viewBackup` is active/visible and `#headerBackBtn` is no longer `hidden`.
3. Click `#headerBackBtn` and verify `#viewMain` is restored and `#headerBackBtn` is `hidden` again.

## Gotchas
- Subview transitions are CSS-driven; wait briefly (e.g. 200ms) or check the active class/visibility before taking the screenshot.
