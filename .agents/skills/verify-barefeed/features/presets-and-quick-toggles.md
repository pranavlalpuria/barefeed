# Modes & Quick Toggles

## Sub-features
- Switch between Barefeed Modes/Presets (`#presetPillMount`).
- Toggle individual Quick Toggles (`#quickTogglesGrid`).
- Temporary tweak nudge (`#presetTempNudge`) with `#presetResetBtn`.

## How to get to it (user POV)
Open the Barefeed popup (`popup.html`). The `#cockpitPane` at the top of `#viewMain` shows **Quick Toggles** and **Modes**.

## Driving it with CDP
1. Click a preset pill inside `#presetPillMount`.
2. Verify `#presetDesc` text updates to match the selected mode.
3. Click a toggle in `#quickTogglesGrid` to customize a setting.
4. Verify `#presetTempNudge` becomes visible if the change diverges from the active preset, and clicking `#presetResetBtn` restores it.

## Gotchas
- Preset and Quick Toggle state persists in `chrome.storage`; always capture before/after screenshots and check storage values.
