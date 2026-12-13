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

  const SESSION_ALARM_NAME = 'barefeed-session-tick';
  let lastOsDark = false;

  /**
   * @param {boolean} enabled
   * @param {{ sessionEndsAt?: number } | null} [sessionState]
   */
  function updateToolbarState(enabled, sessionState = null) {
    if (!api.action) return;
    const isEnabled = Boolean(enabled);
    const remMs = isEnabled && sessionState?.sessionEndsAt ? (sessionState.sessionEndsAt - Date.now()) : 0;
    const hasActiveSession = isEnabled && remMs > 0;
    const badgeText = !isEnabled
      ? 'OFF'
      : (hasActiveSession ? (remMs < 60_000 ? '<1m' : `${Math.ceil(remMs / 60_000)}m`) : '');
    const title = !isEnabled
      ? 'Barefeed (Paused)'
      : (hasActiveSession ? `Barefeed · ${badgeText} left` : 'Barefeed');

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

  async function startSession(minutes) {
    let [settings, sessionState] = await Promise.all([S.getSettings(), S.getSessionState()]);
    const sessionEndsAt = Date.now() + minutes * 60_000;
    let preSessionSnapshot = sessionState.preSessionSnapshot;

    if (settings.sessionMode && settings.sessionMode !== 'none' && S.PRESETS?.[settings.sessionMode]) {
      if (!preSessionSnapshot && S.PRESET_BASE) {
        preSessionSnapshot = {};
        for (const k of Object.keys(S.PRESET_BASE)) {
          preSessionSnapshot[k] = settings[k];
        }
        preSessionSnapshot.activeMode = settings.activeMode || 'bare';
      }
      settings = await S.setSettings({ ...settings, ...S.PRESETS[settings.sessionMode], activeMode: settings.sessionMode });
    }

    const nextState = await S.setSessionState({
      ...sessionState,
      sessionEndsAt,
      sessionDurationMin: minutes,
      preSessionSnapshot,
      sessionEndedByUser: false
    });
    try {
      api.alarms?.create?.(SESSION_ALARM_NAME, { periodInMinutes: 1 })?.catch?.(() => {});
    } catch {}
    updateToolbarState(settings.enabled, nextState);
  }

  async function extendSession(minutes) {
    const [settings, sessionState] = await Promise.all([S.getSettings(), S.getSessionState()]);
    const base = Math.max(Date.now(), sessionState.sessionEndsAt || 0);
    const sessionEndsAt = base + minutes * 60_000;
    const nextState = await S.setSessionState({
      ...sessionState,
      sessionEndsAt,
      sessionDurationMin: sessionState.sessionDurationMin || minutes,
      sessionEndedByUser: false
    });
    try {
      api.alarms?.create?.(SESSION_ALARM_NAME, { periodInMinutes: 1 })?.catch?.(() => {});
    } catch {}
    updateToolbarState(settings.enabled, nextState);
  }

  async function finalizeSession(endedByUser) {
    let [settings, sessionState] = await Promise.all([S.getSettings(), S.getSessionState()]);
    try {
      api.alarms?.clear?.(SESSION_ALARM_NAME)?.catch?.(() => {});
    } catch {}
    if (sessionState.preSessionSnapshot) {
      settings = await S.setSettings({ ...settings, ...sessionState.preSessionSnapshot });
    }
    const nextState = await S.setSessionState({
      ...sessionState,
      sessionEndsAt: 0,
      sessionDurationMin: 0,
      preSessionSnapshot: null,
      sessionEndedByUser: Boolean(endedByUser)
    });
    updateToolbarState(settings.enabled, nextState);
  }

  async function syncInitialBadge() {
    const [settings, savedDark, sessionState] = await Promise.all([
      S.getSettings(),
      S.getOsDark(),
      S.getSessionState()
    ]);
    lastOsDark = Boolean(savedDark);
    if (sessionState.sessionEndsAt > 0 && Date.now() >= sessionState.sessionEndsAt) {
      await finalizeSession(false);
      return;
    }
    if (sessionState.sessionEndsAt > Date.now()) {
      try {
        api.alarms?.create?.(SESSION_ALARM_NAME, { periodInMinutes: 1 })?.catch?.(() => {});
      } catch {}
    }
    updateToolbarState(settings.enabled, sessionState);
  }

  if (api.runtime?.onInstalled) api.runtime.onInstalled.addListener(syncInitialBadge);
  if (api.runtime?.onStartup) api.runtime.onStartup.addListener(syncInitialBadge);
  syncInitialBadge();

  S.onSettingsChanged((next) => {
    S.getSessionState()
      .then((st) => updateToolbarState(next.enabled, st))
      .catch(() => updateToolbarState(next.enabled, null));
  });

  S.onSessionStateChanged((nextState) => {
    S.getSettings()
      .then((s) => updateToolbarState(s.enabled, nextState))
      .catch(() => {});
  });

  if (api.alarms?.onAlarm) {
    api.alarms.onAlarm.addListener(async (alarm) => {
      if (alarm?.name !== SESSION_ALARM_NAME) return;
      const [settings, sessionState] = await Promise.all([S.getSettings(), S.getSessionState()]);
      if (sessionState.sessionEndsAt > 0 && Date.now() >= sessionState.sessionEndsAt) {
        await finalizeSession(false);
      } else {
        updateToolbarState(settings.enabled, sessionState);
      }
    });
  }

  if (api.runtime?.onMessage) {
    api.runtime.onMessage.addListener((raw, sender, sendResponse) => {
      if (sender?.id && api.runtime?.id && sender.id !== api.runtime.id) return false;
      const msg = S.parseMessage(raw);
      if (!msg) return false;
      switch (msg.type) {
        case 'BF_THEME_HINT':
          lastOsDark = msg.isDark;
          S.setOsDark(lastOsDark);
          Promise.all([S.getSettings(), S.getSessionState()])
            .then(([s, st]) => updateToolbarState(s.enabled, st))
            .catch(() => {});
          return false;
        case 'BF_START_SESSION':
          startSession(msg.minutes)
            .then(() => sendResponse({ ok: true }))
            .catch(() => sendResponse({ ok: false }));
          return true;
        case 'BF_EXTEND_SESSION':
          extendSession(msg.minutes)
            .then(() => sendResponse({ ok: true }))
            .catch(() => sendResponse({ ok: false }));
          return true;
        case 'BF_END_SESSION':
          finalizeSession(true)
            .then(() => sendResponse({ ok: true }))
            .catch(() => sendResponse({ ok: false }));
          return true;
        case 'BF_CLOSE_TAB':
          finalizeSession(true).finally(() => {
            if (sender?.tab?.id && api.tabs?.remove) {
              try {
                api.tabs.remove(sender.tab.id).catch?.(() => {});
              } catch {}
            }
            sendResponse({ ok: true });
          });
          return true;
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
