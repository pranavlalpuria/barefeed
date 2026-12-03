/* ============================================================================
   Barefeed — popup.js
   Monochrome Apple HIG popup with pointer-scrub toggles (.bf-toggle),
   sliding pill pickers (.bf-pill-group), wave-wake bar sliders (.wks),
   left-side icons on every feature row, editable 2x2 Quick Toggles, and
   auto/light/dark theme sync.
   ============================================================================ */
(() => {
  'use strict';

  const S = globalThis.BarefeedSchema;
  if (!S) return;
  const api = S.extApi;

  const CHEVRON_SVG = '<svg class="disclosure-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>';

  const FEATURE_ICONS = Object.freeze({
    width: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12H3"/><path d="m17 8 4 4-4 4"/><path d="m7 8-4 4 4 4"/></svg>',
    sidebar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/></svg>',
    tabs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h10"/></svg>',
    zen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
    font: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V4h16v3"/><path d="M12 4v16"/><path d="M8 20h8"/></svg>',
    fontSize: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19 8 5l5 14"/><path d="M4.8 14.5h6.4"/><path d="M15 19l3-8 3 8"/><path d="M16 16.5h4"/></svg>',
    postBorders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M3 18h18"/></svg>',
    railBorders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4v16"/><path d="M18 4v16"/></svg>',
    following: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    ads: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/></svg>',
    upgrade: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/></svg>',
    creatorSub: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    metrics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>',
    followers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    verifiedBadge: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l2.4 2.1 3.1-.3.8 3 2.7 1.6-.8 3 1.4 2.8-2.2 2.2.3 3.1-3 .8-1.6 2.7-3-.8-2.1 2.4-2.1-2.4-3 .8-1.6-2.7-3-.8.3-3.1L2.4 14l1.4-2.8-.8-3 2.7-1.6.8-3 3.1.3L12 2z"/><path d="m9 12 2 2 4-4"/></svg>',
    topics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h16"/><path d="M4 15h16"/><path d="M10 3 8 21"/><path d="M16 3l-2 18"/></svg>',
    discover: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>',
    repost: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>',
    composer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    newPill: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>',
    /* X.com native Grok mark (slanted slash + ring/spark geometry) */
    grokSpark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 16 8-8"/></svg>',
    spaces: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/></svg>',
    expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 3 6 6"/><path d="m9 21-6-6"/><path d="M21 3v6h-6"/><path d="M3 21v-6h6"/><path d="M21 3 14 10"/><path d="M3 21 10 14"/></svg>',
    hoverActions: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
    badgeDot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><circle cx="18" cy="5" r="2.5"/></svg>',
    tabTitle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h6l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><circle cx="18" cy="5" r="2.5"/></svg>',
    labels: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>',
    spacing: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M3 12h18"/><path d="M3 18h18"/></svg>',
    centerVert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h18"/><path d="m8 7 4-4 4 4"/><path d="m8 17 4 4 4-4"/></svg>',
    navList: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>',
    moreMenu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="1"/><circle cx="16" cy="12" r="1"/><circle cx="8" cy="12" r="1"/></svg>',
    /* X.com native brand mark */
    xLogo: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.742 21.75l-7.563-11.179 7.056-8.321h-2.456l-5.691 6.714-4.54-6.714H2.359l7.29 10.776L2.25 21.75h2.456l6.035-7.118 4.818 7.118h6.191-.008zM7.739 3.818L18.81 20.182h-2.447L5.29 3.818h2.447z"/></svg>',
    postBtn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    account: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"/><path d="m20.5 20.5-4-4"/></svg>',
    /* X.com native Grok drawer icon */
    grokDrawer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 16 8-8"/></svg>',
    /* X.com native Chat / Direct Messages speech bubble icon */
    chatDrawer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
    toggle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="10" rx="5"/><circle cx="16" cy="12" r="2.5"/></svg>',
    timeline: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="6" rx="1.5"/><rect x="4" y="14" width="16" height="6" rx="1.5"/></svg>',
    navigation: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>'
  });

  const QUICK_OPTION_MAP = new Map(S.QUICK_TOGGLE_OPTIONS.map((o) => [o.key, o]));

  const FALLBACK_ICONS = {
    home: 'M12 1.696L.622 8.807l1.06 1.696L3 9.679V19.5C3 20.881 4.119 22 5.5 22h13c1.381 0 2.5-1.119 2.5-2.5V9.679l1.318.824 1.06-1.696L12 1.696z',
    explore: 'M10.25 3.75c-3.59 0-6.5 2.91-6.5 6.5s2.91 6.5 6.5 6.5c1.795 0 3.419-.726 4.596-1.904l4.781 4.781-1.414 1.414-4.781-4.781c-1.447 1.142-3.276 1.824-5.262 1.824-4.694 0-8.5-3.806-8.5-8.5s3.806-8.5 8.5-8.5 8.5 3.806 8.5 8.5c0 1.986-.682 3.815-1.824 5.262z',
    generic: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 15a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm1-5h-2V7h2v5z'
  };
  const SAFE_SVG_TAGS = new Set(['path', 'circle', 'rect', 'polygon', 'polyline', 'line', 'ellipse']);

  const TAB_ORDER = ['timeline', 'focus', 'navigation'];

  let settings = S.sanitizeSettings(null);
  let detectedNav = null;
  let detectedSidebar = null;
  let activeTab = 'timeline';
  let engagementsOpen = false;
  let sidebarOpen = false;
  let recordingShortcut = false;
  let isSweepingSlider = false;
  let resetConfirmTimer = null;
  let feedbackTimer = null;
  let prevSearchActive = false;

  let masterToggleApi = null;
  let mainTabPillApi = null;
  let themePillApi = null;
  const pillGroupApis = [];
  let activeTabBindings = [];
  let quickEditBindings = [];
  let navItemBindings = [];

  const mediaDark = window.matchMedia('(prefers-color-scheme: dark)');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReducedMotion = () => Boolean(reducedMotionQuery?.matches);

  try {
    const savedEarlyTheme = localStorage.getItem(S.THEME_CACHE_KEY) || 'auto';
    const earlyDark = savedEarlyTheme === 'dark' || (savedEarlyTheme === 'auto' && mediaDark.matches);
    document.documentElement.setAttribute('data-theme', earlyDark ? 'dark' : 'light');
  } catch {}

  function snapAllPills() {
    if (mainTabPillApi) mainTabPillApi.snap();
    if (themePillApi) themePillApi.snap();
    for (const apiItem of pillGroupApis) {
      if (apiItem.element.isConnected) apiItem.snap();
    }
  }

  function applyTheme(mode) {
    const isDark = mode === 'dark' || (mode === 'auto' && mediaDark.matches);
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    try { localStorage.setItem(S.THEME_CACHE_KEY, mode); } catch {}
    if (themePillApi) themePillApi.setValue(mode);
    requestAnimationFrame(snapAllPills);
  }

  mediaDark.addEventListener('change', () => {
    if (settings.theme === 'auto') applyTheme('auto');
  });

  window.addEventListener('resize', snapAllPills, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(snapAllPills).catch(() => {});
  }

  function showFeedback(message) {
    const toast = document.getElementById('feedbackToast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => toast.classList.remove('visible'), 1800);
  }

  async function detectCurrentTab() {
    const openLink = document.getElementById('openXLink');
    if (!openLink || !api?.tabs?.query) return;
    try {
      const tabs = await api.tabs.query({ active: true, currentWindow: true });
      const url = tabs?.[0]?.url || '';
      openLink.classList.toggle('visible', !/^https?:\/\/(x|twitter)\.com\//i.test(url));
    } catch {
      openLink.classList.add('visible');
    }
  }

  /* --------------------------------------------------------------------------
     Design Element Factories: Toggle, PillGroup, WakeSlider
     -------------------------------------------------------------------------- */

  function createToggle({ label, checked = false, compact = false, disabled = false, onChange }) {
    const root = document.createElement('label');
    root.className = 'bf-toggle' + (compact ? ' is-compact' : '') + (disabled ? ' is-disabled' : '');

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = Boolean(checked);
    input.disabled = Boolean(disabled);
    input.setAttribute('aria-label', label);

    const track = document.createElement('span');
    track.className = 'bf-toggle-track';
    root.append(input, track);

    const pad = 2;
    const knobSize = compact ? 18 : 20;
    const defaultTravel = compact ? 16 : 20;
    const SPRING_K = 430;
    const SPRING_D = 31;

    let isDisabled = Boolean(disabled);
    let pointerId = null;
    let startX = 0;
    let lastX = 0;
    let lastMoveTime = 0;
    let signedVelPx = 0;
    let dragged = false;
    let suppressClick = false;
    let rafId = 0;
    let pos = input.checked ? 1 : 0;
    let vel = 0;
    let goal = pos;
    let lastSyncedChecked = input.checked;

    function getTravel() {
      const w = root.clientWidth;
      return w > 0 ? Math.max(4, w - knobSize - pad * 2) : defaultTravel;
    }

    function writeKnob(p, sx = 1, sy = 1) {
      const clampedP = Math.max(-0.06, Math.min(1.06, p));
      const x = pad + clampedP * getTravel();
      track.style.setProperty('--t-x', `${x.toFixed(2)}px`);
      track.style.setProperty('--t-sx', sx.toFixed(3));
      track.style.setProperty('--t-sy', sy.toFixed(3));
    }

    function runSpringTo(targetGoal) {
      goal = targetGoal;
      cancelAnimationFrame(rafId);
      rafId = 0;

      if (prefersReducedMotion() || (Math.abs(goal - pos) <= 0.001 && Math.abs(vel) <= 0.01)) {
        pos = goal;
        vel = 0;
        writeKnob(goal, 1, 1);
        return;
      }

      let prev = performance.now();

      const tick = (now) => {
        const frameDt = Math.min(0.033, Math.max(0.001, (now - prev) / 1000));
        prev = now;

        const steps = Math.max(1, Math.ceil(frameDt / 0.004));
        const subDt = frameDt / steps;
        for (let s = 0; s < steps; s++) {
          const force = (goal - pos) * SPRING_K - vel * SPRING_D;
          vel += force * subDt;
          pos += vel * subDt;
        }

        const speedNorm = Math.min(1, Math.abs(vel) / 9);
        const sx = 1 + speedNorm * 0.15;
        const sy = 1 - speedNorm * 0.065;

        if (Math.abs(goal - pos) > 0.001 || Math.abs(vel) > 0.01) {
          writeKnob(pos, sx, sy);
          rafId = requestAnimationFrame(tick);
        } else {
          pos = goal;
          vel = 0;
          writeKnob(goal, 1, 1);
          rafId = 0;
        }
      };

      rafId = requestAnimationFrame(tick);
    }

    root.addEventListener('click', (e) => {
      if (isDisabled) {
        e.preventDefault();
        return;
      }
      if (suppressClick) {
        e.preventDefault();
        e.stopPropagation();
        suppressClick = false;
      }
    }, true);

    root.addEventListener('pointerdown', (e) => {
      if (isDisabled || e.button !== 0) return;
      cancelAnimationFrame(rafId);
      rafId = 0;
      vel = 0;
      pointerId = e.pointerId;
      startX = e.clientX;
      lastX = e.clientX;
      lastMoveTime = performance.now();
      signedVelPx = 0;
      dragged = false;
      if (!prefersReducedMotion()) writeKnob(pos, 1.07, 0.94);
      try { root.setPointerCapture(pointerId); } catch {}
    });

    root.addEventListener('pointermove', (e) => {
      if (isDisabled || pointerId !== e.pointerId) return;
      const now = performance.now();
      const dt = Math.max(0.004, (now - lastMoveTime) / 1000);
      const dx = e.clientX - startX;
      const stepDelta = e.clientX - lastX;
      lastX = e.clientX;
      lastMoveTime = now;
      signedVelPx = signedVelPx * 0.55 + (stepDelta / dt) * 0.45;

      if (!dragged && Math.abs(dx) > 2.5) {
        dragged = true;
      }
      if (dragged) {
        const travel = getTravel();
        const startPos = (input.checked ? 1 : 0) * travel;
        const nextPx = Math.max(0, Math.min(travel, startPos + dx));
        pos = nextPx / travel;
        const velNorm = Math.min(1, Math.abs(signedVelPx) / 600);
        writeKnob(pos, 1.07 + velNorm * 0.11, 0.94 - velNorm * 0.04);
      }
    });

    function finishPointer(e) {
      if (pointerId !== e.pointerId) return;
      const wasDragged = dragged;
      const travel = getTravel();
      const releaseVel = Math.max(-14, Math.min(14, signedVelPx / Math.max(1, travel)));
      pointerId = null;
      dragged = false;
      signedVelPx = 0;
      try { root.releasePointerCapture(e.pointerId); } catch {}

      if (wasDragged && !isDisabled) {
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 0);
        const projected = Math.max(0, Math.min(1, pos + releaseVel * 0.04));
        const nextChecked = projected >= 0.5;
        e.preventDefault();
        vel = releaseVel;
        if (nextChecked !== input.checked) {
          input.checked = nextChecked;
          lastSyncedChecked = input.checked;
          runSpringTo(input.checked ? 1 : 0);
          if (typeof onChange === 'function') onChange(input.checked);
        } else {
          runSpringTo(input.checked ? 1 : 0);
        }
      } else if (e.type === 'pointercancel') {
        runSpringTo(input.checked ? 1 : 0);
      } else {
        writeKnob(pos, 1, 1);
        const expectedChecked = input.checked;
        queueMicrotask(() => {
          if (input.checked === expectedChecked && !rafId && Math.abs((expectedChecked ? 1 : 0) - pos) > 0.002) {
            runSpringTo(expectedChecked ? 1 : 0);
          }
        });
      }
    }

    root.addEventListener('pointerup', finishPointer);
    root.addEventListener('pointercancel', finishPointer);

    input.addEventListener('change', () => {
      lastSyncedChecked = input.checked;
      runSpringTo(input.checked ? 1 : 0);
      if (!isDisabled && typeof onChange === 'function') onChange(input.checked);
    });

    writeKnob(pos, 1, 1);

    return {
      element: root,
      setChecked(val) {
        const nextBool = Boolean(val);
        const changed = nextBool !== lastSyncedChecked || input.checked !== nextBool;
        input.checked = nextBool;
        lastSyncedChecked = nextBool;
        if (changed) {
          runSpringTo(nextBool ? 1 : 0);
        } else if (!rafId) {
          pos = nextBool ? 1 : 0;
          vel = 0;
          writeKnob(pos, 1, 1);
        }
      },
      setDisabled(nextDisabled) {
        isDisabled = Boolean(nextDisabled);
        input.disabled = isDisabled;
        root.classList.toggle('is-disabled', isDisabled);
      }
    };
  }

  const lastPillPositions = new Map();

  function createPillGroup({ label, options, value, fullWidth = false, compact = false, onChange, registerDynamic = true }) {
    const group = document.createElement('div');
    group.className = 'bf-pill-group' + (fullWidth ? ' is-full' : '') + (compact ? ' is-compact' : '');
    if (fullWidth) group.setAttribute('data-full-width', '');
    group.setAttribute('role', 'radiogroup');
    group.setAttribute('aria-label', label);

    const track = document.createElement('div');
    track.className = 'bf-pill-track';
    group.appendChild(track);

    const thumb = document.createElement('span');
    thumb.className = 'bf-pill-thumb';
    thumb.setAttribute('aria-hidden', 'true');
    track.appendChild(thumb);

    const PILL_K = 480;
    const PILL_D = 38;

    let current = value;
    let rafId = 0;
    let curX = null;
    let curW = null;
    let vx = 0;
    let vw = 0;
    let targetX = 0;
    let targetW = 0;
    let mountedAnimated = false;

    function updateEdgeFades() {
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      if (maxScroll <= 2) {
        track.removeAttribute('data-fade-start');
        track.removeAttribute('data-fade-end');
        return;
      }
      if (track.scrollLeft > 2) track.setAttribute('data-fade-start', '');
      else track.removeAttribute('data-fade-start');

      if (track.scrollLeft < maxScroll - 2) track.setAttribute('data-fade-end', '');
      else track.removeAttribute('data-fade-end');
    }

    track.addEventListener('scroll', updateEdgeFades, { passive: true });

    const buttons = options.map((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bf-pill-opt';
      if (opt.fontPreview) btn.style.fontFamily = opt.fontPreview;

      const lblSpan = document.createElement('span');
      lblSpan.className = 'bf-pill-label';
      if (opt.showFontGlyph) {
        const badge = document.createElement('span');
        badge.className = 'font-glyph-badge';
        badge.setAttribute('aria-hidden', 'true');
        badge.textContent = 'Aa';
        const txt = document.createElement('span');
        txt.textContent = opt.label;
        lblSpan.append(badge, txt);
      } else if (opt.icon && FEATURE_ICONS[opt.icon]) {
        const ico = document.createElement('span');
        ico.setAttribute('aria-hidden', 'true');
        ico.innerHTML = FEATURE_ICONS[opt.icon];
        ico.style.cssText = 'display:inline-flex;width:13px;height:13px;margin-right:5px;vertical-align:-2px;';
        lblSpan.append(ico, document.createTextNode(opt.label));
      } else {
        lblSpan.textContent = opt.label;
      }
      btn.appendChild(lblSpan);
      btn.dataset.val = String(opt.value);
      btn.addEventListener('click', () => {
        if (opt.value !== current) {
          setValue(opt.value, true, true);
          btn.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest', inline: 'nearest' });
        }
      });
      track.appendChild(btn);
      return btn;
    });

    function applyThumbRect(x, w, stretch = 0) {
      const safeW = Math.max(0, w);
      thumb.style.setProperty('--pg-w', `${safeW.toFixed(2)}px`);
      thumb.style.setProperty('--pg-x', `${x.toFixed(2)}px`);
      thumb.style.setProperty('--pg-sx', `${(1 + stretch).toFixed(3)}`);
      lastPillPositions.set(label, { x, w: safeW, val: String(current) });
    }

    function animateThumb() {
      cancelAnimationFrame(rafId);
      rafId = 0;

      if (prefersReducedMotion()) {
        curX = targetX;
        curW = targetW;
        vx = 0;
        vw = 0;
        applyThumbRect(targetX, targetW, 0);
        return;
      }

      let prev = performance.now();

      const stepFrame = (now) => {
        const frameDt = Math.min(0.033, Math.max(0.001, (now - prev) / 1000));
        prev = now;

        const steps = Math.max(1, Math.ceil(frameDt / 0.004));
        const subDt = frameDt / steps;
        for (let s = 0; s < steps; s++) {
          const fx = (targetX - curX) * PILL_K - vx * PILL_D;
          const fw = (targetW - curW) * PILL_K - vw * PILL_D;
          vx += fx * subDt;
          vw += fw * subDt;
          curX += vx * subDt;
          curW += vw * subDt;
        }

        const dx = Math.abs(targetX - curX);
        const dw = Math.abs(targetW - curW);
        const speed = Math.abs(vx) + Math.abs(vw) * 0.5;
        const stretch = Math.min(0.035, speed / 18000);

        if (dx > 0.08 || dw > 0.08 || Math.abs(vx) > 1.5 || Math.abs(vw) > 1.5) {
          applyThumbRect(curX, curW, stretch);
          rafId = requestAnimationFrame(stepFrame);
        } else {
          curX = targetX;
          curW = targetW;
          vx = 0;
          vw = 0;
          applyThumbRect(targetX, targetW, 0);
          rafId = 0;
        }
      };

      rafId = requestAnimationFrame(stepFrame);
    }

    function syncThumb(animate) {
      updateEdgeFades();
      const active = buttons.find((b) => b.dataset.val === String(current)) || buttons[0];
      if (!active || !active.offsetWidth) return;
      targetX = active.offsetLeft;
      targetW = active.offsetWidth;

      if (!mountedAnimated) {
        mountedAnimated = true;
        const saved = lastPillPositions.get(label);
        if (saved && saved.w > 0 && saved.val !== String(current)) {
          curX = saved.x;
          curW = saved.w;
          applyThumbRect(curX, curW, 0);
          animateThumb();
          return;
        }
        curX = targetX;
        curW = targetW;
        applyThumbRect(targetX, targetW, 0);
        return;
      }

      if (!animate) {
        if (rafId) return;
        curX = targetX;
        curW = targetW;
        vx = 0;
        vw = 0;
        applyThumbRect(targetX, targetW, 0);
        return;
      }

      if (curX === null || curW === null) {
        curX = targetX;
        curW = targetW;
      }
      animateThumb();
    }

    function setValue(nextVal, animate = true, emit = false) {
      current = nextVal;
      buttons.forEach((b) => {
        const selected = b.dataset.val === String(current);
        b.setAttribute('aria-selected', String(selected));
        b.tabIndex = selected ? 0 : -1;
      });
      syncThumb(animate);
      if (emit && typeof onChange === 'function') onChange(current);
    }

    group.addEventListener('keydown', (e) => {
      const idx = buttons.findIndex((b) => b.dataset.val === String(current));
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        const next = (idx + 1) % buttons.length;
        buttons[next].focus();
        setValue(options[next].value, true, true);
        buttons[next].scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest', inline: 'nearest' });
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        const prev = (idx - 1 + buttons.length) % buttons.length;
        buttons[prev].focus();
        setValue(options[prev].value, true, true);
        buttons[prev].scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest', inline: 'nearest' });
      }
    });

    setValue(value, false, false);
    requestAnimationFrame(() => {
      syncThumb(true);
      requestAnimationFrame(() => syncThumb(true));
    });

    const ctrlApi = {
      element: group,
      setValue(v) {
        if (String(v) === String(current)) return;
        setValue(v, true, false);
      },
      snap() { syncThumb(false); }
    };
    if (registerDynamic) pillGroupApis.push(ctrlApi);
    return ctrlApi;
  }

  /* ══ Wake slider (silky-smooth GPU-composited Bencho WakeSlider port) ═══════
     Pure GPU `scale3d` transforms (zero layout reflow during animation),
     Gaussian neighbor envelope so adjacent bars move as one fluid wave,
     and throttled storage writes during active drags so 60/120fps frames stay locked. */
  function createWakeSlider({ label, iconHtml, min, max, step = 1, value, defaultVal, unit = '', bars, wake = 60, onChange }) {
    const H = 20;
    const totalSteps = Math.max(1, Math.round((max - min) / step));
    const barCount = typeof bars === 'number' ? bars : totalSteps + 1;
    const resetTarget = typeof defaultVal === 'number' ? defaultVal : Number(value);
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

    const row = document.createElement('div');
    row.className = 'row stacked';

    const header = document.createElement('div');
    header.className = 'wks-header';

    const mainLeft = document.createElement('div');
    mainLeft.className = 'row-main';
    if (iconHtml) {
      const iconSpan = document.createElement('span');
      iconSpan.className = 'row-icon';
      iconSpan.setAttribute('aria-hidden', 'true');
      iconSpan.innerHTML = iconHtml;
      mainLeft.appendChild(iconSpan);
    }
    const title = document.createElement('span');
    title.className = 'row-label';
    title.textContent = label;
    mainLeft.appendChild(title);
    header.appendChild(mainLeft);

    const wks = document.createElement('div');
    wks.className = 'wks';

    const track = document.createElement('div');
    track.className = 'wks-track';
    track.setAttribute('role', 'slider');
    track.setAttribute('tabindex', '0');
    track.setAttribute('aria-label', label);
    track.setAttribute('aria-valuemin', String(min));
    track.setAttribute('aria-valuemax', String(max));
    track.style.height = `${Math.round(H * 2.5)}px`;

    const barEls = [];
    const energy = new Float32Array(barCount);
    let down = false;
    let pointerId = null;
    let lastX = 0;
    let lastT = 0;
    let speed = 0;
    let raf = 0;
    let at = clamp((Number(value) - min) / Math.max(1e-9, max - min), 0, 1);
    let current = Number(value);
    let lastEmitted = current;
    let emitTimer = 0;
    let resetPulseTimer = 0;

    for (let i = 0; i < barCount; i++) {
      const b = document.createElement('span');
      b.className = 'wks-bar';
      b.setAttribute('aria-hidden', 'true');
      track.appendChild(b);
      barEls.push(b);
    }

    const valBtn = document.createElement('button');
    valBtn.type = 'button';
    valBtn.className = 'wks-value';
    valBtn.title = `Click to reset to ${resetTarget}${unit}`;

    wks.append(track, valBtn);
    row.append(header, wks);

    function formatNum(n) {
      return Number.isInteger(n) ? String(n) : n.toFixed(1);
    }

    function emitChange(val, immediate = false) {
      if (immediate) {
        clearTimeout(emitTimer);
        emitTimer = 0;
        if (val !== lastEmitted) {
          lastEmitted = val;
          onChange(val);
        }
        return;
      }
      if (emitTimer) return;
      emitTimer = setTimeout(() => {
        emitTimer = 0;
        if (current !== lastEmitted) {
          lastEmitted = current;
          onChange(current);
        }
      }, 45);
    }

    function paintBars() {
      const lit = Math.round(at * (barCount - 1));
      for (let i = 0; i < barEls.length; i++) {
        if (current > min && i <= lit) barEls[i].setAttribute('data-on', 'true');
        else barEls[i].removeAttribute('data-on');
      }
      track.setAttribute('aria-valuenow', String(current));
      valBtn.textContent = `${formatNum(current)}${unit}`;
    }

    function loop() {
      if (raf || prefersReducedMotion()) return;
      let prev = performance.now();
      const run = (now) => {
        const dt = Math.min(0.033, Math.max(0.001, (now - prev) / 1000));
        prev = now;
        let live = false;
        const fall = Math.exp(-dt * 7.4);
        for (let i = 0; i < energy.length; i++) {
          energy[i] *= fall;
          if (energy[i] < 0.0015) energy[i] = 0;
          else live = true;
          const b = barEls[i];
          if (b) {
            const e = energy[i];
            const sy = (1 + e * 1.45).toFixed(3);
            b.style.transform = `translateZ(0) scale3d(1, ${sy}, 1)`;
          }
        }
        raf = live || down ? requestAnimationFrame(run) : 0;
      };
      raf = requestAnimationFrame(run);
    }

    function injectWave(centerPos, strength) {
      if (prefersReducedMotion()) return;
      const radius = 2.5;
      const lo = Math.max(0, Math.floor(centerPos - radius * 2));
      const hi = Math.min(barCount - 1, Math.ceil(centerPos + radius * 2));
      for (let i = lo; i <= hi; i++) {
        const d = (i - centerPos) / radius;
        const gaussian = Math.exp(-0.5 * d * d);
        const val = strength * gaussian;
        if (val > energy[i]) energy[i] = val;
      }
    }

    /* move the value to a fraction, waking every bar along a fluid wave */
    function to(f, pxPerSec, immediateEmit = false) {
      f = clamp(f, 0, 1);
      const fromPos = at * (barCount - 1);
      at = f;
      const toPos = at * (barCount - 1);

      const speedNorm = 1 - Math.exp(-pxPerSec / 700);
      const push = Math.min(1.05, (0.36 + speedNorm * 0.69) * (wake / 60));

      const steps = Math.max(1, Math.ceil(Math.abs(toPos - fromPos)));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const pos = fromPos + (toPos - fromPos) * t;
        const trailFactor = 0.72 + 0.28 * t;
        injectWave(pos, push * trailFactor);
      }

      const rawVal = min + f * (max - min);
      const snapped = Math.round(rawVal / step) * step;
      current = Number(clamp(snapped, min, max).toFixed(2));
      paintBars();
      emitChange(current, immediateEmit);
      loop();
    }

    function frac(clientX) {
      const r = track.getBoundingClientRect();
      return clamp((clientX - r.left) / Math.max(1, r.width), 0, 1);
    }

    track.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      try { track.setPointerCapture(e.pointerId); } catch {}
      pointerId = e.pointerId;
      down = true;
      isSweepingSlider = true;
      track.classList.add('is-sweeping');
      lastX = e.clientX;
      lastT = performance.now();
      speed = 0;

      const f = frac(e.clientX);
      to(f, 520, false);
      injectWave(f * (barCount - 1), Math.min(1.0, 0.85 * (wake / 60)));
      loop();
    });

    track.addEventListener('pointermove', (e) => {
      if (!down || pointerId !== e.pointerId) return;
      const now = performance.now();
      const dt = Math.max(0.004, (now - lastT) / 1000);
      const v = Math.abs(e.clientX - lastX) / dt;
      speed = speed * 0.65 + v * 0.35;
      lastX = e.clientX;
      lastT = now;
      to(frac(e.clientX), speed, false);
    });

    function stopSweep(e) {
      if (pointerId !== null && e && e.pointerId !== pointerId) return;
      down = false;
      isSweepingSlider = false;
      pointerId = null;
      track.classList.remove('is-sweeping');
      if (e && typeof e.pointerId === 'number') {
        try { track.releasePointerCapture(e.pointerId); } catch {}
      }
      emitChange(current, true);
      loop();
    }

    track.addEventListener('pointerup', stopSweep);
    track.addEventListener('pointercancel', stopSweep);

    track.addEventListener('keydown', (e) => {
      const mult = e.shiftKey ? 5 : 1;
      const delta = step * mult;
      let next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = current + delta;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = current - delta;
      if (e.key === 'Home') next = min;
      if (e.key === 'End') next = max;
      if (next === null) return;
      e.preventDefault();
      const clampedNext = Number(clamp(next, min, max).toFixed(2));
      to((clampedNext - min) / Math.max(1e-9, max - min), 650, true);
    });

    valBtn.addEventListener('click', () => {
      if (current === resetTarget) return;
      const clampedReset = Number(clamp(resetTarget, min, max).toFixed(2));
      to((clampedReset - min) / Math.max(1e-9, max - min), 520, true);
      valBtn.classList.add('just-reset');
      clearTimeout(resetPulseTimer);
      resetPulseTimer = setTimeout(() => valBtn.classList.remove('just-reset'), 240);
      showFeedback(`Reset to ${formatNum(clampedReset)}${unit}`);
    });

    paintBars();

    return {
      element: row,
      setValue(v) {
        const nextVal = Number(clamp(Number(v), min, max).toFixed(2));
        if (nextVal === current) return;
        const nextAt = (nextVal - min) / Math.max(1e-9, max - min);
        if (down) {
          current = nextVal;
          at = nextAt;
          paintBars();
        } else {
          at = nextAt;
          current = nextVal;
          lastEmitted = nextVal;
          paintBars();
          injectWave(at * (barCount - 1), 0.55);
          loop();
        }
      }
    };
  }

  /* --------------------------------------------------------------------------
     Icon & Row Helpers
     -------------------------------------------------------------------------- */

  function createSvg(liveIcon, key) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('fill', 'currentColor');
    if (liveIcon?.shapes?.length) {
      svg.setAttribute('viewBox', liveIcon.viewBox || '0 0 24 24');
      for (const sh of liveIcon.shapes) {
        if (!SAFE_SVG_TAGS.has(sh.tag)) continue;
        const el = document.createElementNS(ns, sh.tag);
        for (const [k, v] of Object.entries(sh.attrs || {})) el.setAttribute(k, String(v));
        svg.appendChild(el);
      }
      return svg;
    }
    svg.setAttribute('viewBox', '0 0 24 24');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', FALLBACK_ICONS[key] || FALLBACK_ICONS.generic);
    svg.appendChild(path);
    return svg;
  }

  const NATIVE_NAV_ICON_MAP = {
    grokSpark: 'grok',
    grokDrawer: 'grok',
    verifiedBadge: 'premium'
  };

  function makeRowIcon(iconKey) {
    const span = document.createElement('span');
    span.className = 'row-icon';
    span.setAttribute('aria-hidden', 'true');
    const navKey = NATIVE_NAV_ICON_MAP[iconKey];
    const navItem = navKey && detectedNav?.items?.find((i) => i.key === navKey && i.icon?.shapes?.length);
    if (navItem) {
      span.appendChild(createSvg(navItem.icon, navKey));
    } else {
      span.innerHTML = FEATURE_ICONS[iconKey] || FEATURE_ICONS.toggle;
    }
    return span;
  }

  function getActiveSidebarCards() {
    if (!detectedSidebar?.items?.length) return [];
    const seen = new Set();
    return [...detectedSidebar.items]
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .filter((c) => !seen.has(c.key) && seen.add(c.key));
  }

  /* --------------------------------------------------------------------------
     Quick Toggles (2x2 Monochrome Grid + Edit Subview)
     -------------------------------------------------------------------------- */

  function renderQuickToggles() {
    const grid = document.getElementById('quickTogglesGrid');
    if (!grid) return;

    const existingBtns = Array.from(grid.children);
    const desiredKeys = settings.quickToggles || [];
    const canSyncInPlace = existingBtns.length === desiredKeys.length &&
      existingBtns.every((b, idx) => b.dataset.key === desiredKeys[idx]);

    if (canSyncInPlace) {
      for (const btn of existingBtns) {
        const key = btn.dataset.key;
        const nextPressed = String(Boolean(settings[key]));
        const prevPressed = btn.getAttribute('aria-pressed');
        if (prevPressed !== nextPressed) {
          btn.setAttribute('aria-pressed', nextPressed);
          if (nextPressed === 'true' && !prefersReducedMotion()) {
            btn.classList.remove('just-toggled');
            void btn.offsetWidth;
            btn.classList.add('just-toggled');
          }
        }
      }
      return;
    }

    grid.textContent = '';

    for (const key of desiredKeys) {
      const meta = QUICK_OPTION_MAP.get(key);
      if (!meta) continue;
      const isOn = Boolean(settings[key]);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quick-tile';
      btn.dataset.key = key;
      btn.setAttribute('aria-pressed', String(isOn));
      btn.title = meta.label;

      const iconWrap = document.createElement('span');
      iconWrap.className = 'quick-icon';
      iconWrap.setAttribute('aria-hidden', 'true');
      iconWrap.innerHTML = FEATURE_ICONS[meta.icon] || FEATURE_ICONS.toggle;

      const lbl = document.createElement('span');
      lbl.className = 'quick-label';
      lbl.textContent = meta.quickLabel;

      btn.append(iconWrap, lbl);
      btn.addEventListener('click', () => {
        saveSetting({ [key]: !Boolean(settings[key]) });
      });
      grid.appendChild(btn);
    }
  }

  function syncQuickEditView() {
    const badge = document.getElementById('quickCountBadge');
    const selected = settings.quickToggles || [];
    if (badge) badge.textContent = `${selected.length} / 4 selected`;

    for (const entry of quickEditBindings) {
      const isSelected = selected.includes(entry.key);
      const atMax = !isSelected && selected.length >= 4;
      const isOnlyOne = isSelected && selected.length <= 1;
      entry.row.classList.toggle('is-disabled', atMax);
      entry.ctrl.setDisabled(atMax || isOnlyOne);
      entry.ctrl.setChecked(isSelected);
    }
  }

  function renderQuickEditView() {
    const container = document.getElementById('quickEditList');
    const badge = document.getElementById('quickCountBadge');
    if (!container) return;
    container.textContent = '';
    quickEditBindings = [];

    const selected = settings.quickToggles || [];
    if (badge) badge.textContent = `${selected.length} / 4 selected`;

    const tabOrder = ['timeline', 'focus', 'navigation'];
    const tabNames = { timeline: 'Timeline', focus: 'Focus', navigation: 'Navigation' };

    for (const tab of tabOrder) {
      const opts = S.QUICK_TOGGLE_OPTIONS.filter((o) => o.tab === tab);
      if (!opts.length) continue;

      const sec = document.createElement('section');
      sec.className = 'section-group';
      const title = document.createElement('div');
      title.className = 'section-title';
      title.innerHTML = `<span>${tabNames[tab]}</span>`;
      const card = document.createElement('div');
      card.className = 'card';

      for (const opt of opts) {
        const isSelected = selected.includes(opt.key);
        const atMax = !isSelected && selected.length >= 4;
        const isOnlyOne = isSelected && selected.length <= 1;

        const row = document.createElement('div');
        row.className = 'row' + (atMax ? ' is-disabled' : '');

        const mainLeft = document.createElement('div');
        mainLeft.className = 'row-main';
        mainLeft.appendChild(makeRowIcon(opt.icon));

        const lbl = document.createElement('span');
        lbl.className = 'row-label';
        lbl.textContent = opt.label;
        mainLeft.appendChild(lbl);

        const toggleCtrl = createToggle({
          label: opt.label,
          checked: isSelected,
          disabled: atMax || isOnlyOne,
          onChange: (checked) => {
            const currentSelected = settings.quickToggles || [];
            let next = [...currentSelected];
            if (checked) {
              if (next.length >= 4) {
                showFeedback('Maximum 4 quick toggles');
                syncQuickEditView();
                return;
              }
              if (!next.includes(opt.key)) next.push(opt.key);
            } else {
              if (next.length <= 1) {
                showFeedback('Keep at least 1 quick toggle');
                syncQuickEditView();
                return;
              }
              next = next.filter((k) => k !== opt.key);
            }
            saveSetting({ quickToggles: next });
          }
        });

        row.append(mainLeft, toggleCtrl.element);
        card.appendChild(row);
        quickEditBindings.push({ key: opt.key, row, ctrl: toggleCtrl });
      }

      sec.append(title, card);
      container.appendChild(sec);
    }
  }

  /* --------------------------------------------------------------------------
     Feature Row Rendering (Inline Option Pickers, Wake Sliders, Toggles)
     -------------------------------------------------------------------------- */

  function wrapCollapsible(node, dependsOn) {
    const wrapper = document.createElement('div');
    const isOpen = Boolean(settings[dependsOn]);
    wrapper.className = 'collapsible-row' + (isOpen ? ' open' : '');
    wrapper.inert = !isOpen;
    const inner = document.createElement('div');
    inner.className = 'collapsible-row-inner';
    inner.appendChild(node);
    wrapper.appendChild(inner);
    activeTabBindings.push({ type: 'collapsible', dependsOn, wrapper });
    return wrapper;
  }

  function renderItemRow(item, options = {}) {
    if (item.dependsOn && options.skipHiddenDependency && !settings[item.dependsOn]) return null;

    if (item.type === 'drilldown') {
      const row = document.createElement('div');
      row.className = 'row';
      row.style.padding = '0';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'drill-btn';

      const mainLeft = document.createElement('div');
      mainLeft.className = 'row-main';
      mainLeft.appendChild(makeRowIcon(item.icon));
      const lbl = document.createElement('span');
      lbl.className = 'row-label';
      lbl.textContent = item.label;
      mainLeft.appendChild(lbl);

      const hiddenCount = getHiddenNavCount();
      const metaText = hiddenCount === 0 ? 'All shown' : `${hiddenCount} hidden`;
      const meta = document.createElement('span');
      meta.className = 'drill-meta';
      const metaLabel = document.createElement('span');
      metaLabel.textContent = metaText;
      const arrow = document.createElement('span');
      arrow.className = 'drill-arrow';
      arrow.textContent = '›';
      meta.append(metaLabel, arrow);

      btn.append(mainLeft, meta);
      btn.addEventListener('click', () => openSubview('navItems'));
      row.appendChild(btn);
      activeTabBindings.push({ type: 'drilldown', metaLabel });
      return row;
    }

    if (item.type === 'slider') {
      const sliderCtrl = createWakeSlider({
        label: item.label,
        iconHtml: FEATURE_ICONS[item.icon],
        min: item.min,
        max: item.max,
        step: item.step,
        value: settings[item.key],
        defaultVal: item.defaultVal,
        unit: item.unit,
        onChange: (nextVal) => saveSetting({ [item.key]: nextVal }, false)
      });
      activeTabBindings.push({ type: 'slider', key: item.key, ctrl: sliderCtrl });
      return sliderCtrl.element;
    }

    if (item.type === 'segmented') {
      const row = document.createElement('div');
      row.className = 'row stacked';

      const header = document.createElement('div');
      header.className = 'wks-header';

      const mainLeft = document.createElement('div');
      mainLeft.className = 'row-main';
      mainLeft.appendChild(makeRowIcon(item.icon));
      const lbl = document.createElement('span');
      lbl.className = 'row-label';
      lbl.textContent = item.label;
      mainLeft.appendChild(lbl);
      header.appendChild(mainLeft);

      const isFourWay = item.options.length >= 4;
      const mappedOptions = item.options.map((opt) => ({
        ...opt,
        showFontGlyph: Boolean(opt.fontPreview)
      }));

      const pillCtrl = createPillGroup({
        label: item.label,
        options: mappedOptions,
        value: settings[item.key],
        fullWidth: true,
        compact: isFourWay,
        onChange: (nextVal) => saveSetting({ [item.key]: nextVal }, false)
      });

      row.append(header, pillCtrl.element);
      activeTabBindings.push({ type: 'segmented', key: item.key, ctrl: pillCtrl });
      return row;
    }

    if (item.type === 'sidebar-group') {
      const frag = document.createDocumentFragment();
      const row = document.createElement('div');
      row.className = 'row';
      const parentOn = Boolean(settings[item.key]);

      const mainLeft = document.createElement('div');
      mainLeft.className = 'row-main';
      mainLeft.appendChild(makeRowIcon(item.icon));

      const copy = document.createElement('div');
      copy.className = 'row-copy';
      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'disclosure-trigger';
      trigger.setAttribute('aria-expanded', String(sidebarOpen));
      trigger.innerHTML = `<span class="row-label">${item.label}</span>${CHEVRON_SVG}`;
      copy.appendChild(trigger);

      let descEl = null;
      if (item.desc) {
        descEl = document.createElement('span');
        descEl.className = 'row-desc';
        descEl.textContent = parentOn ? 'All sidebar boxes hidden' : item.desc;
        copy.appendChild(descEl);
      }
      mainLeft.appendChild(copy);

      const subWrap = document.createElement('div');
      subWrap.className = 'sub-rows' + (sidebarOpen ? ' open' : '');
      subWrap.inert = !sidebarOpen;
      const subInner = document.createElement('div');
      subInner.className = 'sub-rows-inner';
      subWrap.appendChild(subInner);

      trigger.addEventListener('click', () => {
        sidebarOpen = !sidebarOpen;
        subWrap.classList.toggle('open', sidebarOpen);
        subWrap.inert = !sidebarOpen;
        trigger.setAttribute('aria-expanded', String(sidebarOpen));
      });

      const parentToggle = createToggle({
        label: item.label,
        checked: parentOn,
        onChange: (v) => {
          if (!v && !sidebarOpen) {
            sidebarOpen = true;
            subWrap.classList.add('open');
            subWrap.inert = false;
            trigger.setAttribute('aria-expanded', 'true');
          }
          saveSetting({ [item.key]: v });
        }
      });

      row.append(mainLeft, parentToggle.element);
      frag.appendChild(row);

      const childEntries = [];
      const cards = getActiveSidebarCards();
      if (!cards.length) {
        const empty = document.createElement('div');
        empty.className = 'sub-empty';
        empty.textContent = 'Open x.com with sidebar visible to sync cards.';
        subInner.appendChild(empty);
      } else {
        for (const card of cards) {
          const cRow = document.createElement('div');
          cRow.className = 'row' + (parentOn ? ' is-disabled' : '');
          const cLbl = document.createElement('span');
          cLbl.className = 'row-label';
          cLbl.textContent = card.label;
          const isCardHidden = parentOn ? true : Boolean(settings.hiddenSidebarKeys[card.key]);
          const childToggle = createToggle({
            label: card.label,
            checked: isCardHidden,
            disabled: parentOn,
            onChange: (v) => {
              const nextHiddenSidebar = { ...settings.hiddenSidebarKeys, [card.key]: v };
              const allCardsHidden = v && cards.length > 0 && cards.every((c) => Boolean(nextHiddenSidebar[c.key]));
              saveSetting(allCardsHidden
                ? { hiddenSidebarKeys: nextHiddenSidebar, [item.key]: true }
                : { hiddenSidebarKeys: nextHiddenSidebar }
              );
            }
          });
          cRow.append(cLbl, childToggle.element);
          subInner.appendChild(cRow);
          childEntries.push({ key: card.key, row: cRow, ctrl: childToggle });
        }
      }
      frag.appendChild(subWrap);
      activeTabBindings.push({
        type: 'sidebar-group',
        key: item.key,
        parentToggle,
        descEl,
        descText: item.desc,
        children: childEntries
      });
      return frag;
    }

    if (item.type === 'switch-group') {
      const frag = document.createDocumentFragment();
      const row = document.createElement('div');
      row.className = 'row';

      const mainLeft = document.createElement('div');
      mainLeft.className = 'row-main';
      mainLeft.appendChild(makeRowIcon(item.icon));

      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'disclosure-trigger';
      trigger.setAttribute('aria-expanded', String(engagementsOpen));
      trigger.innerHTML = `<span class="row-label">${item.label}</span>${CHEVRON_SVG}`;
      mainLeft.appendChild(trigger);

      const subWrap = document.createElement('div');
      subWrap.className = 'sub-rows' + (engagementsOpen ? ' open' : '');
      subWrap.inert = !engagementsOpen;
      const subInner = document.createElement('div');
      subInner.className = 'sub-rows-inner';
      subWrap.appendChild(subInner);

      trigger.addEventListener('click', () => {
        engagementsOpen = !engagementsOpen;
        subWrap.classList.toggle('open', engagementsOpen);
        subWrap.inert = !engagementsOpen;
        trigger.setAttribute('aria-expanded', String(engagementsOpen));
      });

      const parentOn = Boolean(settings[item.key]);
      const parentToggle = createToggle({
        label: item.label,
        checked: parentOn,
        onChange: (v) => saveSetting({ [item.key]: v })
      });
      row.append(mainLeft, parentToggle.element);
      frag.appendChild(row);

      const childEntries = [];
      for (const child of item.children) {
        const cRow = document.createElement('div');
        cRow.className = 'row' + (parentOn ? ' is-disabled' : '');
        const cLbl = document.createElement('span');
        cLbl.className = 'row-label';
        cLbl.textContent = child.label;
        const childToggle = createToggle({
          label: child.label,
          checked: parentOn ? true : settings[child.key],
          disabled: parentOn,
          onChange: (v) => {
            const nextPatch = { [child.key]: v };
            const allChildrenOn = v && item.children.every((c) => (c.key === child.key ? v : Boolean(settings[c.key])));
            if (allChildrenOn) nextPatch[item.key] = true;
            saveSetting(nextPatch);
          }
        });
        cRow.append(cLbl, childToggle.element);
        subInner.appendChild(cRow);
        childEntries.push({ key: child.key, row: cRow, ctrl: childToggle });
      }
      frag.appendChild(subWrap);
      activeTabBindings.push({
        type: 'switch-group',
        key: item.key,
        parentToggle,
        children: childEntries
      });
      return frag;
    }

    const row = document.createElement('div');
    row.className = 'row' + (item.indent ? ' indented' : '');

    const mainLeft = document.createElement('div');
    mainLeft.className = 'row-main';
    if (!item.indent) {
      mainLeft.appendChild(makeRowIcon(item.icon));
    }

    const copy = document.createElement('div');
    copy.className = 'row-copy';
    const lbl = document.createElement('span');
    lbl.className = 'row-label';
    lbl.textContent = item.label;
    copy.appendChild(lbl);
    if (item.desc) {
      const desc = document.createElement('span');
      desc.className = 'row-desc';
      desc.textContent = item.desc;
      copy.appendChild(desc);
    }
    mainLeft.appendChild(copy);

    const toggleCtrl = createToggle({
      label: item.label,
      checked: settings[item.key],
      onChange: (v) => saveSetting({ [item.key]: v })
    });

    row.append(mainLeft, toggleCtrl.element);
    activeTabBindings.push({ type: 'switch', key: item.key, ctrl: toggleCtrl });
    return item.dependsOn ? wrapCollapsible(row, item.dependsOn) : row;
  }

  /* --------------------------------------------------------------------------
     Navigation Items Drill-Down
     -------------------------------------------------------------------------- */

  function getActiveNavItems() {
    if (!detectedNav?.items?.length) return [];
    const seen = new Set();
    return [...detectedNav.items]
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((i) => (i.key === 'bookmarks' ? { ...i, key: 'history', label: 'History' } : i))
      .filter((i) => !seen.has(i.key) && seen.add(i.key));
  }

  function getHiddenNavCount() {
    const items = getActiveNavItems();
    if (!items.length) return Object.values(settings.hiddenNavKeys || {}).filter(Boolean).length;
    return items.filter((i) => Boolean(settings.hiddenNavKeys[i.key])).length;
  }

  function renderNavItemRow(item, registerIn) {
    const row = document.createElement('div');
    row.className = 'row';
    const mainLeft = document.createElement('div');
    mainLeft.className = 'row-main';
    const iconWrap = document.createElement('span');
    iconWrap.className = 'row-icon';
    iconWrap.appendChild(createSvg(item.icon, item.key));
    const lbl = document.createElement('span');
    lbl.className = 'row-label';
    lbl.textContent = item.label;
    mainLeft.append(iconWrap, lbl);

    const isVisible = !Boolean(settings.hiddenNavKeys[item.key]);
    const sw = createToggle({
      label: item.label,
      checked: isVisible,
      onChange: (checked) => {
        saveSetting({ hiddenNavKeys: { ...settings.hiddenNavKeys, [item.key]: !checked } });
      }
    });
    row.append(mainLeft, sw.element);
    if (Array.isArray(registerIn)) {
      registerIn.push({ type: 'nav-item', key: item.key, ctrl: sw });
    }
    return row;
  }

  function syncNavItemsDrilldown() {
    for (const entry of navItemBindings) {
      entry.ctrl.setChecked(!Boolean(settings.hiddenNavKeys[entry.key]));
    }
  }

  function renderNavItemsDrilldown() {
    const card = document.getElementById('navItemsCard');
    const hint = document.getElementById('navSyncHint');
    if (!card) return;
    card.textContent = '';
    navItemBindings = [];

    const items = getActiveNavItems();
    if (hint) hint.textContent = items.length ? 'Synced · ON = visible' : 'Open x.com to sync';
    if (!items.length) {
      const note = document.createElement('div');
      note.className = 'empty-note';
      note.textContent = 'Open x.com to automatically sync your sidebar items.';
      card.appendChild(note);
      return;
    }
    for (const item of items) card.appendChild(renderNavItemRow(item, navItemBindings));
  }

  /* --------------------------------------------------------------------------
     Tab Rendering & Global Search
     -------------------------------------------------------------------------- */

  function renderActiveTab(animateDirection = 0) {
    const container = document.getElementById('tabContent');
    if (!container) return;
    pillGroupApis.length = 0;
    activeTabBindings = [];
    container.textContent = '';

    for (const group of S.SETTINGS_META) {
      if (group.tab !== activeTab) continue;
      const sec = document.createElement('section');
      sec.className = 'section-group';
      const title = document.createElement('div');
      title.className = 'section-title';
      title.innerHTML = `<span>${group.group}</span>`;
      const card = document.createElement('div');
      card.className = 'card';

      for (const item of group.items) {
        const node = renderItemRow(item);
        if (node) card.appendChild(node);
      }
      sec.append(title, card);
      container.appendChild(sec);
    }

    container.classList.remove('is-entering-right', 'is-entering-left');
    if (animateDirection !== 0 && !prefersReducedMotion()) {
      void container.offsetWidth;
      container.classList.add(animateDirection > 0 ? 'is-entering-right' : 'is-entering-left');
    }

    requestAnimationFrame(snapAllPills);
  }

  function renderGlobalSearch(query) {
    const quickSec = document.getElementById('quickTogglesSection');
    const tabWrap = document.getElementById('tabBarWrap');
    const tabContent = document.getElementById('tabContent');
    const resultsEl = document.getElementById('searchResults');
    const q = query.trim().toLowerCase();

    if (!q) {
      const wasSearchActive = prevSearchActive;
      prevSearchActive = false;
      resultsEl.style.display = 'none';
      resultsEl.classList.remove('is-entering');
      quickSec.style.display = 'block';
      tabWrap.style.display = 'block';
      tabContent.style.display = 'block';
      if (wasSearchActive) renderActiveTab();
      else requestAnimationFrame(snapAllPills);
      return;
    }

    const enteringSearch = !prevSearchActive;
    prevSearchActive = true;

    quickSec.style.display = 'none';
    tabWrap.style.display = 'none';
    tabContent.style.display = 'none';
    resultsEl.style.display = 'block';
    pillGroupApis.length = 0;
    activeTabBindings = [];
    resultsEl.textContent = '';

    let totalMatches = 0;

    for (const group of S.SETTINGS_META) {
      const matched = [];
      for (const item of group.items) {
        if (item.type === 'drilldown') continue;
        if (item.dependsOn && !settings[item.dependsOn]) continue;
        const hay = `${item.label} ${item.desc || ''} ${item.keywords || ''}`.toLowerCase();
        if (hay.includes(q)) {
          matched.push(item);
        } else if (item.type === 'switch-group') {
          for (const c of item.children) {
            if (`${c.label} ${c.keywords || ''}`.toLowerCase().includes(q)) {
              matched.push({ type: 'switch', key: c.key, label: c.label, icon: item.icon });
            }
          }
        }
      }
      if (!matched.length) continue;
      totalMatches += matched.length;
      const sec = document.createElement('section');
      sec.className = 'section-group';
      sec.innerHTML = `<div class="section-title"><span>${group.tab} · ${group.group}</span></div>`;
      const card = document.createElement('div');
      card.className = 'card';
      for (const item of matched) {
        const node = renderItemRow(item, { skipHiddenDependency: true });
        if (node) card.appendChild(node);
      }
      sec.appendChild(card);
      resultsEl.appendChild(sec);
    }

    const matchedNav = getActiveNavItems().filter((i) =>
      `${i.label} ${i.key} ${i.key === 'history' ? 'bookmarks' : ''} sidebar nav`.toLowerCase().includes(q)
    );
    if (matchedNav.length) {
      totalMatches += matchedNav.length;
      const sec = document.createElement('section');
      sec.className = 'section-group';
      sec.innerHTML = `<div class="section-title"><span>Navigation · Sidebar Items</span><span class="tweak-badge">ON = visible</span></div>`;
      const card = document.createElement('div');
      card.className = 'card';
      for (const item of matchedNav) card.appendChild(renderNavItemRow(item, activeTabBindings));
      sec.appendChild(card);
      resultsEl.appendChild(sec);
    }

    if (!totalMatches) {
      const note = document.createElement('div');
      note.className = 'empty-note';
      note.textContent = `No settings matching "${query.trim()}".`;
      resultsEl.appendChild(note);
    }

    if (enteringSearch && !prefersReducedMotion()) {
      resultsEl.classList.remove('is-entering');
      void resultsEl.offsetWidth;
      resultsEl.classList.add('is-entering');
    }

    requestAnimationFrame(snapAllPills);
  }

  function syncActiveTabControls() {
    for (const b of activeTabBindings) {
      if (b.type === 'switch') {
        b.ctrl.setChecked(Boolean(settings[b.key]));
      } else if (b.type === 'slider' || b.type === 'segmented') {
        b.ctrl.setValue(settings[b.key]);
      } else if (b.type === 'collapsible') {
        const isOpen = Boolean(settings[b.dependsOn]);
        b.wrapper.classList.toggle('open', isOpen);
        b.wrapper.inert = !isOpen;
      } else if (b.type === 'drilldown') {
        const hiddenCount = getHiddenNavCount();
        b.metaLabel.textContent = hiddenCount === 0 ? 'All shown' : `${hiddenCount} hidden`;
      } else if (b.type === 'sidebar-group') {
        const parentOn = Boolean(settings[b.key]);
        b.parentToggle.setChecked(parentOn);
        if (b.descEl) {
          b.descEl.textContent = parentOn ? 'All sidebar boxes hidden' : b.descText;
        }
        for (const c of b.children) {
          c.row.classList.toggle('is-disabled', parentOn);
          c.ctrl.setDisabled(parentOn);
          c.ctrl.setChecked(parentOn ? true : Boolean(settings.hiddenSidebarKeys[c.key]));
        }
      } else if (b.type === 'switch-group') {
        const parentOn = Boolean(settings[b.key]);
        b.parentToggle.setChecked(parentOn);
        for (const c of b.children) {
          c.row.classList.toggle('is-disabled', parentOn);
          c.ctrl.setDisabled(parentOn);
          c.ctrl.setChecked(parentOn ? true : Boolean(settings[c.key]));
        }
      } else if (b.type === 'nav-item') {
        b.ctrl.setChecked(!Boolean(settings.hiddenNavKeys[b.key]));
      }
    }
  }

  function syncHeaderAndChrome() {
    document.body.setAttribute('data-paused', String(!settings.enabled));
    const pausedBanner = document.getElementById('pausedBanner');
    if (pausedBanner) pausedBanner.inert = Boolean(settings.enabled);
    if (masterToggleApi) masterToggleApi.setChecked(Boolean(settings.enabled));
    if (mainTabPillApi) mainTabPillApi.setValue(activeTab);
    applyTheme(settings.theme);

    const shortcutBtn = document.getElementById('shortcutRecorder');
    if (shortcutBtn && !recordingShortcut) {
      shortcutBtn.textContent = S.formatShortcut(settings.shortcut);
    }

    updateTweakBadge();
  }

  function syncUI() {
    syncHeaderAndChrome();
    renderQuickToggles();
    syncQuickEditView();
    syncActiveTabControls();
    syncNavItemsDrilldown();
  }

  function renderUI() {
    syncHeaderAndChrome();
    renderQuickToggles();
    renderQuickEditView();
    renderActiveTab();
    renderNavItemsDrilldown();

    const searchInput = document.getElementById('searchInput');
    if (searchInput && searchInput.value.trim()) {
      renderGlobalSearch(searchInput.value);
    }
  }

  function updateTweakBadge() {
    const tweakBadge = document.getElementById('tweakCountBadge');
    if (tweakBadge) {
      const n = S.countCustomized(settings);
      tweakBadge.textContent = n === 0 ? 'Default' : `${n} customized`;
    }
  }

  function saveSetting(partial, rerender = true) {
    settings = S.sanitizeSettings({ ...settings, ...partial });
    updateTweakBadge();
    if (rerender) syncUI();
    S.setSettings(settings);
  }

  function openSubview(name) {
    const vp = document.getElementById('viewport');
    const backupBtn = document.getElementById('openBackupBtn');
    if (name) {
      vp.setAttribute('data-subview', name);
      if (backupBtn) backupBtn.setAttribute('data-active', String(name === 'backup'));
      requestAnimationFrame(snapAllPills);
    } else {
      vp.removeAttribute('data-subview');
      if (backupBtn) backupBtn.removeAttribute('data-active');
      requestAnimationFrame(snapAllPills);
    }
  }

  function initStaticControls() {
    const masterMount = document.getElementById('masterToggleMount');
    if (masterMount) {
      masterToggleApi = createToggle({
        label: 'Enable Barefeed',
        checked: settings.enabled,
        compact: true,
        onChange: (checked) => saveSetting({ enabled: checked })
      });
      masterMount.appendChild(masterToggleApi.element);
    }

    const tabMount = document.getElementById('tabBarWrap');
    if (tabMount) {
      mainTabPillApi = createPillGroup({
        label: 'Settings sections',
        options: [
          { value: 'timeline', label: 'Timeline', icon: 'timeline' },
          { value: 'focus', label: 'Focus', icon: 'hoverActions' },
          { value: 'navigation', label: 'Navigation', icon: 'navigation' }
        ],
        value: activeTab,
        fullWidth: true,
        registerDynamic: false,
        onChange: (nextTab) => {
          const prevIdx = TAB_ORDER.indexOf(activeTab);
          const nextIdx = TAB_ORDER.indexOf(nextTab);
          const dir = nextIdx === prevIdx ? 0 : (nextIdx > prevIdx ? 1 : -1);
          activeTab = nextTab;
          try { localStorage.setItem(S.ACTIVE_TAB_KEY, activeTab); } catch {}
          renderActiveTab(dir);
        }
      });
      tabMount.appendChild(mainTabPillApi.element);
    }

    const themeMount = document.getElementById('themePillMount');
    if (themeMount) {
      themePillApi = createPillGroup({
        label: 'Popup Theme',
        options: [
          { value: 'auto', label: 'Auto' },
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' }
        ],
        value: settings.theme,
        registerDynamic: false,
        onChange: (nextTheme) => saveSetting({ theme: nextTheme })
      });
      themeMount.appendChild(themePillApi.element);
    }
  }

  function setupListeners() {
    document.getElementById('resumeBtn').addEventListener('click', () => {
      saveSetting({ enabled: true });
    });

    document.getElementById('openXLink').addEventListener('click', () => {
      if (api?.tabs?.create) api.tabs.create({ url: 'https://x.com/home' });
      else window.open('https://x.com/home', '_blank');
    });

    document.getElementById('editQuickBtn').addEventListener('click', () => {
      openSubview('quickEdit');
    });

    document.getElementById('resetQuickBtn').addEventListener('click', () => {
      saveSetting({ quickToggles: [...S.DEFAULT_QUICK_TOGGLES] });
      showFeedback('Quick toggles restored');
    });

    document.getElementById('openBackupBtn').addEventListener('click', () => {
      const vp = document.getElementById('viewport');
      openSubview(vp.getAttribute('data-subview') === 'backup' ? null : 'backup');
    });

    document.querySelectorAll('[data-back]').forEach((btn) => {
      btn.addEventListener('click', () => openSubview(null));
    });

    const searchToggle = document.getElementById('searchToggleBtn');
    const searchDrawer = document.getElementById('searchDrawer');
    const searchInput = document.getElementById('searchInput');
    const searchClear = document.getElementById('searchClear');

    function openSearch() {
      openSubview(null);
      searchDrawer.inert = false;
      searchDrawer.classList.add('open');
      searchToggle.setAttribute('aria-expanded', 'true');
      void searchDrawer.offsetHeight;
      searchInput.focus();
    }

    function closeSearch() {
      searchDrawer.classList.remove('open');
      searchDrawer.inert = true;
      searchToggle.setAttribute('aria-expanded', 'false');
      searchInput.value = '';
      searchClear.classList.remove('visible');
      renderGlobalSearch('');
    }

    searchToggle.addEventListener('click', () => {
      if (searchDrawer.classList.contains('open')) closeSearch();
      else openSearch();
    });

    searchInput.addEventListener('input', () => {
      searchClear.classList.toggle('visible', searchInput.value.length > 0);
      renderGlobalSearch(searchInput.value);
    });

    searchClear.addEventListener('click', () => {
      searchInput.value = '';
      searchClear.classList.remove('visible');
      renderGlobalSearch('');
      searchInput.focus();
    });

    document.addEventListener('keydown', (e) => {
      if (recordingShortcut) {
        if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
        e.preventDefault();
        if (e.key === 'Escape') {
          recordingShortcut = false;
          const btn = document.getElementById('shortcutRecorder');
          btn.classList.remove('recording');
          btn.textContent = S.formatShortcut(settings.shortcut);
          return;
        }
        if (!e.altKey && !e.metaKey && !e.ctrlKey) {
          showFeedback('Include ⌥, ⌘, or ⌃ in shortcut');
          return;
        }
        recordingShortcut = false;
        const btn = document.getElementById('shortcutRecorder');
        btn.classList.remove('recording');
        saveSetting({
          shortcut: {
            enabled: true,
            key: e.key,
            code: e.code,
            alt: e.altKey,
            meta: e.metaKey,
            ctrl: e.ctrlKey,
            shift: e.shiftKey
          }
        });
        showFeedback(`Shortcut set to ${S.formatShortcut(settings.shortcut)}`);
        return;
      }

      const active = document.activeElement;
      const inInput = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA');

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        openSearch();
        return;
      }
      if (e.key === '/' && !inInput) {
        e.preventDefault();
        openSearch();
        return;
      }
      if (e.key === 'Escape') {
        const vp = document.getElementById('viewport');
        if (vp.hasAttribute('data-subview')) {
          e.preventDefault();
          openSubview(null);
        } else if (searchDrawer.classList.contains('open')) {
          e.preventDefault();
          closeSearch();
        }
      }
    });

    const recorderBtn = document.getElementById('shortcutRecorder');
    recorderBtn.addEventListener('click', () => {
      recordingShortcut = !recordingShortcut;
      recorderBtn.classList.toggle('recording', recordingShortcut);
      recorderBtn.textContent = recordingShortcut ? 'Press keys…' : S.formatShortcut(settings.shortcut);
    });

    document.getElementById('disableShortcutBtn').addEventListener('click', () => {
      recordingShortcut = false;
      recorderBtn.classList.remove('recording');
      saveSetting({ shortcut: { ...settings.shortcut, enabled: false } });
      showFeedback('Shortcut disabled');
    });

    document.getElementById('resetShortcutBtn').addEventListener('click', () => {
      recordingShortcut = false;
      recorderBtn.classList.remove('recording');
      saveSetting({ shortcut: { ...S.DEFAULT_SHORTCUT } });
      showFeedback('Shortcut restored');
    });

    document.getElementById('showAllNavBtn').addEventListener('click', () => {
      const nextMap = { ...settings.hiddenNavKeys };
      for (const k of Object.keys(nextMap)) nextMap[k] = false;
      for (const item of getActiveNavItems()) nextMap[item.key] = false;
      saveSetting({ hiddenNavKeys: nextMap });
      showFeedback('All sidebar items visible');
    });

    document.getElementById('resetNavBtn').addEventListener('click', () => {
      saveSetting({ hiddenNavKeys: { ...S.DEFAULT_HIDDEN_NAV } });
      showFeedback('Sidebar defaults restored');
    });

    document.getElementById('exportJsonBtn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'barefeed-settings.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showFeedback('Exported barefeed-settings.json');
    });

    document.getElementById('copyJsonBtn').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(JSON.stringify(settings, null, 2));
        showFeedback('Settings JSON copied');
      } catch {
        showFeedback('Clipboard unavailable — use Export');
      }
    });

    const jsonDrawer = document.getElementById('jsonDrawer');
    const jsonInput = document.getElementById('jsonInput');
    const importStatus = document.getElementById('importStatus');

    document.getElementById('toggleImportBtn').addEventListener('click', () => {
      const nextOpen = !jsonDrawer.classList.contains('open');
      jsonDrawer.classList.toggle('open', nextOpen);
      jsonDrawer.inert = !nextOpen;
      importStatus.classList.remove('visible');
      if (nextOpen) {
        void jsonDrawer.offsetHeight;
        jsonInput.focus();
      }
    });

    function importJsonString(text) {
      try {
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('JSON must be an object');
        }
        const keyCount = Object.keys(parsed).length;
        settings = S.sanitizeSettings(parsed);
        S.setSettings(settings);
        syncUI();
        jsonInput.value = '';
        importStatus.textContent = `Applied ${keyCount} settings successfully.`;
        importStatus.classList.add('visible');
        showFeedback('Settings imported');
      } catch (err) {
        importStatus.textContent = `Invalid JSON: ${err.message || 'Could not parse file'}`;
        importStatus.classList.add('visible');
      }
    }

    document.getElementById('applyJsonBtn').addEventListener('click', () => {
      importJsonString(jsonInput.value.trim());
    });

    const fileInput = document.getElementById('fileInput');
    document.getElementById('pickFileBtn').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => importJsonString(String(reader.result || ''));
      reader.readAsText(file);
      fileInput.value = '';
    });

    const resetBtn = document.getElementById('resetBtn');
    resetBtn.addEventListener('click', () => {
      if (!resetBtn.classList.contains('confirming')) {
        resetBtn.classList.add('confirming');
        resetBtn.textContent = 'Confirm Reset?';
        clearTimeout(resetConfirmTimer);
        resetConfirmTimer = setTimeout(() => {
          resetBtn.classList.remove('confirming');
          resetBtn.textContent = 'Reset Defaults';
        }, 3000);
        return;
      }
      clearTimeout(resetConfirmTimer);
      resetBtn.classList.remove('confirming');
      resetBtn.textContent = 'Reset Defaults';
      settings = S.sanitizeSettings(null);
      S.setSettings(settings);
      syncUI();
      showFeedback('Restored defaults');
    });

    document.getElementById('copyDiagBtn').addEventListener('click', async () => {
      try {
        const tabs = await api.tabs.query({ active: true, currentWindow: true });
        const tabId = tabs?.[0]?.id;
        if (!tabId) throw new Error('No active tab');
        const res = await api.tabs.sendMessage(tabId, { type: 'BF_GET_DIAGNOSTICS' });
        if (!res?.ok || !res.diagnostics) throw new Error('Open x.com first');
        await navigator.clipboard.writeText(res.diagnostics);
        showFeedback('Diagnostics copied');
      } catch {
        showFeedback('Open an x.com tab to copy diagnostics');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    try {
      const savedTab = localStorage.getItem(S.ACTIVE_TAB_KEY);
      if (['timeline', 'focus', 'navigation'].includes(savedTab)) activeTab = savedTab;
    } catch {}

    initStaticControls();
    setupListeners();
    detectCurrentTab();

    const [loadedSettings, loadedNav, loadedSidebar] = await Promise.all([
      S.getSettings(),
      S.getDetectedNav(),
      S.getDetectedSidebar()
    ]);
    settings = loadedSettings;
    detectedNav = loadedNav;
    detectedSidebar = loadedSidebar;
    renderUI();

    S.onSettingsChanged((next) => {
      if (JSON.stringify(next) === JSON.stringify(settings)) return;
      settings = next;
      if (!isSweepingSlider) syncUI();
    });

    if (api?.storage?.onChanged) {
      api.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== 'local') return;
        if (changes[S.DETECTED_NAV_KEY]) {
          detectedNav = changes[S.DETECTED_NAV_KEY].newValue || null;
          renderNavItemsDrilldown();
          syncActiveTabControls();
          const searchInput = document.getElementById('searchInput');
          if (searchInput && searchInput.value.trim()) renderGlobalSearch(searchInput.value);
        }
        if (changes[S.DETECTED_SIDEBAR_KEY]) {
          detectedSidebar = changes[S.DETECTED_SIDEBAR_KEY].newValue || null;
          renderActiveTab();
          const searchInput = document.getElementById('searchInput');
          if (searchInput && searchInput.value.trim()) renderGlobalSearch(searchInput.value);
        }
      });
    }
  });
})();
