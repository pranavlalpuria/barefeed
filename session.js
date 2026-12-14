/* ============================================================================
   Barefeed — session.js
   Foreground daily time tracker + session-end gentle curtain.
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
  let dailyFlushTimer = 0;
  let deferredCurtain = false;
  let activeCurtainDuration = 0;
  let curtainActionInFlight = false;
  let sessionExpiryInFlight = false;
  let curtainDismissedForEndsAt = 0;
  let lastFocusBeforeCurtain = null;
  let flushInFlight = null;
  const pendingRanges = [];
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

  async function flushDailySeconds(stop = false) {
    if (stop && dailyFlushTimer) {
      clearInterval(dailyFlushTimer);
      dailyFlushTimer = 0;
    }
    const now = Date.now();
    if (activeTickStartedAt) {
      // Cap a single range at 5 minutes: flushes run every 30s while
      // visible, so a longer gap means sleep/idle, not active time.
      const cappedEnd = Math.min(now, activeTickStartedAt + 5 * 60_000);
      if (cappedEnd > activeTickStartedAt) pendingRanges.push([activeTickStartedAt, cappedEnd]);
      activeTickStartedAt = (!stop && document.visibilityState === 'visible' && getSettings().enabled) ? now : 0;
    }
    if (!flushInFlight && pendingRanges.length) {
      flushInFlight = (async () => {
        while (pendingRanges.length) {
          const [start, end] = pendingRanges[0];
          const response = await S.extApi.runtime.sendMessage({ type: 'BF_RECORD_ACTIVE_TIME', start, end });
          if (!response?.ok) return sessionStateCache;
          pendingRanges.shift();
          sessionStateCache = response.state;
        }
        return sessionStateCache;
      })().catch(() => sessionStateCache).finally(() => { flushInFlight = null; });
    }
    return flushInFlight || sessionStateCache;
  }

  function dismissSessionCurtain() {
    deferredCurtain = false;
    clearTimeout(sessionEndTimer);
    sessionEndTimer = 0;
    const existing = document.getElementById('bf-session-curtain');
    if (existing) existing.remove();
    if (lastFocusBeforeCurtain && document.contains(lastFocusBeforeCurtain)) {
      try { lastFocusBeforeCurtain.focus({ preventScroll: true }); } catch {}
    }
    lastFocusBeforeCurtain = null;
  }

  // Curtain actions never dismiss locally first (M20): background must
  // confirm with { ok: true } before the curtain goes away. On failure the
  // curtain stays up so the user can retry; callers show brief feedback.
  async function sendCurtainAction(msg) {
    if (curtainActionInFlight) return false;
    curtainActionInFlight = true;
    try {
      const res = await S.extApi?.runtime?.sendMessage?.(msg);
      return res?.ok === true;
    } catch {
      return false;
    } finally {
      curtainActionInFlight = false;
    }
  }

  function showSessionCurtain(durationMin, todaySeconds, mountAttempts = 0) {
    if (!getSettings().enabled) return;
    if (!document.body) {
      // Early-DOM safety (L44): defer mounting until DOMContentLoaded
      // instead of silently dropping the expiry.
      if (mountAttempts >= 100) return;
      const remount = () => showSessionCurtain(durationMin, todaySeconds, mountAttempts + 1);
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', remount, { once: true });
      } else {
        requestAnimationFrame(remount);
      }
      return;
    }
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
    closeBtn.addEventListener('click', async () => {
      const ok = await sendCurtainAction({ type: 'BF_CLOSE_TAB' });
      // On success background removes this tab. On failure keep the
      // curtain up with feedback so the user can retry another action.
      if (!ok) showToast('Could not close tab — try again');
    });

    const extendBtn = document.createElement('button');
    extendBtn.type = 'button';
    extendBtn.className = 'bf-curtain-btn-secondary';
    extendBtn.textContent = '+5 min';
    extendBtn.addEventListener('click', async () => {
      const endsAtAtClick = sessionStateCache?.sessionEndsAt || 0;
      const ok = await sendCurtainAction({ type: 'BF_EXTEND_SESSION', minutes: 5 });
      if (!ok) {
        showToast('Could not extend session — try again');
        return;
      }
      curtainDismissedForEndsAt = endsAtAtClick;
      dismissSessionCurtain();
    });

    actions.append(closeBtn, extendBtn);

    const continueBtn = document.createElement('button');
    continueBtn.type = 'button';
    continueBtn.className = 'bf-curtain-link';
    continueBtn.textContent = 'Continue anyway';
    continueBtn.addEventListener('click', async () => {
      const endsAtAtClick = sessionStateCache?.sessionEndsAt || 0;
      const ok = await sendCurtainAction({ type: 'BF_END_SESSION' });
      if (!ok) {
        showToast('Could not continue session — try again');
        return;
      }
      curtainDismissedForEndsAt = endsAtAtClick;
      dismissSessionCurtain();
    });

    card.append(title, sub, actions, continueBtn);
    curtain.appendChild(card);

    // Focus trap: aria-modal promises the page behind stays unreachable.
    // Tab cycles within the curtain buttons; Escape acts as Continue.
    curtain.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        continueBtn.click();
        return;
      }
      if (event.key !== 'Tab') return;
      const btns = [closeBtn, extendBtn, continueBtn].filter((b) => b.isConnected);
      if (!btns.length) return;
      const first = btns[0];
      const last = btns[btns.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        try { last.focus({ preventScroll: true }); } catch {}
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        try { first.focus({ preventScroll: true }); } catch {}
      }
    });
    const activeEl = document.activeElement;
    lastFocusBeforeCurtain = activeEl && activeEl !== document.body && typeof activeEl.focus === 'function'
      ? activeEl : null;
    document.body.appendChild(curtain);
    requestAnimationFrame(() => {
      curtain.setAttribute('data-visible', 'true');
      if (curtain.isConnected) {
        try { closeBtn.focus({ preventScroll: true }); } catch {}
      }
    });
  }

  async function handleSessionExpired(durationMin) {
    if (!getSettings().enabled || sessionExpiryInFlight) return;
    sessionExpiryInFlight = true;
    try {
      activeCurtainDuration = durationMin || 10;
      const endsAtAtEntry = sessionStateCache?.sessionEndsAt || 0;
      const st = (await flushDailySeconds()) || (await S.getSessionState());
      // Re-check after the waits: the user may have extended/ended the
      // session (or paused Barefeed) while the flushes were in flight, in
      // which case this expiry is stale and must not show the curtain.
      if (!getSettings().enabled || sessionStateCache?.sessionEndedByUser) return;
      if (endsAtAtEntry && sessionStateCache?.sessionEndsAt !== endsAtAtEntry) return;
      const today = S.getLocalDateString();
      const todaySecs = st?.todayDate === today ? (st.todaySeconds || 0) : 0;

      if (isComposerFocused()) {
        deferredCurtain = true;
        showToast("Session ended — wrap up when you're ready");
        return;
      }
      deferredCurtain = false;
      showSessionCurtain(activeCurtainDuration, todaySecs);
    } finally {
      sessionExpiryInFlight = false;
    }
  }

  function syncSessionWatcher(nextState) {
    sessionStateCache = nextState;
    if (!getSettings().enabled || nextState.sessionEndedByUser) {
      dismissSessionCurtain();
      return;
    }
    clearTimeout(sessionEndTimer);
    sessionEndTimer = 0;
    if (nextState.sessionEndsAt > Date.now()) {
      dismissSessionCurtain();
      const delay = nextState.sessionEndsAt - Date.now();
      const dur = nextState.sessionDurationMin || 10;
      sessionEndTimer = setTimeout(() => {
        handleSessionExpired(dur);
      }, delay);
      return;
    }
    // Already expired (M19): tab reloaded/bfcached/woke after expiry, or
    // background marked the session curtain-pending. Show the curtain —
    // unless this expiry was already acted on here, an action is still in
    // flight, or the curtain/deferred toast is already up (state writes
    // such as daily-time flushes rebroadcast without re-showing it).
    if (nextState.sessionEndsAt > 0) {
      if (curtainActionInFlight) return;
      if (curtainDismissedForEndsAt === nextState.sessionEndsAt) return;
      if (deferredCurtain || document.getElementById('bf-session-curtain')) return;
      handleSessionExpired(nextState.sessionDurationMin || 10);
    }
  }

  // The 30s daily-time flush runs only while Barefeed is on. Turning
  // Barefeed off clears it instead of waking every 30s for the page life;
  // noteTickStarted / visibility / pageshow restart it on re-enable.
  function syncDailyFlushTimer() {
    if (getSettings().enabled) {
      if (!dailyFlushTimer) dailyFlushTimer = setInterval(tickDailyFlush, 30_000);
    } else if (dailyFlushTimer) {
      clearInterval(dailyFlushTimer);
      dailyFlushTimer = 0;
    }
  }

  function tickDailyFlush() {
    if (!getSettings().enabled) {
      syncDailyFlushTimer();
      return;
    }
    if (document.visibilityState === 'visible') flushDailySeconds();
  }

  function init(deps = {}) {
    if (initialized) return;
    initialized = true;
    if (typeof deps.getSettings === 'function') getSettings = deps.getSettings;
    if (typeof deps.showToast === 'function') showToast = deps.showToast;

    activeTickStartedAt = (document.visibilityState === 'visible' && getSettings().enabled) ? Date.now() : 0;

    syncDailyFlushTimer();

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        if (getSettings().enabled && !activeTickStartedAt) {
          activeTickStartedAt = Date.now();
          syncDailyFlushTimer();
        }
      } else {
        flushDailySeconds();
      }
    });

    // Window blur is not a visibility change: an unfocused but visible tab
    // (second monitor, split screen) must not keep accruing active time.
    // Flush up to the blur moment (capped), then pause until focus returns.
    window.addEventListener('blur', () => {
      flushDailySeconds();
      activeTickStartedAt = 0;
    });
    window.addEventListener('focus', () => {
      if (getSettings().enabled && !activeTickStartedAt) {
        activeTickStartedAt = Date.now();
        syncDailyFlushTimer();
      }
    });

    window.addEventListener('pagehide', () => {
      flushDailySeconds(true);
    });
    window.addEventListener('pageshow', () => {
      if (document.visibilityState === 'visible' && getSettings().enabled && !activeTickStartedAt) {
        activeTickStartedAt = Date.now();
        syncDailyFlushTimer();
      }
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
      syncDailyFlushTimer();
    }
  });
})();
