/* ============================================================================
   Barefeed — session.js
   Foreground daily time tracker + session-end gentle curtain.
   Extracted from content.js (Phase 1); behavior is unchanged.
   Loaded before content.js; content.js wires dependencies via init().
   ============================================================================ */
(() => {
  'use strict';

  const S = globalThis.BarefeedSchema;
  if (!S) return;

  let getSettings = () => ({ enabled: false });
  let showToast = () => {};

  let activeTickStartedAt = 0;
  let sessionStateCache = null;
  let sessionEndTimer = 0;
  let deferredCurtain = false;
  let activeCurtainDuration = 0;
  let flushInFlight = false;
  let initialized = false;

  function formatTodayDuration(totalSeconds) {
    const secs = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    if (secs < 60) return `${secs}s`;
    const mins = Math.floor(secs / 60);
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    const remMins = mins % 60;
    return remMins > 0 ? `${hours}h ${remMins}m` : `${hours}h`;
  }

  function isComposerFocused() {
    const el = document.activeElement;
    return Boolean(el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable));
  }

  async function flushDailySeconds() {
    if (flushInFlight) return sessionStateCache;
    if (!activeTickStartedAt) return sessionStateCache;
    const now = Date.now();
    const elapsedSec = Math.floor((now - activeTickStartedAt) / 1000);
    if (elapsedSec < 1) {
      if (document.visibilityState !== 'visible' || !getSettings().enabled) {
        activeTickStartedAt = 0;
      }
      return sessionStateCache;
    }
    activeTickStartedAt = (document.visibilityState === 'visible' && getSettings().enabled) ? now : 0;
    flushInFlight = true;
    try {
      const current = await S.getSessionState();
      const today = S.getLocalDateString();
      const baseSecs = current.todayDate === today ? current.todaySeconds : 0;
      const updated = await S.setSessionState({
        ...current,
        todayDate: today,
        todaySeconds: baseSecs + elapsedSec
      });
      sessionStateCache = updated;
      return updated;
    } catch {
      return sessionStateCache;
    } finally {
      flushInFlight = false;
    }
  }

  function dismissSessionCurtain() {
    deferredCurtain = false;
    clearTimeout(sessionEndTimer);
    sessionEndTimer = 0;
    const existing = document.getElementById('bf-session-curtain');
    if (existing) existing.remove();
  }

  function showSessionCurtain(durationMin, todaySeconds) {
    if (!document.body || !getSettings().enabled) return;
    const existing = document.getElementById('bf-session-curtain');
    if (existing) existing.remove();

    const curtain = document.createElement('div');
    curtain.id = 'bf-session-curtain';
    curtain.setAttribute('role', 'dialog');
    curtain.setAttribute('aria-modal', 'true');
    curtain.setAttribute('aria-labelledby', 'bf-curtain-title');

    const card = document.createElement('div');
    card.className = 'bf-curtain-card';

    const title = document.createElement('h2');
    title.id = 'bf-curtain-title';
    title.className = 'bf-curtain-title';
    title.textContent = `${durationMin || 10} minutes up`;

    const sub = document.createElement('p');
    sub.className = 'bf-curtain-sub';
    sub.textContent = `Today on X: ${formatTodayDuration(todaySeconds)}`;

    const actions = document.createElement('div');
    actions.className = 'bf-curtain-actions';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'bf-curtain-btn-primary';
    closeBtn.textContent = 'Close tab';
    closeBtn.addEventListener('click', () => {
      try {
        S.extApi?.runtime?.sendMessage?.({ type: 'BF_CLOSE_TAB' })?.catch?.(() => {});
      } catch {}
    });

    const extendBtn = document.createElement('button');
    extendBtn.type = 'button';
    extendBtn.className = 'bf-curtain-btn-secondary';
    extendBtn.textContent = '+5 min';
    extendBtn.addEventListener('click', () => {
      dismissSessionCurtain();
      try {
        S.extApi?.runtime?.sendMessage?.({ type: 'BF_EXTEND_SESSION', minutes: 5 })?.catch?.(() => {});
      } catch {}
    });

    actions.append(closeBtn, extendBtn);

    const continueBtn = document.createElement('button');
    continueBtn.type = 'button';
    continueBtn.className = 'bf-curtain-link';
    continueBtn.textContent = 'Continue anyway';
    continueBtn.addEventListener('click', () => {
      dismissSessionCurtain();
      try {
        S.extApi?.runtime?.sendMessage?.({ type: 'BF_END_SESSION' })?.catch?.(() => {});
      } catch {}
    });

    card.append(title, sub, actions, continueBtn);
    curtain.appendChild(card);
    document.body.appendChild(curtain);
    requestAnimationFrame(() => curtain.setAttribute('data-visible', 'true'));
  }

  async function handleSessionExpired(durationMin) {
    if (!getSettings().enabled) return;
    activeCurtainDuration = durationMin || 10;
    const st = (await flushDailySeconds()) || (await S.getSessionState());
    const today = S.getLocalDateString();
    const todaySecs = st?.todayDate === today ? (st.todaySeconds || 0) : 0;

    if (isComposerFocused()) {
      deferredCurtain = true;
      showToast("Session ended — wrap up when you're ready");
      return;
    }
    deferredCurtain = false;
    showSessionCurtain(activeCurtainDuration, todaySecs);
  }

  function syncSessionWatcher(nextState) {
    sessionStateCache = nextState;
    if (!getSettings().enabled || nextState.sessionEndedByUser) {
      dismissSessionCurtain();
      return;
    }
    if (nextState.sessionEndsAt > Date.now()) {
      dismissSessionCurtain();
      const delay = nextState.sessionEndsAt - Date.now();
      const dur = nextState.sessionDurationMin || 10;
      sessionEndTimer = setTimeout(() => {
        handleSessionExpired(dur);
      }, delay);
    }
  }

  function init(deps = {}) {
    if (initialized) return;
    initialized = true;
    if (typeof deps.getSettings === 'function') getSettings = deps.getSettings;
    if (typeof deps.showToast === 'function') showToast = deps.showToast;

    activeTickStartedAt = (document.visibilityState === 'visible' && getSettings().enabled) ? Date.now() : 0;

    setInterval(() => {
      if (document.visibilityState === 'visible' && getSettings().enabled) {
        flushDailySeconds();
      }
    }, 30_000);

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        if (getSettings().enabled && !activeTickStartedAt) {
          activeTickStartedAt = Date.now();
        }
      } else {
        flushDailySeconds();
      }
    });

    window.addEventListener('pagehide', () => {
      flushDailySeconds();
    });

    document.addEventListener('focusout', () => {
      if (!deferredCurtain) return;
      setTimeout(async () => {
        if (!deferredCurtain || !getSettings().enabled || isComposerFocused()) return;
        deferredCurtain = false;
        const st = (await flushDailySeconds()) || (await S.getSessionState());
        const today = S.getLocalDateString();
        const todaySecs = st?.todayDate === today ? (st.todaySeconds || 0) : 0;
        showSessionCurtain(activeCurtainDuration, todaySecs);
      }, 120);
    });

    S.getSessionState().then(syncSessionWatcher);
    S.onSessionStateChanged(syncSessionWatcher);
  }

  globalThis.BarefeedSession = Object.freeze({
    init,
    flushDailySeconds,
    dismissSessionCurtain,
    noteTickStarted() {
      if (document.visibilityState === 'visible') activeTickStartedAt = Date.now();
    }
  });
})();
