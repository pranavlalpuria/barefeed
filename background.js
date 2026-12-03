/* ============================================================================
   Barefeed — background.js
   Lightweight MV3 service worker:
   1. Reflects Active / Paused state on the toolbar action badge & title.
   2. Handles the browser-level MV3 toggle command.
   ============================================================================ */
try {
  importScripts('schema.js');
} catch {
  // Ignore if already loaded
}

(() => {
  'use strict';

  const S = globalThis.BarefeedSchema;
  if (!S || !S.extApi) return;
  const api = S.extApi;

  function updateToolbarState(enabled) {
    if (!api.action) return;
    try {
      api.action.setTitle({ title: enabled ? 'Barefeed' : 'Barefeed (Paused)' });
      api.action.setBadgeText({ text: enabled ? '' : 'OFF' });
      if (!enabled && api.action.setBadgeBackgroundColor) {
        api.action.setBadgeBackgroundColor({ color: '#1d1d1f' });
      }
      if (!enabled && api.action.setBadgeTextColor) {
        api.action.setBadgeTextColor({ color: '#ffffff' });
      }
    } catch {
      // Ignore browser-specific action API differences
    }
  }

  async function syncInitialBadge() {
    const settings = await S.getSettings();
    updateToolbarState(settings.enabled);
  }

  if (api.runtime?.onInstalled) api.runtime.onInstalled.addListener(syncInitialBadge);
  if (api.runtime?.onStartup) api.runtime.onStartup.addListener(syncInitialBadge);
  syncInitialBadge();

  S.onSettingsChanged((next) => {
    updateToolbarState(next.enabled);
  });

  if (api.commands?.onCommand) {
    api.commands.onCommand.addListener(async (command) => {
      if (command !== 'toggle-barefeed') return;
      const current = await S.getSettings();
      const next = await S.setSettings({ ...current, enabled: !current.enabled });
      updateToolbarState(next.enabled);

      try {
        const tabs = await api.tabs.query({ active: true, currentWindow: true });
        if (tabs?.[0]?.id) {
          api.tabs.sendMessage(tabs[0].id, {
            type: 'BF_TOGGLE_TOAST',
            enabled: next.enabled
          }).catch(() => {});
        }
      } catch {
        // Ignore non-X tabs
      }
    });
  }
})();
