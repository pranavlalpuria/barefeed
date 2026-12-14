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
  let hasLiveThemeHint = false;
  const savedThemeReady = S.getOsDark().then((savedDark) => {
    if (!hasLiveThemeHint) lastOsDark = savedDark;
  }).catch(() => {});
  let toolbarRequest = 0;
  let sessionQueue = Promise.resolve();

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

  async function refreshToolbarState() {
    if (!api.action) return;
    const request = ++toolbarRequest;
    if (!hasLiveThemeHint) await savedThemeReady;
    if (request !== toolbarRequest) return;
    const [settings, state] = await Promise.all([S.getSettings(), S.getSessionState()]);
    if (request === toolbarRequest) updateToolbarState(settings.enabled, state);
  }

  function queueSessionUpdate(update) {
    const task = sessionQueue.then(update);
    sessionQueue = task.catch(() => {});
    return task;
  }

  function coveredSeconds(ranges) {
    return Math.floor(ranges.reduce((ms, [start, end]) => ms + end - start, 0) / 1000);
  }

  async function recordActiveTime(start, end) {
    const current = await S.getSessionState(true);
    const now = new Date();
    const today = S.getLocalDateString(now);
    const midnight = new Date(now).setHours(0, 0, 0, 0);
    start = Math.max(start, midnight);
    end = Math.min(end, now.getTime());
    if (end <= start) return current;

    const isToday = current.todayDate === today;
    const priorRanges = isToday ? current.todayActiveRanges : [];
    if (priorRanges.some(([from, to]) => from <= start && end <= to)) return current;

    // Save the union with the total so overlapping tabs and retried messages
    // stay deduplicated even after the service worker restarts.
    const ranges = [];
    for (const [from, to] of [...priorRanges, [start, end]].sort((a, b) => a[0] - b[0])) {
      const last = ranges[ranges.length - 1];
      if (last && from <= last[1]) last[1] = Math.max(last[1], to);
      else ranges.push([from, to]);
    }
    return S.setSessionState({
      ...current,
      todayDate: today,
      todaySeconds: (isToday ? current.todaySeconds : 0) + coveredSeconds(ranges) - coveredSeconds(priorRanges),
      todayActiveRanges: ranges
    });
  }

  async function ensureSessionAlarm() {
    try {
      // Awaited inside queueSessionUpdate (L54) so a rapid service-worker
      // suspension cannot drop the registration before it lands.
      await api.alarms?.create?.(SESSION_ALARM_NAME, { periodInMinutes: 1 });
    } catch {}
  }

  async function hasNoOpenXTab() {
    try {
      if (!api.tabs?.query) return false;
      const tabs = await api.tabs.query({ url: ['https://x.com/*', 'https://twitter.com/*'] });
      return !tabs?.length;
    } catch {
      return false;
    }
  }

  // Session expiry state machine (all state is storage-backed, so any
  // service-worker wake can safely re-enter here):
  //   active (endsAt in future)
  //     -> expired: set curtainPendingAt, KEEP endsAt/duration/snapshot and
  //        KEEP the 1-min alarm; settings stay on the session preset while
  //        any open tab shows the curtain awaiting the user's choice.
  //     -> extend: pending cleared, endsAt advanced, preset re-applied,
  //        original snapshot kept (see extendSession).
  //     -> continue/close/end: finalizeSession restores the snapshot and
  //        clears endsAt/pending/snapshot + alarm.
  //     -> expired with no open X tab to show the curtain: finalize at once
  //        instead of trapping the user in a pending state forever. The
  //        next alarm tick (alarm kept while pending) re-checks this.
  async function handleSessionExpiryTick() {
    const sessionState = await S.getSessionState(true);
    if (!(sessionState.sessionEndsAt > 0) || sessionState.sessionEndedByUser) return;
    const now = Date.now();
    if (now < sessionState.sessionEndsAt) {
      await ensureSessionAlarm();
      return;
    }
    let current = sessionState;
    if (!current.curtainPendingAt) {
      current = await S.setSessionState({ ...current, curtainPendingAt: now });
    }
    if (await hasNoOpenXTab()) {
      await finalizeSession(false);
    }
  }

  async function startSession(minutes, mode) {
    const [settings, sessionState] = await Promise.all([S.getSettings(), S.getSessionState(true)]);
    const sessionEndsAt = Date.now() + minutes * 60_000;
    let preSessionSnapshot = sessionState.preSessionSnapshot;
    mode ??= settings.sessionMode;

    if (mode !== 'none' && S.PRESETS?.[mode]) {
      let snapshotBuilt = false;
      if (!preSessionSnapshot && S.PRESET_BASE) {
        preSessionSnapshot = {};
        for (const k of Object.keys(S.PRESET_BASE)) {
          preSessionSnapshot[k] = settings[k];
        }
        preSessionSnapshot.activeMode = settings.activeMode || 'bare';
        snapshotBuilt = true;
      }
      // Persist the snapshot BEFORE applying the preset: if the worker
      // dies between the two writes, the user's own settings are still
      // recoverable instead of being overwritten by the preset.
      if (snapshotBuilt) {
        await S.setSessionState({ ...sessionState, preSessionSnapshot });
      }
      await S.setSettings({ ...settings, ...S.PRESETS[mode], activeMode: mode });
    }

    await S.setSessionState({
      ...sessionState,
      sessionEndsAt,
      sessionDurationMin: minutes,
      preSessionSnapshot,
      curtainPendingAt: 0,
      sessionEndedByUser: false
    });
    await ensureSessionAlarm();
    refreshToolbarState().catch(() => {});
  }

  async function extendSession(minutes) {
    const [settings, sessionState] = await Promise.all([S.getSettings(), S.getSessionState(true)]);
    // Never invent a session: extending requires a live or curtain-pending
    // session. The message handler turns this throw into { ok: false }.
    if (!(sessionState.sessionEndsAt > 0) || sessionState.sessionEndedByUser) {
      throw new Error('no active session to extend');
    }
    const wasCurtainPending = sessionState.curtainPendingAt > 0;
    const base = Math.max(Date.now(), sessionState.sessionEndsAt || 0);
    const sessionEndsAt = base + minutes * 60_000;

    // Extending out of the pending curtain must put the session preset back
    // in force (it is normally still applied, since expiry no longer
    // finalizes early — this re-apply is idempotent insurance). The
    // ORIGINAL pre-session snapshot is kept untouched either way, so
    // ending the extended session still restores the user's own settings.
    if (wasCurtainPending) {
      const mode = settings.sessionMode;
      if (mode && mode !== 'none' && S.PRESETS?.[mode]) {
        await S.setSettings({ ...settings, ...S.PRESETS[mode], activeMode: mode });
      }
    }

    await S.setSessionState({
      ...sessionState,
      sessionEndsAt,
      sessionDurationMin: sessionState.sessionDurationMin || minutes,
      preSessionSnapshot: sessionState.preSessionSnapshot,
      curtainPendingAt: 0,
      sessionEndedByUser: false
    });
    await ensureSessionAlarm();
    refreshToolbarState().catch(() => {});
  }

  async function finalizeSession(endedByUser) {
    const [settings, sessionState] = await Promise.all([S.getSettings(), S.getSessionState(true)]);
    try {
      await api.alarms?.clear?.(SESSION_ALARM_NAME);
    } catch {}
    let restoreOk = !sessionState.preSessionSnapshot;
    if (sessionState.preSessionSnapshot) {
      try {
        await S.setSettings({ ...settings, ...sessionState.preSessionSnapshot });
        restoreOk = true;
      } catch {}
      // Continue clearing the rest of the session state below even if the
      // restore write failed, so an expired session never gets stuck
      // re-finalizing — but keep the snapshot itself until a restore
      // write has actually succeeded.
    }
    await S.setSessionState({
      ...sessionState,
      sessionEndsAt: 0,
      sessionDurationMin: 0,
      curtainPendingAt: 0,
      preSessionSnapshot: restoreOk ? null : sessionState.preSessionSnapshot,
      sessionEndedByUser: Boolean(endedByUser)
    });
    refreshToolbarState().catch(() => {});
  }

  function syncInitialBadge() {
    // A service-worker wake must never finalize an expired session out from
    // under a visible curtain: it only moves it to curtain-pending (or
    // finalizes when no X tab remains to show the curtain).
    queueSessionUpdate(() => handleSessionExpiryTick()).catch(() => {});
    refreshToolbarState().catch(() => {});
  }

  if (api.runtime?.onInstalled) api.runtime.onInstalled.addListener(syncInitialBadge);
  if (api.runtime?.onStartup) api.runtime.onStartup.addListener(syncInitialBadge);
  syncInitialBadge();

  const refreshBadge = () => { refreshToolbarState().catch(() => {}); };
  S.onSettingsChanged(refreshBadge);
  S.onSessionStateChanged(refreshBadge);

  if (api.alarms?.onAlarm) {
    api.alarms.onAlarm.addListener((alarm) => {
      if (alarm?.name !== SESSION_ALARM_NAME) return;
      queueSessionUpdate(() => handleSessionExpiryTick())
        .then(refreshBadge)
        .catch(() => {});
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
          hasLiveThemeHint = true;
          S.setOsDark(lastOsDark);
          refreshBadge();
          return false;
        case 'BF_START_SESSION':
          queueSessionUpdate(() => startSession(msg.minutes, msg.mode))
            .then(() => sendResponse({ ok: true }))
            .catch(() => sendResponse({ ok: false }));
          return true;
        case 'BF_EXTEND_SESSION':
          queueSessionUpdate(() => extendSession(msg.minutes))
            .then(() => sendResponse({ ok: true }))
            .catch(() => sendResponse({ ok: false }));
          return true;
        case 'BF_END_SESSION':
          queueSessionUpdate(() => finalizeSession(true))
            .then(() => sendResponse({ ok: true }))
            .catch(() => sendResponse({ ok: false }));
          return true;
        case 'BF_RECORD_ACTIVE_TIME':
          queueSessionUpdate(() => recordActiveTime(msg.start, msg.end))
            .then((state) => sendResponse({ ok: true, state }))
            .catch(() => sendResponse({ ok: false }));
          return true;
        case 'BF_CLOSE_TAB':
          queueSessionUpdate(() => finalizeSession(true)).then(() => {
            if (sender?.tab?.id && api.tabs?.remove) {
              try {
                api.tabs.remove(sender.tab.id).catch?.(() => {});
              } catch {}
            }
            sendResponse({ ok: true });
          }).catch(() => sendResponse({ ok: false }));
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
