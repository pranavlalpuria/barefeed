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

  const LIGHT_ICONS = Object.freeze({
    16: 'icons/icon-16.png',
    32: 'icons/icon-32.png',
    48: 'icons/icon-48.png',
    128: 'icons/icon-128.png'
  });

  const DARK_ICONS = Object.freeze({
    16: 'icons/icon-dark-16.png',
    32: 'icons/icon-dark-32.png',
    48: 'icons/icon-dark-48.png',
    128: 'icons/icon-dark-128.png'
  });

  let lastOsDark = false;
  let hasLiveThemeHint = false;
  const savedThemeReady = S.getOsDark().then((savedDark) => {
    if (!hasLiveThemeHint) lastOsDark = savedDark;
  }).catch(() => {});
  let toolbarRequest = 0;

  function updateToolbarState(enabled) {
    if (!api.action) return;
    const isEnabled = Boolean(enabled);
    const badgeText = isEnabled ? '' : 'OFF';
    const title = isEnabled ? 'Barefeed' : 'Barefeed (Paused)';

    try {
      api.action.setTitle?.({ title })?.catch?.(() => {});
      api.action.setBadgeText?.({ text: badgeText })?.catch?.(() => {});
      if (badgeText && api.action.setBadgeBackgroundColor) {
        api.action.setBadgeBackgroundColor({ color: '#1d1d1f' })?.catch?.(() => {});
      }
      if (badgeText && api.action.setBadgeTextColor) {
        api.action.setBadgeTextColor({ color: '#ffffff' })?.catch?.(() => {});
      }
      if (api.action.setIcon) {
        api.action.setIcon({ path: lastOsDark ? DARK_ICONS : LIGHT_ICONS })?.catch?.(() => {});
      }
    } catch {
      // Ignore browser-specific action API differences
    }
  }

  async function refreshToolbarState() {
    if (!api.action) return;
    const request = ++toolbarRequest;
    if (!hasLiveThemeHint) await savedThemeReady;
    if (request !== toolbarRequest) return;
    const settings = await S.getSettings();
    if (request === toolbarRequest) updateToolbarState(settings.enabled);
  }

  function syncInitialBadge() {
    refreshToolbarState().catch(() => {});
  }

  if (api.runtime?.onInstalled) api.runtime.onInstalled.addListener(syncInitialBadge);
  if (api.runtime?.onStartup) api.runtime.onStartup.addListener(syncInitialBadge);
  syncInitialBadge();

  const refreshBadge = () => { refreshToolbarState().catch(() => {}); };
  S.onSettingsChanged(refreshBadge);

  if (api.runtime?.onMessage) {
    api.runtime.onMessage.addListener((raw, sender, sendResponse) => {
      if (sender?.id && api.runtime?.id && sender.id !== api.runtime.id) return false;
      const msg = S.parseMessage(raw);
      if (!msg) return false;
      switch (msg.type) {
        case 'BF_THEME_HINT':
          lastOsDark = msg.isDark;
          hasLiveThemeHint = true;
          S.setOsDark(lastOsDark);
          refreshBadge();
          return false;
        case 'BF_TOGGLE_TOAST':
        case 'BF_GET_DIAGNOSTICS':
          return false;
      }
      return false;
    });
  }

  let lastCommandToggleAt = 0;

  if (api.commands?.onCommand) {
    api.commands.onCommand.addListener(async (command) => {
      if (command !== 'toggle-barefeed') return;
      const now = Date.now();
      if (now - lastCommandToggleAt < 250) return;
      const current = await S.getSettings();
      const sc = current.shortcut;
      if (!sc?.enabled) return;
      const isDefaultAltShiftX = Boolean(
        sc.alt && sc.shift && !sc.meta && !sc.ctrl &&
        (sc.code === 'KeyX' || (sc.key || '').toLowerCase() === 'x')
      );
      if (!isDefaultAltShiftX) return;
      lastCommandToggleAt = now;
      let next;
      try {
        next = await S.setSettings({ ...current, enabled: !current.enabled });
      } catch {
        // Storage write failed: leave the toggle unchanged, no toast/badge lie.
        return;
      }
      refreshBadge();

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
