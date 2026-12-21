/* Popup settings controller wired through schema.js and popup helper modules. */
(() => {
  'use strict';

  // === SECTION: Constants, Links & Tip Dismissals ===

  const S = globalThis.BarefeedSchema;
  if (!S) return;
  const api = S.extApi;

  const LINKS = Object.freeze({
    xProfile: 'https://x.com/pranavlalpuria',
    github: '',          // Add once repo is public
    chromeWebStore: '',  // Add once CWS listing is live
    appStore: '',        // Add if/when Safari App Store listing is live
    buyMeACoffee: '',    // Add once Buy Me a Coffee page is live
    changelog: '',       // e.g. https://github.com/pranavlalpuria/barefeed/blob/main/CHANGELOG.md
    privacy: ''          // e.g. https://github.com/pranavlalpuria/barefeed/blob/main/PRIVACY.md
  });

  const SHARE_X_INDEX_KEY = 'bf_share_x_idx_v1';

  const SHARE_X_TEMPLATES = Object.freeze([
    'Switched to Barefeed to strip the noise out of X. Feels like a completely different app.',
    'Been using Barefeed to keep X clean and readable without the algorithmic clutter.',
    'Barefeed turns X into a calm reading feed. Highly recommend if your timeline feels too loud.',
    'Quietly made X usable again with Barefeed — clean layout, zero distraction.'
  ]);

  function openExternalLink(url, label = '') {
    if (!url) {
      showFeedback(label ? `${label} link coming soon` : 'Link coming soon');
      return;
    }
    if (api?.tabs?.create) api.tabs.create({ url });
    else window.open(url, '_blank', 'noopener');
  }

  function openShareOnX() {
    let idx = 0;
    try {
      const raw = Number(localStorage.getItem(SHARE_X_INDEX_KEY));
      if (Number.isInteger(raw) && raw >= 0) idx = raw % SHARE_X_TEMPLATES.length;
      localStorage.setItem(SHARE_X_INDEX_KEY, String((idx + 1) % SHARE_X_TEMPLATES.length));
    } catch {}
    const shareUrl = LINKS.chromeWebStore || LINKS.github || '';
    const text = shareUrl
      ? `${SHARE_X_TEMPLATES[idx]}\n\n${shareUrl}`
      : `${SHARE_X_TEMPLATES[idx]} (@pranavlalpuria)`;
    openExternalLink(`https://x.com/intent/tweet?text=${encodeURIComponent(text)}`, 'Share on X');
  }

  const TIP_DISMISS_KEYS = [
    'bf_dismiss_profile_tip_v1',
    'bf_dismiss_header_tabs_tip_v1',
    'bf_dismiss_grok_panel_tip_v1',
    'bf_dismiss_compose_tip_v1'
  ];

  function isTipDismissed(key) {
    try { return window.localStorage.getItem(key) === '1'; } catch { return false; }
  }

  function dismissTip(key) {
    try { window.localStorage.setItem(key, '1'); } catch {}
  }

  function clearAllTipDismissals() {
    for (const key of TIP_DISMISS_KEYS) {
      try { window.localStorage.removeItem(key); } catch {}
    }
  }

  function createChevronSvg() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'disclosure-chevron');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    const poly = document.createElementNS(ns, 'polyline');
    poly.setAttribute('points', '6 9 12 15 18 9');
    svg.appendChild(poly);
    return svg;
  }

  function createSectionTitle(text, badgeText = '') {
    const title = document.createElement('div');
    title.className = 'section-title';
    const span = document.createElement('span');
    span.textContent = text;
    title.appendChild(span);
    if (badgeText) {
      const badge = document.createElement('span');
      badge.className = 'tweak-badge';
      badge.textContent = badgeText;
      title.appendChild(badge);
    }
    return title;
  }

  const {
    FEATURE_ICONS,
    stepSpring,
    replaceSvgContent,
    createSvg,
    createEyeWatcher,
    initAboutFooter
  } = globalThis.BarefeedPopupEffects;

  const QUICK_OPTION_MAP = new Map(S.QUICK_TOGGLE_OPTIONS.map((o) => [o.key, o]));

  const TAB_ORDER = ['cockpit', 'feed', 'clutter', 'sidebar'];
  const TAB_LABELS = Object.freeze({
    cockpit: 'Dashboard',
    feed: 'Feed',
    clutter: 'Clutter',
    sidebar: 'Sidebar'
  });

  let settings = S.sanitizeSettings(null);
  let detectedNav = null;
  let detectedSidebar = null;
  let activeTab = 'cockpit';
  const switchGroupOpen = Object.create(null);
  let sidebarOpen = false;
  let redrawAboutAscii = null;
  let recordingShortcut = false;
  let isSweepingSlider = false;
  let resetConfirmTimer = null;
  let feedbackTimer = null;
  /**
   * @typedef {{ kind: 'tabs' }} TabsMainMode
   * @typedef {{ kind: 'search', query: string }} SearchMainMode
   * @typedef {TabsMainMode | SearchMainMode} PopupMainMode
   */
  /** @type {PopupMainMode} */
  let mainViewMode = { kind: 'tabs' };

  let masterToggleApi = null;
  let brandWatcher = null;
  let mainTabPillApi = null;
  let themePillApi = null;
  let presetPillApi = null;
  let activeTabBindings = [];
  let customizedBindings = [];
  let quickEditRendered = false;
  let aboutFooterInitialized = false;
  let resetAboutFooterRects = null;
  let aboutRectResetTimer = 0;

  function clearBindingList(list) {
    for (const b of list) {
      b.ctrl?.destroy?.();
      b.parentToggle?.destroy?.();
      if (Array.isArray(b.children)) {
        for (const c of b.children) {
          c.ctrl?.destroy?.();
        }
      }
    }
    list.length = 0;
  }

  function clearActiveTabBindings() {
    clearBindingList(activeTabBindings);
  }

  function clearCustomizedBindings() {
    clearBindingList(customizedBindings);
  }
  let navItemBindings = [];

  const mediaDark = window.matchMedia('(prefers-color-scheme: dark)');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReducedMotion = () => Boolean(reducedMotionQuery?.matches);

  function snapAllPills() {
    if (mainTabPillApi) mainTabPillApi.snap();
    if (themePillApi) themePillApi.snap();
    if (presetPillApi) presetPillApi.snap();
    for (const list of [activeTabBindings, customizedBindings]) {
      for (const b of list) {
        if (typeof b.ctrl?.snap === 'function' && b.ctrl.element?.isConnected) {
          b.ctrl.snap();
        }
      }
    }
  }

  function notifyToolbarOsDark(isDark) {
    try {
      if (api?.runtime?.sendMessage) {
        api.runtime.sendMessage({ type: 'BF_THEME_HINT', isDark }).catch(() => {});
      }
    } catch {}
  }

  let lastAppliedTheme = null;
  let lastAppliedMediaDark = null;

  function applyTheme(mode) {
    if (mode === lastAppliedTheme && mediaDark.matches === lastAppliedMediaDark) return;
    const isInitialPaint = lastAppliedTheme === null;
    lastAppliedTheme = mode;
    lastAppliedMediaDark = mediaDark.matches;
    const isDark = mode === 'dark' || (mode === 'auto' && mediaDark.matches);

    const commitTheme = () => {
      document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
      const metaColorScheme = document.querySelector('meta[name="color-scheme"]');
      if (metaColorScheme) {
        metaColorScheme.content = mode === 'dark' ? 'dark' : (mode === 'light' ? 'light' : 'light dark');
      }
      if (typeof redrawAboutAscii === 'function') redrawAboutAscii();
    };

    if (!isInitialPaint && !prefersReducedMotion() && typeof document.startViewTransition === 'function') {
      document.startViewTransition(commitTheme);
    } else {
      commitTheme();
    }

    try { localStorage.setItem(S.THEME_CACHE_KEY, mode); } catch {}
    notifyToolbarOsDark(mediaDark.matches);
    if (themePillApi) themePillApi.setValue(mode);
    requestAnimationFrame(snapAllPills);
  }

  mediaDark.addEventListener('change', () => {
    notifyToolbarOsDark(mediaDark.matches);
    if (settings.theme === 'auto') applyTheme('auto');
  });

  window.addEventListener('resize', snapAllPills, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(snapAllPills).catch(() => {});
  }

  function showFeedback(message, options = null) {
    const toast = document.getElementById('feedbackToast');
    if (!toast) return;
    toast.textContent = '';
    const msgSpan = document.createElement('span');
    msgSpan.textContent = message;
    toast.appendChild(msgSpan);

    if (options && typeof options.onAction === 'function') {
      toast.classList.add('has-action');
      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = 'feedback-toast-action';
      actionBtn.textContent = options.actionLabel || 'Undo';
      actionBtn.addEventListener('click', () => {
        clearTimeout(feedbackTimer);
        toast.classList.remove('visible', 'has-action');
        options.onAction();
      });
      toast.appendChild(actionBtn);
    } else {
      toast.classList.remove('has-action');
    }

    toast.classList.add('visible');
    clearTimeout(feedbackTimer);
    const duration = options?.onAction ? (options.duration || 4500) : 1800;
    feedbackTimer = setTimeout(() => {
      toast.classList.remove('visible', 'has-action');
    }, duration);
  }

  const isMac = /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent || '');
  let closeSearchDrawer = () => {};

  let previewPort = null;
  let previewHoverTimer = 0;

  function sendPreviewMessage(payload) {
    try {
      previewPort?.postMessage?.(payload);
    } catch {
      previewPort = null;
    }
  }

  // Preset (Modes) subtitle preview: while hovering or focusing a preset
  // pill, #presetDesc temporarily shows that preset's summary. Restored to
  // the active preset on mouseleave, blur-out, or click (clearModePreview).
  let presetPreviewKey = null;

  function setPresetDesc(key) {
    const descEl = document.getElementById('presetDesc');
    if (descEl) descEl.textContent = buildPresetSummary(key);
  }

  function showPresetPreviewDesc(key) {
    if (!key) return;
    presetPreviewKey = key;
    setPresetDesc(key);
  }

  function restorePresetDesc() {
    presetPreviewKey = null;
    setPresetDesc(detectActivePreset());
  }

  function clearModePreview() {
    clearTimeout(previewHoverTimer);
    previewHoverTimer = 0;
    restorePresetDesc();
    sendPreviewMessage({ type: 'BF_CLEAR_PREVIEW' });
  }

  async function detectCurrentTab() {
    const openLink = document.getElementById('openXLink');
    if (!openLink || !api?.tabs?.query) return;
    try {
      const tabs = await api.tabs.query({ active: true, currentWindow: true });
      const tab = tabs?.[0];
      const url = tab?.url || '';
      const isXTab = /^https?:\/\/((www|mobile)\.)?(x|twitter)\.com\//i.test(url);
      const showOpenX = !isXTab;
      openLink.classList.toggle('visible', showOpenX);
      document.body.toggleAttribute('data-has-open-x', showOpenX);
      if (isXTab && tab?.id != null && !previewPort && api?.tabs?.connect) {
        try {
          previewPort = api.tabs.connect(tab.id, { name: 'bf-mode-preview' });
          previewPort.onDisconnect?.addListener?.(() => {
            void api?.runtime?.lastError;
            previewPort = null;
          });
        } catch {
          previewPort = null;
        }
      }
    } catch {
      openLink.classList.add('visible');
      document.body.setAttribute('data-has-open-x', 'true');
    }
  }

  // === SECTION: UI Controls Bridge (popup-ui.js) ===

  globalThis.BarefeedPopupUI.init({
    prefersReducedMotion: () => prefersReducedMotion(),
    stepSpring: (...args) => stepSpring(...args),
    getFeatureIcon: (key) => FEATURE_ICONS[key] || '',
    replaceSvgContent: (...args) => replaceSvgContent(...args),
    onRegisterTabApi: () => {},
    onSliderSweepChange: (sweeping) => { isSweepingSlider = sweeping; },
    showFeedback: (...args) => showFeedback(...args)
  });

  const {
    createToggle,
    createBeuiTabs,
    createWakeSlider,
    createRollingCounter
  } = globalThis.BarefeedPopupUI;

  // === SECTION: Icon & Row Helpers ===

  function appendGroupChildToggle(subInner, { key, label, desc, checked, disabled, onChange }, childEntries) {
    const cRow = document.createElement('div');
    cRow.className = 'row' + (disabled ? ' is-disabled' : '');
    const cLbl = document.createElement('span');
    cLbl.className = 'row-label';
    cLbl.textContent = label;
    const childToggle = createToggle({ label, checked, compact: true, disabled, onChange });
    if (desc) {
      const copy = document.createElement('div');
      copy.className = 'row-copy';
      const descEl = document.createElement('span');
      descEl.className = 'row-desc';
      descEl.textContent = desc;
      copy.append(cLbl, descEl);
      cRow.append(copy, childToggle.element);
    } else {
      cRow.append(cLbl, childToggle.element);
    }
    subInner.appendChild(cRow);
    childEntries.push({ key, row: cRow, ctrl: childToggle });
  }

  function syncGroupChildren(children, disabled, getChecked) {
    let activeCount = 0;
    for (const c of children) {
      const isChecked = getChecked(c);
      if (!disabled && isChecked) activeCount += 1;
      c.row.classList.toggle('is-disabled', disabled);
      c.ctrl.setDisabled(disabled);
      c.ctrl.setChecked(isChecked);
    }
    return activeCount;
  }

  const NATIVE_NAV_ICON_MAP = {
    grokSpark: 'grok',
    grokDrawer: 'grok'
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
      replaceSvgContent(span, FEATURE_ICONS[iconKey] || FEATURE_ICONS.toggle);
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

  // === SECTION: Quick Toggles & Edit View ===

  function getQuickStateLabel(meta, isOn) {
    const labels = meta?.stateLabels;
    return (Array.isArray(labels) && labels.length === 2) ? labels[isOn ? 1 : 0] : (isOn ? 'On' : 'Off');
  }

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
        const meta = QUICK_OPTION_MAP.get(key);
        const isOn = Boolean(settings[key]);
        const nextPressed = String(isOn);
        const prevPressed = btn.getAttribute('aria-pressed');
        const stateText = getQuickStateLabel(meta, isOn);
        const stateEl = btn.querySelector('.quick-state');
        if (stateEl && stateEl.textContent !== stateText) {
          stateEl.textContent = stateText;
        }
        if (meta) {
          const fullLabel = `${meta.quickLabel}: ${stateText}`;
          btn.title = fullLabel;
          btn.setAttribute('aria-label', fullLabel);
        }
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
      const stateText = getQuickStateLabel(meta, isOn);
      const fullLabel = `${meta.quickLabel}: ${stateText}`;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quick-tile';
      btn.dataset.key = key;
      btn.setAttribute('aria-pressed', String(isOn));
      btn.setAttribute('aria-label', fullLabel);
      btn.title = fullLabel;

      const iconWrap = document.createElement('span');
      iconWrap.className = 'quick-icon';
      iconWrap.setAttribute('aria-hidden', 'true');
      replaceSvgContent(iconWrap, FEATURE_ICONS[meta.icon] || FEATURE_ICONS.toggle);

      const textWrap = document.createElement('span');
      textWrap.className = 'quick-text';

      const lbl = document.createElement('span');
      lbl.className = 'quick-label';
      lbl.textContent = meta.quickLabel;
      lbl.title = meta.quickLabel;

      const stateEl = document.createElement('span');
      stateEl.className = 'quick-state';
      stateEl.textContent = stateText;

      textWrap.append(lbl, stateEl);
      btn.append(iconWrap, textWrap);
      btn.addEventListener('click', () => {
        saveSetting({ [key]: !Boolean(settings[key]) });
      });
      grid.appendChild(btn);
    }
  }

  const QUICK_TOGGLES_MIN = 1;
  const QUICK_TOGGLES_MAX = 6;
  const GRIP_ICON_SVG = '<svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor" aria-hidden="true"><circle cx="3.5" cy="2.5" r="1.15"/><circle cx="8.5" cy="2.5" r="1.15"/><circle cx="3.5" cy="7" r="1.15"/><circle cx="8.5" cy="7" r="1.15"/><circle cx="3.5" cy="11.5" r="1.15"/><circle cx="8.5" cy="11.5" r="1.15"/></svg>';

  function syncQuickEditView() {
    renderQuickEditView();
  }

  function renderQuickEditView() {
    const container = document.getElementById('quickEditList');
    if (!container) return;
    container.textContent = '';

    const selected = (settings.quickToggles && settings.quickToggles.length)
      ? settings.quickToggles
      : [...S.DEFAULT_QUICK_TOGGLES];

    const selectedSet = new Set(selected);
    const atMax = selected.length >= QUICK_TOGGLES_MAX;
    const atMin = selected.length <= QUICK_TOGGLES_MIN;

    const pinnedSec = document.createElement('section');
    pinnedSec.className = 'section-group';
    const pinnedTitle = createSectionTitle('Pinned', `${selected.length} / ${QUICK_TOGGLES_MAX} selected`);
    const countBadge = pinnedTitle.querySelector('.tweak-badge');
    if (countBadge) countBadge.id = 'quickCountBadge';
    pinnedSec.appendChild(pinnedTitle);
    const pinnedCard = document.createElement('div');
    pinnedCard.className = 'card quick-pinned-list';

    const pinnedRows = [];

    selected.forEach((key, idx) => {
      const opt = QUICK_OPTION_MAP.get(key);
      if (!opt) return;

      const row = document.createElement('div');
      row.className = 'row quick-pinned-row';
      row.dataset.key = key;

      const dragHandle = document.createElement('button');
      dragHandle.type = 'button';
      dragHandle.className = 'quick-drag-handle' + (atMin ? ' is-disabled' : '');
      replaceSvgContent(dragHandle, GRIP_ICON_SVG);
      dragHandle.setAttribute('aria-label', `Reorder ${opt.label}`);
      attachDragReorder({
        handle: dragHandle,
        row,
        card: pinnedCard,
        rows: pinnedRows,
        idx,
        key,
        keys: selected,
        label: opt.label,
        rowSelector: '.quick-pinned-row',
        onReorder: (next) => saveSetting({ quickToggles: next })
      });

      const mainLeft = document.createElement('div');
      mainLeft.className = 'row-main';
      mainLeft.appendChild(makeRowIcon(opt.icon));

      const optionTitle = opt.standaloneLabel || opt.label;
      const lbl = document.createElement('span');
      lbl.className = 'row-label';
      lbl.textContent = optionTitle;
      mainLeft.appendChild(lbl);

      const actions = document.createElement('div');
      actions.className = 'quick-edit-actions';

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'quick-edit-btn';
      removeBtn.textContent = '×';
      removeBtn.title = atMin ? 'Keep at least 1 quick toggle' : 'Remove';
      removeBtn.setAttribute('aria-label', `Remove ${optionTitle}`);
      removeBtn.disabled = atMin;
      removeBtn.addEventListener('click', () => {
        if (selected.length <= QUICK_TOGGLES_MIN) {
          showFeedback('Keep at least 1 quick toggle');
          return;
        }
        const next = selected.filter((k) => k !== key);
        saveSetting({ quickToggles: next });
      });

      actions.appendChild(removeBtn);
      row.append(dragHandle, mainLeft, actions);
      pinnedCard.appendChild(row);
      pinnedRows.push(row);
    });

    pinnedSec.appendChild(pinnedCard);
    const pinnedHint = document.createElement('p');
    pinnedHint.className = 'nav-footer-hint';
    pinnedHint.textContent = 'Drag rows to reorder your quick toggles.';
    pinnedSec.appendChild(pinnedHint);
    container.appendChild(pinnedSec);

    const availableOpts = S.QUICK_TOGGLE_OPTIONS.filter((o) => !selectedSet.has(o.key));
    if (availableOpts.length) {
      const availSec = document.createElement('section');
      availSec.className = 'section-group';
      availSec.appendChild(createSectionTitle('Available Toggles'));
      const availCard = document.createElement('div');
      availCard.className = 'card';

      for (const opt of availableOpts) {
        const row = document.createElement('div');
        row.className = 'row' + (atMax ? ' is-disabled' : '');

        const mainLeft = document.createElement('div');
        mainLeft.className = 'row-main';
        mainLeft.appendChild(makeRowIcon(opt.icon));

        const optionTitle = opt.standaloneLabel || opt.label;
        const lbl = document.createElement('span');
        lbl.className = 'row-label';
        lbl.textContent = optionTitle;
        mainLeft.appendChild(lbl);

        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'quick-edit-btn quick-edit-add-btn';
        addBtn.textContent = '+ Add';
        addBtn.disabled = atMax;
        addBtn.setAttribute('aria-label', `Add ${optionTitle}`);
        addBtn.addEventListener('click', () => {
          const cur = settings.quickToggles || [];
          if (cur.length >= QUICK_TOGGLES_MAX) {
            showFeedback(`Maximum ${QUICK_TOGGLES_MAX} quick toggles`);
            return;
          }
          if (!cur.includes(opt.key)) {
            saveSetting({ quickToggles: [...cur, opt.key] });
          }
        });

        row.append(mainLeft, addBtn);
        availCard.appendChild(row);
      }

      availSec.appendChild(availCard);
      container.appendChild(availSec);
    }
  }

  // === SECTION: Feature Row Rendering ===

  function createInlineSuggestion({ dismissKey, text, ctaLabel, shouldShow, onAction, inCard = false, targetBindings = activeTabBindings }) {
    const wrap = document.createElement('div');
    wrap.className = 'inline-suggest-wrap' + (inCard ? ' in-card' : '');
    const inner = document.createElement('div');
    inner.className = 'inline-suggest-inner';
    const box = document.createElement('div');
    box.className = 'inline-suggest';

    const textEl = document.createElement('span');
    textEl.className = 'inline-suggest-text';
    textEl.textContent = text;

    const actions = document.createElement('div');
    actions.className = 'inline-suggest-actions';

    const cta = document.createElement('button');
    cta.type = 'button';
    cta.className = 'resume-pill';
    cta.textContent = ctaLabel;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'nav-notice-close';
    closeBtn.setAttribute('aria-label', 'Dismiss suggestion');
    const svgNs = 'http://www.w3.org/2000/svg';
    const xSvg = document.createElementNS(svgNs, 'svg');
    xSvg.setAttribute('width', '12');
    xSvg.setAttribute('height', '12');
    xSvg.setAttribute('viewBox', '0 0 24 24');
    xSvg.setAttribute('fill', 'none');
    xSvg.setAttribute('stroke', 'currentColor');
    xSvg.setAttribute('stroke-width', '2.25');
    xSvg.setAttribute('stroke-linecap', 'round');
    xSvg.setAttribute('aria-hidden', 'true');
    const l1 = document.createElementNS(svgNs, 'line');
    l1.setAttribute('x1', '18'); l1.setAttribute('y1', '6'); l1.setAttribute('x2', '6'); l1.setAttribute('y2', '18');
    const l2 = document.createElementNS(svgNs, 'line');
    l2.setAttribute('x1', '6'); l2.setAttribute('y1', '6'); l2.setAttribute('x2', '18'); l2.setAttribute('y2', '18');
    xSvg.append(l1, l2);
    closeBtn.appendChild(xSvg);

    const update = () => {
      const open = Boolean(shouldShow() && !isTipDismissed(dismissKey));
      wrap.classList.toggle('open', open);
      wrap.inert = !open;
    };

    cta.addEventListener('click', () => {
      cta.blur();
      onAction();
    });

    closeBtn.addEventListener('click', () => {
      closeBtn.blur();
      dismissTip(dismissKey);
      update();
    });

    actions.append(cta, closeBtn);
    box.append(textEl, actions);
    inner.appendChild(box);
    wrap.appendChild(inner);
    update();
    targetBindings.push({ type: 'inline-suggest', update });
    return { element: wrap, update };
  }

  function createDrillRow({ label, metaText, icon, onClick }) {
    const row = document.createElement('div');
    row.className = 'row';
    row.style.padding = '0';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'drill-btn';

    const mainLeft = document.createElement('span');
    mainLeft.className = 'row-main';
    mainLeft.appendChild(makeRowIcon(icon));
    const lbl = document.createElement('span');
    lbl.className = 'row-label';
    lbl.textContent = label;
    mainLeft.appendChild(lbl);

    const meta = document.createElement('span');
    meta.className = 'drill-meta';
    const metaLabel = document.createElement('span');
    metaLabel.textContent = metaText;
    const arrow = document.createElement('span');
    arrow.className = 'drill-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '›';
    meta.append(metaLabel, arrow);

    btn.append(mainLeft, meta);
    btn.addEventListener('click', onClick);
    row.appendChild(btn);
    return { row, metaLabel };
  }

  function createDisclosureRow(item, getOpen, setOpen, descText, options) {
    const hideChevron = Boolean(options?.hideChevron);
    const frag = document.createDocumentFragment();
    const row = document.createElement('div');
    row.className = 'row';

    const mainLeft = document.createElement('div');
    mainLeft.className = 'row-main';
    mainLeft.appendChild(makeRowIcon(item.icon));

    let trigger = null;
    let countEl = null;
    let headerNode = null;
    if (hideChevron) {
      const lbl = document.createElement('span');
      lbl.className = 'row-label';
      lbl.textContent = item.label;
      headerNode = lbl;
    } else {
      trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'disclosure-trigger';
      trigger.setAttribute('aria-expanded', String(getOpen()));
      const trigLbl = document.createElement('span');
      trigLbl.className = 'row-label';
      trigLbl.textContent = item.label;
      countEl = document.createElement('span');
      countEl.className = 'disclosure-count is-empty';
      trigger.append(trigLbl, countEl, createChevronSvg());
      headerNode = trigger;
    }

    let descEl = null;
    if (descText) {
      const copy = document.createElement('div');
      copy.className = 'row-copy';
      descEl = document.createElement('span');
      descEl.className = 'row-desc';
      descEl.textContent = descText;
      copy.append(headerNode, descEl);
      mainLeft.appendChild(copy);
    } else {
      mainLeft.appendChild(headerNode);
    }

    const subWrap = document.createElement('div');
    const subInner = document.createElement('div');
    subInner.className = 'sub-rows-inner';
    subWrap.appendChild(subInner);

    const setExpanded = (nextOpen) => {
      setOpen(nextOpen);
      subWrap.className = 'sub-rows' + (nextOpen ? ' open' : '');
      subWrap.inert = !nextOpen;
      if (trigger) trigger.setAttribute('aria-expanded', String(nextOpen));
    };
    const setLocked = (locked) => {
      const isLocked = Boolean(locked);
      row.classList.toggle('is-locked', isLocked);
      if (trigger) trigger.disabled = isLocked;
      if (isLocked && getOpen()) setExpanded(false);
    };
    const setCount = (activeCount, totalCount = 0) => {
      if (!countEl) return;
      const n = Number(activeCount) || 0;
      const total = Number(totalCount) || 0;
      const isFraction = total > 0;
      const show = isFraction ? (n > 0 && n < total) : n > 0;
      countEl.textContent = show ? (isFraction ? `${n}/${total}` : `${n} on`) : '';
      countEl.classList.toggle('is-empty', !show);
      countEl.classList.toggle('is-fraction', isFraction);
    };
    setExpanded(getOpen());
    if (trigger) {
      trigger.addEventListener('click', () => {
        if (trigger.disabled) return;
        setExpanded(!getOpen());
      });
    }

    return { frag, row, mainLeft, subWrap, subInner, descEl, setExpanded, setLocked, setCount };
  }

  function renderSidebarItemRow(key, label, parentHidden, targetBindings = activeTabBindings) {
    const row = document.createElement('div');
    row.className = 'row' + (parentHidden ? ' is-disabled' : '');
    const mainLeft = document.createElement('div');
    mainLeft.className = 'row-main';
    mainLeft.appendChild(makeRowIcon('sidebar'));
    const lbl = document.createElement('span');
    lbl.className = 'row-label';
    lbl.textContent = label;
    mainLeft.appendChild(lbl);
    const sw = createToggle({
      label,
      checked: parentHidden ? false : !Boolean(settings.hiddenSidebarKeys[key]),
      disabled: parentHidden,
      onChange: (checked) => {
        saveSetting({ hiddenSidebarKeys: { ...settings.hiddenSidebarKeys, [key]: !checked } });
      }
    });
    row.append(mainLeft, sw.element);
    targetBindings.push({ type: 'sidebar-item', key, row, ctrl: sw });
    return row;
  }

  function renderSegmentedRow(item, targetBindings = activeTabBindings) {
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
    if (item.desc) {
      const copy = document.createElement('div');
      copy.className = 'row-copy';
      const descEl = document.createElement('span');
      descEl.className = 'row-desc';
      descEl.textContent = item.desc;
      copy.append(lbl, descEl);
      mainLeft.appendChild(copy);
    } else {
      mainLeft.appendChild(lbl);
    }
    header.appendChild(mainLeft);

    const pillCtrl = createBeuiTabs({
      label: item.label,
      options: item.options,
      value: settings[item.key],
      variant: 'segment',
      fullWidth: true,
      compact: item.options.length >= 4,
      onChange: (nextVal) => saveSetting({ [item.key]: nextVal }, false)
    });

    row.append(header, pillCtrl.element);
    targetBindings.push({ type: 'segmented', key: item.key, ctrl: pillCtrl });
    if (item.key === 'headerTabs') {
      const suggest = createInlineSuggestion({
        dismissKey: 'bf_dismiss_header_tabs_tip_v1',
        text: 'Avoid getting stuck on For You while tabs are hidden.',
        ctaLabel: 'Use Following',
        shouldShow: () => settings.headerTabs === 'hidden' && settings.feedMode === 'default',
        targetBindings,
        onAction: () => {
          saveSetting({ feedMode: 'following-only' });
          showFeedback('Home Feed set to Following Only');
        }
      });
      row.appendChild(suggest.element);
    }
    return row;
  }

  function createDropdownControl({ options, value, onChange }) {
    const wrap = document.createElement('div');
    wrap.className = 'bf-dropdown-wrap';

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'bf-dropdown-pill';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');

    const triggerText = document.createElement('span');
    const chevron = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    chevron.setAttribute('viewBox', '0 0 16 16');
    chevron.setAttribute('fill', 'none');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M4 6l4 4 4-4');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.6');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    chevron.appendChild(path);
    trigger.append(triggerText, chevron);

    const menu = document.createElement('div');
    menu.className = 'bf-dropdown-menu';
    menu.setAttribute('role', 'listbox');

    const setOpen = (open) => {
      wrap.classList.toggle('is-open', open);
      trigger.setAttribute('aria-expanded', String(open));
    };

    const setValue = (val) => {
      const match = options.find((o) => String(o.value) === String(val)) || options[0];
      triggerText.textContent = match ? match.label : '';
      triggerText.style.fontFamily = match?.fontPreview || '';
      menu.querySelectorAll('.bf-dropdown-item').forEach((btn) => {
        const isSel = btn.dataset.val === String(match?.value);
        btn.classList.toggle('is-selected', isSel);
        btn.setAttribute('aria-selected', String(isSel));
      });
    };

    options.forEach((opt) => {
      const optBtn = document.createElement('button');
      optBtn.type = 'button';
      optBtn.className = 'bf-dropdown-item';
      optBtn.dataset.val = String(opt.value);
      optBtn.setAttribute('role', 'option');
      optBtn.textContent = opt.label;
      if (opt.fontPreview) optBtn.style.fontFamily = opt.fontPreview;
      optBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        setValue(opt.value);
        setOpen(false);
        onChange(opt.value);
      });
      menu.appendChild(optBtn);
    });

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const nextOpen = !wrap.classList.contains('is-open');
      document.querySelectorAll('.bf-dropdown-wrap.is-open').forEach((el) => {
        if (el === wrap) return;
        el.classList.remove('is-open');
        const otherTrigger = el.querySelector('.bf-dropdown-pill, #navMoreBtn, [aria-expanded="true"]');
        if (otherTrigger) otherTrigger.setAttribute('aria-expanded', 'false');
      });
      setOpen(nextOpen);
    });

    setValue(value);
    wrap.append(trigger, menu);
    return { element: wrap, setValue };
  }

  function renderDropdownRow(item, targetBindings = activeTabBindings) {
    const row = document.createElement('div');
    row.className = 'row';

    const mainLeft = document.createElement('div');
    mainLeft.className = 'row-main';
    mainLeft.appendChild(makeRowIcon(item.icon));
    const lbl = document.createElement('span');
    lbl.className = 'row-label';
    lbl.textContent = item.label;
    mainLeft.appendChild(lbl);

    const ctrl = createDropdownControl({
      options: item.options,
      value: settings[item.key],
      onChange: (val) => saveSetting({ [item.key]: val }, false)
    });
    row.append(mainLeft, ctrl.element);
    targetBindings.push({ type: 'dropdown', key: item.key, ctrl: { setValue: ctrl.setValue } });
    return row;
  }

  function renderSidebarGroupRow(item, targetBindings = activeTabBindings) {
    const parentOn = Boolean(settings[item.key]);
    const parentHidden = !parentOn;
    const { frag, row, mainLeft, subWrap, subInner, descEl, setExpanded, setLocked, setCount } = createDisclosureRow(
      item,
      () => sidebarOpen,
      (v) => { sidebarOpen = v; },
      item.desc ? (parentHidden ? 'All sidebar boxes hidden' : item.desc) : ''
    );
    setLocked(parentHidden);

    const parentToggle = createToggle({
      label: item.label,
      checked: parentOn,
      onChange: (v) => {
        if (v && !sidebarOpen) setExpanded(true);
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
      empty.textContent = 'Visit x.com with the sidebar visible to load its boxes here.';
      subInner.appendChild(empty);
    } else {
      for (const card of cards) {
        const isCardVisible = parentHidden ? false : !Boolean(settings.hiddenSidebarKeys[card.key]);
        appendGroupChildToggle(subInner, {
          key: card.key,
          label: card.label,
          checked: isCardVisible,
          disabled: parentHidden,
          onChange: (v) => {
            const nextHiddenSidebar = { ...settings.hiddenSidebarKeys, [card.key]: !v };
            const allCardsHidden = !v && cards.length > 0 && cards.every((c) => Boolean(nextHiddenSidebar[c.key]));
            saveSetting(allCardsHidden
              ? { hiddenSidebarKeys: nextHiddenSidebar, [item.key]: false }
              : { hiddenSidebarKeys: nextHiddenSidebar }
            );
          }
        }, childEntries);
      }
    }
    const activeSidebarCount = parentHidden ? 0 : cards.filter((c) => !Boolean(settings.hiddenSidebarKeys[c.key])).length;
    setCount(activeSidebarCount);
    frag.appendChild(subWrap);
    targetBindings.push({
      type: 'sidebar-group',
      key: item.key,
      parentToggle,
      setLocked,
      setCount,
      descEl,
      descText: item.desc,
      children: childEntries
    });
    return frag;
  }

  function getSearchBarMode() {
    if (!settings.showSearchBar) return 'hidden';
    return settings.transparentSearchBar ? 'faded' : 'visible';
  }

  function renderSearchBarControlRow(item, targetBindings = activeTabBindings) {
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
    const copy = document.createElement('div');
    copy.className = 'row-copy';
    const descEl = document.createElement('span');
    descEl.className = 'row-desc';
    descEl.textContent = item.desc || 'Press / on X to search';
    copy.append(lbl, descEl);
    mainLeft.appendChild(copy);
    header.appendChild(mainLeft);

    const pillCtrl = createBeuiTabs({
      label: item.label,
      options: [
        { value: 'hidden', label: 'Hidden' },
        { value: 'faded', label: 'Faded' },
        { value: 'visible', label: 'Visible' }
      ],
      value: getSearchBarMode(),
      variant: 'segment',
      fullWidth: true,
      onChange: (mode) => {
        if (mode === 'hidden') saveSetting({ showSearchBar: false });
        else if (mode === 'faded') saveSetting({ showSearchBar: true, transparentSearchBar: true });
        else saveSetting({ showSearchBar: true, transparentSearchBar: false });
      }
    });

    row.append(header, pillCtrl.element);
    targetBindings.push({ type: 'search-bar-mode', ctrl: pillCtrl });
    return row;
  }

  function renderSwitchGroupRow(item, targetBindings = activeTabBindings) {
    if (item.key === 'showSearchBar') {
      return renderSearchBarControlRow(item, targetBindings);
    }
    const autoReveal = item.key === 'showAccountSwitcher';
    const { frag, row, mainLeft, subWrap, subInner, setExpanded, setLocked, setCount } = createDisclosureRow(
      item,
      () => (autoReveal ? Boolean(settings[item.key]) : Boolean(switchGroupOpen[item.key])),
      (v) => { if (!autoReveal) switchGroupOpen[item.key] = v; },
      item.desc || '',
      { hideChevron: autoReveal }
    );

    const parentOn = Boolean(settings[item.key]);
    const isShowParent = item.key === 'showAccountSwitcher';
    const disableChildren = isShowParent ? !parentOn : parentOn;
    setLocked(disableChildren);
    const parentToggle = createToggle({
      label: item.label,
      checked: parentOn,
      onChange: (v) => {
        if (autoReveal) setExpanded(v);
        saveSetting({ [item.key]: v });
      }
    });
    row.append(mainLeft, parentToggle.element);
    frag.appendChild(row);

    const childEntries = [];
    for (const child of item.children) {
      appendGroupChildToggle(subInner, {
        key: child.key,
        label: child.label,
        desc: child.desc,
        checked: isShowParent ? settings[child.key] : (parentOn ? true : settings[child.key]),
        disabled: disableChildren,
        onChange: (v) => {
          const nextPatch = { [child.key]: v };
          if (!isShowParent) {
            const allChildrenOn = v && item.children.every((c) => (c.key === child.key ? v : Boolean(settings[c.key])));
            if (allChildrenOn) nextPatch[item.key] = true;
          }
          saveSetting(nextPatch);
        }
      }, childEntries);
    }
    if (item.key === 'showAccountSwitcher') {
      const suggest = createInlineSuggestion({
        dismissKey: 'bf_dismiss_profile_tip_v1',
        text: 'Hide the extra Profile icon from your sidebar?',
        ctaLabel: 'Hide Profile',
        shouldShow: () => settings.showAccountSwitcher && settings.avatarOpensProfile && !settings.hiddenNavKeys?.profile,
        targetBindings,
        onAction: () => {
          saveSetting({ hiddenNavKeys: { ...settings.hiddenNavKeys, profile: true } });
          showFeedback('Profile hidden from sidebar');
        }
      });
      subInner.appendChild(suggest.element);
    }
    const totalCount = item.key === 'hideEngagements' ? item.children.length : 0;
    const activeSwitchCount = disableChildren
      ? 0
      : item.children.filter((c) => Boolean(settings[c.key])).length;
    setCount(activeSwitchCount, totalCount);
    frag.appendChild(subWrap);
    targetBindings.push({
      type: 'switch-group',
      key: item.key,
      autoReveal,
      totalCount,
      parentToggle,
      setExpanded,
      setLocked,
      setCount,
      children: childEntries
    });
    return frag;
  }

  const INLINE_SWITCH_SUGGESTIONS = {
    hidePostGrok: {
      dismissKey: 'bf_dismiss_grok_panel_tip_v1',
      text: 'Also hide the floating Grok panel on X?',
      ctaLabel: 'Hide Panel',
      shouldShow: () => settings.hidePostGrok && settings.showGrokDrawer,
      onAction: () => {
        saveSetting({ showGrokDrawer: false });
        showFeedback('Grok panel hidden');
      }
    },
    hideInlineComposer: {
      dismissKey: 'bf_dismiss_compose_tip_v1',
      text: 'All Post buttons are hidden (press N on X to post).',
      ctaLabel: 'Show Post Button',
      shouldShow: () => settings.hideInlineComposer && !settings.showPostButton,
      onAction: () => {
        saveSetting({ showPostButton: true });
        showFeedback('Post button restored');
      }
    },
    showPostButton: {
      dismissKey: 'bf_dismiss_compose_tip_v1',
      text: 'All Post buttons are hidden (press N on X to post).',
      ctaLabel: 'Show Post Box',
      shouldShow: () => settings.hideInlineComposer && !settings.showPostButton,
      onAction: () => {
        saveSetting({ hideInlineComposer: false });
        showFeedback('Post box restored');
      }
    }
  };

  function renderSwitchRow(item, targetBindings = activeTabBindings) {
    const row = document.createElement('div');
    row.className = 'row';

    const mainLeft = document.createElement('div');
    mainLeft.className = 'row-main';
    mainLeft.appendChild(makeRowIcon(item.icon));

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
    targetBindings.push({ type: 'switch', key: item.key, ctrl: toggleCtrl });

    const inlineCfg = INLINE_SWITCH_SUGGESTIONS[item.key];
    if (!inlineCfg) return row;
    const frag = document.createDocumentFragment();
    frag.append(row, createInlineSuggestion({ ...inlineCfg, inCard: true, targetBindings }).element);
    return frag;
  }

  function renderItemRow(item, targetBindings = activeTabBindings) {
    switch (item.type) {
      case 'drilldown': {
        const hiddenCount = getHiddenNavCount();
        const { row, metaLabel } = createDrillRow({
          label: item.label,
          metaText: hiddenCount === 0 ? 'All shown' : `${hiddenCount} hidden`,
          icon: item.icon,
          onClick: () => pushSubview('navItems')
        });
        targetBindings.push({ type: 'drilldown', metaLabel });
        return row;
      }
      case 'slider': {
        const makeCtrl = item.key === 'fontSize' ? createRollingCounter : createWakeSlider;
        const sliderCtrl = makeCtrl({
          label: item.label,
          iconHtml: FEATURE_ICONS[item.icon],
          min: item.min,
          max: item.max,
          step: item.step,
          value: settings[item.key],
          defaultVal: item.defaultVal ?? item.default,
          unit: item.unit,
          onChange: (nextVal) => saveSetting({ [item.key]: nextVal }, false)
        });
        targetBindings.push({ type: 'slider', key: item.key, ctrl: sliderCtrl });
        return sliderCtrl.element;
      }
      case 'segmented':
        return renderSegmentedRow(item, targetBindings);
      case 'dropdown':
        return renderDropdownRow(item, targetBindings);
      case 'sidebar-group':
        return renderSidebarGroupRow(item, targetBindings);
      case 'switch-group':
        return renderSwitchGroupRow(item, targetBindings);
      case 'switch':
        return renderSwitchRow(item, targetBindings);
    }
  }

  // === SECTION: Navigation Items Drill-Down ===

  function getActiveNavItems() {
    if (!detectedNav?.items?.length) return [];
    const seen = new Set();
    const orderList = Array.isArray(settings.navOrder) ? settings.navOrder : [];
    const list = [...detectedNav.items]
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((i) => (i.key === 'bookmarks' ? { ...i, key: 'history', label: 'History' } : i))
      .filter((i) => !seen.has(i.key) && seen.add(i.key));
    if (!orderList.length) return list;
    return [...list].sort((a, b) => {
      const ia = orderList.indexOf(a.key);
      const ib = orderList.indexOf(b.key);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return (a.order ?? 0) - (b.order ?? 0);
    });
  }

  function getActiveNavKeySet() {
    return new Set(getActiveNavItems().map((i) => i.key));
  }

  function formatNavLabel(key, activeNavList) {
    const list = activeNavList || getActiveNavItems();
    const found = list.find((i) => i.key === key);
    if (found?.label && !/^custom_/i.test(found.label)) return found.label;
    if (key === 'history') return 'History';
    if (key.startsWith('custom_')) {
      return key
        .slice(7)
        .replace(/_/g, ' ')
        .trim()
        .replace(/\b\w/g, (c) => c.toUpperCase()) || 'Custom Item';
    }
    return key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()).trim();
  }

  function getHiddenNavCount() {
    const items = getActiveNavItems();
    if (!items.length) {
      return Object.keys(S.DEFAULT_HIDDEN_NAV).filter((k) => Boolean(settings.hiddenNavKeys?.[k])).length;
    }
    return items.filter((i) => Boolean(settings.hiddenNavKeys[i.key])).length;
  }

  function attachDragReorder({ handle, row, card, rows, idx, key, keys, rowSelector, onReorder }) {
    const disabled = keys.length <= 1;
    if (disabled) {
      handle.classList.add('is-disabled');
      handle.setAttribute('aria-disabled', 'true');
      handle.tabIndex = -1;
      return;
    }
    handle.tabIndex = 0;

    handle.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      const swapIdx = e.key === 'ArrowUp' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= keys.length) return;
      const next = [...keys];
      [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
      onReorder(next);
      const scope = card.isConnected ? card : document;
      const escapedKey = typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
        ? CSS.escape(key)
        : key.replace(/["\\]/g, '\\$&');
      const nextHandle = scope.querySelector(`${rowSelector}[data-key="${escapedKey}"] .quick-drag-handle`);
      if (nextHandle) nextHandle.focus();
    });

    let dragState = null;

    handle.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      try { handle.setPointerCapture(e.pointerId); } catch {}
      const rects = rows.map((r) => r.getBoundingClientRect());
      const startRect = rects[idx];
      dragState = {
        pointerId: e.pointerId,
        startY: e.clientY,
        startIndex: idx,
        targetIndex: idx,
        rects,
        rowHeight: startRect.height,
        minDy: rects[0].top - startRect.top,
        maxDy: rects[rects.length - 1].bottom - startRect.bottom
      };
      row.classList.add('is-dragging');
      card.classList.add('is-reordering');
    });

    handle.addEventListener('pointermove', (e) => {
      if (!dragState || e.pointerId !== dragState.pointerId) return;
      const { startY, startIndex, rects, rowHeight, minDy, maxDy } = dragState;
      const rawDy = e.clientY - startY;
      const dy = Math.max(minDy, Math.min(maxDy, rawDy));
      row.style.transform = `translate3d(0, ${dy.toFixed(1)}px, 0)`;

      const dragCenter = rects[startIndex].top + rects[startIndex].height / 2 + rawDy;
      let nextTarget = startIndex;
      if (rawDy > 0) {
        for (let i = startIndex + 1; i < rects.length; i++) {
          if (dragCenter > rects[i].top + rects[i].height / 2) nextTarget = i;
        }
      } else if (rawDy < 0) {
        for (let i = startIndex - 1; i >= 0; i--) {
          if (dragCenter < rects[i].top + rects[i].height / 2) nextTarget = i;
        }
      }

      if (nextTarget !== dragState.targetIndex) {
        dragState.targetIndex = nextTarget;
        for (let i = 0; i < rows.length; i++) {
          if (i === startIndex) continue;
          if (startIndex < nextTarget && i > startIndex && i <= nextTarget) {
            rows[i].style.transform = `translate3d(0, ${(-rowHeight).toFixed(1)}px, 0)`;
          } else if (startIndex > nextTarget && i >= nextTarget && i < startIndex) {
            rows[i].style.transform = `translate3d(0, ${rowHeight.toFixed(1)}px, 0)`;
          } else {
            rows[i].style.transform = '';
          }
        }
      }
    });

    const finishDrag = (e, commit) => {
      if (!dragState || e.pointerId !== dragState.pointerId) return;
      const { startIndex, targetIndex } = dragState;
      dragState = null;
      try {
        if (handle.hasPointerCapture(e.pointerId)) handle.releasePointerCapture(e.pointerId);
      } catch {}

      row.classList.remove('is-dragging');
      card.classList.remove('is-reordering');
      for (const r of rows) {
        r.style.transition = 'none';
        r.style.transform = '';
      }
      void card.offsetHeight;
      for (const r of rows) r.style.transition = '';

      if (commit && targetIndex !== startIndex) {
        const next = [...keys];
        const [moved] = next.splice(startIndex, 1);
        next.splice(targetIndex, 0, moved);
        onReorder(next);
      }
    };

    handle.addEventListener('pointerup', (e) => finishDrag(e, true));
    handle.addEventListener('pointercancel', (e) => finishDrag(e, false));
  }

  function renderNavItemRow(item, registerIn, options) {
    const displayLabel = (item.label && !/^custom_/i.test(item.label)) ? item.label : formatNavLabel(item.key);
    const row = document.createElement('div');
    row.className = options?.draggable ? 'row nav-item-row' : 'row';
    row.dataset.key = item.key;

    let dragHandle = null;
    if (options?.draggable) {
      dragHandle = document.createElement('button');
      dragHandle.type = 'button';
      dragHandle.className = 'quick-drag-handle';
      replaceSvgContent(dragHandle, GRIP_ICON_SVG);
      dragHandle.setAttribute('aria-label', `Reorder ${displayLabel}`);
    }

    const mainLeft = document.createElement('div');
    mainLeft.className = 'row-main';
    const iconWrap = document.createElement('span');
    iconWrap.className = 'row-icon';
    iconWrap.appendChild(createSvg(item.icon, item.key));
    const lbl = document.createElement('span');
    lbl.className = 'row-label';
    lbl.textContent = displayLabel;
    mainLeft.append(iconWrap, lbl);

    const isVisible = !Boolean(settings.hiddenNavKeys[item.key]);
    if (options?.draggable && !isVisible) row.classList.add('is-inactive');
    const sw = createToggle({
      label: displayLabel,
      checked: isVisible,
      compact: Boolean(options?.draggable),
      onChange: (checked) => {
        if (options?.draggable) row.classList.toggle('is-inactive', !checked);
        saveSetting({ hiddenNavKeys: { ...settings.hiddenNavKeys, [item.key]: !checked } });
      }
    });
    if (dragHandle) row.append(dragHandle, mainLeft, sw.element);
    else row.append(mainLeft, sw.element);
    if (Array.isArray(registerIn)) {
      registerIn.push({ type: 'nav-item', key: item.key, row, ctrl: sw });
    }
    if (dragHandle && options?.onHandleReady) {
      options.onHandleReady(dragHandle, row);
    }
    return row;
  }

  function syncNavItemsDrilldown() {
    const resetOrderBtn = document.getElementById('resetNavOrderBtn');
    if (resetOrderBtn) {
      resetOrderBtn.disabled = !(Array.isArray(settings.navOrder) && settings.navOrder.length > 0);
    }
    // Rows are built lazily when the Navigation Items view opens; don't
    // build them hidden just because settings changed elsewhere.
    if (!navItemBindings.length && !subviewStack.includes('navItems')) return;
    const activeItems = getActiveNavItems();
    const orderChanged = activeItems.length !== navItemBindings.length ||
      activeItems.some((item, i) => navItemBindings[i]?.key !== item.key);
    if (orderChanged) {
      renderNavItemsDrilldown();
      return;
    }
    for (const entry of navItemBindings) {
      const visible = !Boolean(settings.hiddenNavKeys[entry.key]);
      entry.ctrl.setChecked(visible);
      if (entry.row) entry.row.classList.toggle('is-inactive', !visible);
    }
  }

  function renderNavItemsDrilldown() {
    const card = document.getElementById('navItemsCard');
    const footerHint = document.getElementById('navFooterHint');
    const resetOrderBtn = document.getElementById('resetNavOrderBtn');
    if (resetOrderBtn) {
      resetOrderBtn.disabled = !(Array.isArray(settings.navOrder) && settings.navOrder.length > 0);
    }
    if (!card) return;
    clearBindingList(navItemBindings);
    card.textContent = '';

    const items = getActiveNavItems();
    if (footerHint) footerHint.hidden = !items.length;
    if (!items.length) {
      const note = document.createElement('div');
      note.className = 'empty-note';
      note.textContent = 'Open x.com to automatically sync your sidebar items.';
      card.appendChild(note);
      return;
    }
    const navKeys = items.map((i) => i.key);
    const navRows = [];
    const navHandles = [];
    for (const item of items) {
      const row = renderNavItemRow(item, navItemBindings, {
        draggable: true,
        onHandleReady: (handle, r) => {
          navHandles.push(handle);
          navRows.push(r);
        }
      });
      card.appendChild(row);
    }
    for (let i = 0; i < navRows.length; i++) {
      attachDragReorder({
        handle: navHandles[i],
        row: navRows[i],
        card,
        rows: navRows,
        idx: i,
        key: navKeys[i],
        keys: navKeys,
        rowSelector: '.nav-item-row',
        onReorder: (next) => saveSetting({ navOrder: next })
      });
    }
  }

  // === SECTION: Tab Rendering & Global Search ===

  function renderActiveTab(animateDirection = 0) {
    const cockpitPane = document.getElementById('cockpitPane');
    const container = document.getElementById('tabContent');
    if (!container) return;

    if (activeTab === 'cockpit') {
      clearActiveTabBindings();
      container.textContent = '';
      container.style.display = 'none';
      if (cockpitPane) {
        cockpitPane.hidden = false;
        cockpitPane.classList.remove('is-entering-right', 'is-entering-left');
        if (animateDirection !== 0 && !prefersReducedMotion()) {
          cockpitPane.classList.add(animateDirection > 0 ? 'is-entering-right' : 'is-entering-left');
          void cockpitPane.offsetWidth;
          cockpitPane.classList.remove('is-entering-right', 'is-entering-left');
        }
      }
      requestAnimationFrame(snapAllPills);
      return;
    }

    if (cockpitPane) cockpitPane.hidden = true;
    container.style.display = 'block';
    clearActiveTabBindings();
    container.textContent = '';

    for (const group of S.SETTINGS_META) {
      if (group.tab !== activeTab) continue;
      const sec = document.createElement('section');
      sec.className = 'section-group';
      const title = createSectionTitle(group.group);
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
      container.classList.add(animateDirection > 0 ? 'is-entering-right' : 'is-entering-left');
      void container.offsetWidth;
      container.classList.remove('is-entering-right', 'is-entering-left');
    }

    requestAnimationFrame(snapAllPills);
  }

  /** @param {PopupMainMode} nextMode */
  function setMainViewMode(nextMode) {
    const prevKind = mainViewMode.kind;
    mainViewMode = nextMode;
    const cockpitPane = document.getElementById('cockpitPane');
    const tabWrap = document.getElementById('tabBarWrap');
    const tabContent = document.getElementById('tabContent');
    const resultsEl = document.getElementById('searchResults');

    if (nextMode.kind === 'tabs') {
      resultsEl.style.display = 'none';
      resultsEl.classList.remove('is-entering');
      tabWrap.style.display = 'block';
      if (prevKind !== 'tabs') renderActiveTab();
      else {
        if (cockpitPane) cockpitPane.hidden = activeTab !== 'cockpit';
        tabContent.style.display = activeTab === 'cockpit' ? 'none' : 'block';
        requestAnimationFrame(snapAllPills);
      }
      return null;
    }

    if (cockpitPane) cockpitPane.hidden = true;
    tabWrap.style.display = 'none';
    tabContent.style.display = 'none';
    resultsEl.style.display = 'block';
    clearActiveTabBindings();
    resultsEl.textContent = '';
    return { resultsEl, wasTabs: prevKind === 'tabs' };
  }

  function renderGlobalSearch(query) {
    const q = query.trim().toLowerCase();

    if (!q) {
      setMainViewMode({ kind: 'tabs' });
      return;
    }

    const view = setMainViewMode({ kind: 'search', query: q });
    if (!view) return;
    const { resultsEl, wasTabs } = view;

    let totalMatches = 0;

    for (const group of S.SETTINGS_META) {
      const matched = [];
      for (const item of group.items) {
        if (item.type === 'drilldown') continue;
        const hay = `${item.label} ${item.desc || ''} ${item.keywords || ''}`.toLowerCase();
        if (hay.includes(q)) {
          matched.push({ ...item, label: item.standaloneLabel || item.label });
        } else if (item.type === 'switch-group') {
          for (const c of item.children) {
            if (`${c.label} ${c.desc || ''} ${c.keywords || ''}`.toLowerCase().includes(q)) {
              matched.push({ type: 'switch', key: c.key, label: c.standaloneLabel || c.label, desc: c.desc, icon: item.icon });
            }
          }
        }
      }
      if (!matched.length) continue;
      totalMatches += matched.length;
      const sec = document.createElement('section');
      sec.className = 'section-group';
      sec.appendChild(createSectionTitle(`${TAB_LABELS[group.tab] || group.tab} · ${group.group}`));
      const card = document.createElement('div');
      card.className = 'card';
      for (const item of matched) {
        const node = renderItemRow(item);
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
      sec.appendChild(createSectionTitle('Sidebar · Left Sidebar Items', 'ON = visible'));
      const card = document.createElement('div');
      card.className = 'card';
      for (const item of matchedNav) card.appendChild(renderNavItemRow(item, activeTabBindings));
      sec.appendChild(card);
      resultsEl.appendChild(sec);
    }

    const matchedSidebar = getActiveSidebarCards().filter((c) =>
      `${c.label} ${c.key} sidebar right box`.toLowerCase().includes(q)
    );
    if (matchedSidebar.length) {
      totalMatches += matchedSidebar.length;
      const parentHidden = !Boolean(settings.showRightSidebar);
      const sec = document.createElement('section');
      sec.className = 'section-group';
      sec.appendChild(createSectionTitle('Sidebar · Right Sidebar Boxes', parentHidden ? 'All hidden' : 'ON = visible'));
      const card = document.createElement('div');
      card.className = 'card';
      for (const c of matchedSidebar) {
        card.appendChild(renderSidebarItemRow(c.key, c.label, parentHidden));
      }
      sec.appendChild(card);
      resultsEl.appendChild(sec);
    }

    const SETTINGS_SEARCH_DESTS = [
      { label: 'Popup Theme', keywords: 'theme dark light auto appearance', subview: 'backup' },
      { label: 'Keyboard Shortcuts', keywords: 'shortcut hotkey pause resume keybinding', subview: 'shortcuts' },
      { label: 'Backup & Restore', keywords: 'backup export copy import settings json', subview: 'backupData' },
      { label: 'Reset to Defaults', keywords: 'reset defaults restore factory', subview: 'backup' },
      { label: 'Layout Diagnostics', keywords: 'diagnostics layout debug inspect', subview: 'diagnostics' }
    ];
    const matchedSettings = SETTINGS_SEARCH_DESTS.filter((d) =>
      `${d.label} ${d.keywords}`.toLowerCase().includes(q)
    );
    if (matchedSettings.length) {
      totalMatches += matchedSettings.length;
      const sec = document.createElement('section');
      sec.className = 'section-group';
      sec.appendChild(createSectionTitle('Settings'));
      const card = document.createElement('div');
      card.className = 'card';
      for (const d of matchedSettings) {
        const { row } = createDrillRow({
          label: d.label,
          metaText: 'Settings',
          icon: 'settings',
          onClick: () => {
            closeSearchDrawer();
            clearSubviews();
            pushSubview('backup');
            if (d.subview && d.subview !== 'backup') pushSubview(d.subview);
          }
        });
        card.appendChild(row);
      }
      sec.appendChild(card);
      resultsEl.appendChild(sec);
    }

    if (!totalMatches) {
      const note = document.createElement('div');
      note.className = 'empty-note';
      note.textContent = `No settings matching "${query.trim()}".`;
      resultsEl.appendChild(note);
    }

    if (wasTabs && !prefersReducedMotion()) {
      resultsEl.classList.add('is-entering');
      void resultsEl.offsetWidth;
      resultsEl.classList.remove('is-entering');
    }

    requestAnimationFrame(snapAllPills);
  }

  function syncControlBindings(bindings) {
    for (const b of bindings) {
      switch (b.type) {
        case 'switch':
          b.ctrl.setChecked(Boolean(settings[b.key]));
          break;
        case 'slider':
        case 'segmented':
        case 'dropdown':
          b.ctrl.setValue(settings[b.key]);
          break;
        case 'drilldown': {
          const hiddenCount = getHiddenNavCount();
          b.metaLabel.textContent = hiddenCount === 0 ? 'All shown' : `${hiddenCount} hidden`;
          break;
        }
        case 'sidebar-item': {
          const parentHidden = !Boolean(settings.showRightSidebar);
          b.row.classList.toggle('is-disabled', parentHidden);
          b.ctrl.setDisabled(parentHidden);
          b.ctrl.setChecked(parentHidden ? false : !Boolean(settings.hiddenSidebarKeys[b.key]));
          break;
        }
        case 'sidebar-group': {
          const parentOn = Boolean(settings[b.key]);
          const parentHidden = !parentOn;
          b.parentToggle.setChecked(parentOn);
          if (b.setLocked) b.setLocked(parentHidden);
          if (b.descEl) {
            b.descEl.textContent = parentHidden ? 'All sidebar boxes hidden' : b.descText;
          }
          const activeCount = syncGroupChildren(
            b.children,
            parentHidden,
            (c) => (parentHidden ? false : !Boolean(settings.hiddenSidebarKeys[c.key]))
          );
          if (b.setCount) b.setCount(activeCount, b.totalCount);
          break;
        }
        case 'search-bar-mode':
          b.ctrl.setValue(getSearchBarMode());
          break;
        case 'switch-group': {
          const parentOn = Boolean(settings[b.key]);
          const isShowParent = b.key === 'showAccountSwitcher';
          const disableChildren = isShowParent ? !parentOn : parentOn;
          b.parentToggle.setChecked(parentOn);
          if (b.autoReveal && b.setExpanded) b.setExpanded(parentOn);
          if (b.setLocked) b.setLocked(disableChildren);
          const activeCount = syncGroupChildren(b.children, disableChildren, (c) => {
            const childVal = Boolean(settings[c.key]);
            return isShowParent ? childVal : (parentOn ? true : childVal);
          });
          if (b.setCount) b.setCount(activeCount, b.totalCount);
          break;
        }
        case 'nav-item':
          b.ctrl.setChecked(!Boolean(settings.hiddenNavKeys[b.key]));
          break;
        case 'inline-suggest':
          b.update();
          break;
        case 'shortcut-drill':
          b.metaLabel.textContent = S.formatShortcut(settings.shortcut);
          break;
      }
    }
  }

  function syncActiveTabControls() {
    syncControlBindings(activeTabBindings);
  }

  function syncCustomizedView() {
    syncControlBindings(customizedBindings);
  }

  function syncHeaderAndChrome() {
    document.body.setAttribute('data-paused', String(!settings.enabled));
    brandWatcher?.syncPausedSquint?.();
    if (masterToggleApi) masterToggleApi.setChecked(Boolean(settings.enabled));
    if (mainTabPillApi) mainTabPillApi.setValue(activeTab);
    applyTheme(settings.theme);

    const sc = settings.shortcut || S.DEFAULT_SHORTCUT;
    const formattedShortcut = S.formatShortcut(sc);
    const shortcutBtn = document.getElementById('shortcutRecorder');
    if (shortcutBtn && !recordingShortcut) {
      shortcutBtn.textContent = formattedShortcut;
    }
    const shortcutMeta = document.getElementById('shortcutDrillMeta');
    if (shortcutMeta) {
      shortcutMeta.textContent = formattedShortcut;
    }
    const resetShortcutBtn = document.getElementById('resetShortcutBtn');
    if (resetShortcutBtn) {
      resetShortcutBtn.hidden = Object.keys(S.DEFAULT_SHORTCUT).every((k) => sc[k] === S.DEFAULT_SHORTCUT[k]);
    }
    const resetQuickBtn = document.getElementById('resetQuickBtn');
    if (resetQuickBtn) {
      const qt = (settings.quickToggles && settings.quickToggles.length)
        ? settings.quickToggles
        : S.DEFAULT_QUICK_TOGGLES;
      resetQuickBtn.hidden = qt.length === S.DEFAULT_QUICK_TOGGLES.length
        && qt.every((k, i) => k === S.DEFAULT_QUICK_TOGGLES[i]);
    }

    updateTweakBadge();
    updatePresetUI();
  }

  function syncUI() {
    syncHeaderAndChrome();
    renderQuickToggles();
    if (quickEditRendered) syncQuickEditView();
    syncActiveTabControls();
    syncCustomizedView();
    syncNavItemsDrilldown();
  }

  function renderUI() {
    syncHeaderAndChrome();
    renderQuickToggles();
    if (quickEditRendered) renderQuickEditView();
    renderActiveTab();
    // Navigation Items list is built lazily in applySubviewStack when that
    // view first opens; building its draggable rows on every popup open
    // (hidden in a subview) wasted first-paint time.
    document.documentElement.classList.add('bf-entered');

    const searchInput = document.getElementById('searchInput');
    if (searchInput && searchInput.value.trim()) {
      renderGlobalSearch(searchInput.value);
    }
  }

  function renderCustomizedView() {
    const listEl = document.getElementById('customizedList');
    if (!listEl) return;
    clearCustomizedBindings();
    listEl.textContent = '';

    const activeNav = getActiveNavItems();
    const activeNavKeys = new Set(activeNav.map((i) => i.key));
    const n = S.countCustomized(settings, activeNavKeys);
    if (!n) {
      const note = document.createElement('div');
      note.className = 'empty-note';
      note.textContent = 'All settings are at their defaults.';
      listEl.appendChild(note);
      return;
    }

    for (const group of S.SETTINGS_META) {
      const matched = [];
      for (const item of group.items) {
        if (item.type === 'drilldown') continue;
        if (item.key in S.DEFAULT_SETTINGS && JSON.stringify(settings[item.key]) !== JSON.stringify(S.DEFAULT_SETTINGS[item.key])) {
          matched.push(item);
        } else if (item.type === 'switch-group') {
          for (const c of item.children) {
            if (c.key in S.DEFAULT_SETTINGS && settings[c.key] !== S.DEFAULT_SETTINGS[c.key]) {
              matched.push({ type: 'switch', key: c.key, label: c.label, desc: c.desc, icon: item.icon });
            }
          }
        }
      }
      if (!matched.length) continue;
      const sec = document.createElement('section');
      sec.className = 'section-group';
      sec.appendChild(createSectionTitle(`${TAB_LABELS[group.tab] || group.tab} · ${group.group}`));
      const card = document.createElement('div');
      card.className = 'card';
      for (const item of matched) {
        const node = renderItemRow(item, customizedBindings);
        if (node) card.appendChild(node);
      }
      sec.appendChild(card);
      listEl.appendChild(sec);
    }

    const customNavKeys = [...new Set([...Object.keys(S.DEFAULT_HIDDEN_NAV), ...Object.keys(settings.hiddenNavKeys || {})])]
      .filter((k) => (k in S.DEFAULT_HIDDEN_NAV || activeNavKeys.has(k)) && Boolean(settings.hiddenNavKeys?.[k]) !== Boolean(S.DEFAULT_HIDDEN_NAV[k]));
    const hasCustomNavOrder = Array.isArray(settings.navOrder) && settings.navOrder.length > 0;
    if (customNavKeys.length || hasCustomNavOrder) {
      const sec = document.createElement('section');
      sec.className = 'section-group';
      sec.appendChild(createSectionTitle('Sidebar · Left Sidebar Items', customNavKeys.length ? 'ON = visible' : ''));
      const card = document.createElement('div');
      card.className = 'card';
      if (hasCustomNavOrder) {
        card.appendChild(createDrillRow({
          label: 'Navigation Order',
          metaText: 'Customized',
          icon: 'sidebar',
          onClick: () => pushSubview('navItems')
        }).row);
      }
      for (const k of customNavKeys) {
        const found = activeNav.find((i) => i.key === k);
        const item = found
          ? { ...found, label: formatNavLabel(k, activeNav) }
          : { key: k, label: formatNavLabel(k, activeNav), icon: null };
        card.appendChild(renderNavItemRow(item, customizedBindings));
      }
      sec.appendChild(card);
      listEl.appendChild(sec);
    }

    const customSbKeys = Object.keys(settings.hiddenSidebarKeys || {}).filter((k) => Boolean(settings.hiddenSidebarKeys[k]));
    if (customSbKeys.length) {
      const parentHidden = !Boolean(settings.showRightSidebar);
      const sec = document.createElement('section');
      sec.className = 'section-group';
      sec.appendChild(createSectionTitle('Sidebar · Right Sidebar Boxes', parentHidden ? 'All hidden' : 'ON = visible'));
      const card = document.createElement('div');
      card.className = 'card';
      for (const k of customSbKeys) {
        const found = detectedSidebar?.items?.find((c) => c.key === k);
        const label = found?.label || k.replace(/^sb_/, '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        card.appendChild(renderSidebarItemRow(k, label, parentHidden, customizedBindings));
      }
      sec.appendChild(card);
      listEl.appendChild(sec);
    }

    const sc = settings.shortcut || S.DEFAULT_SHORTCUT;
    const scCustomized = Object.keys(S.DEFAULT_SHORTCUT).some((k) => sc[k] !== S.DEFAULT_SHORTCUT[k]);
    const qt = settings.quickToggles || S.DEFAULT_QUICK_TOGGLES;
    const qtCustomized = qt.length !== S.DEFAULT_QUICK_TOGGLES.length || qt.some((k, i) => k !== S.DEFAULT_QUICK_TOGGLES[i]);
    if (scCustomized || qtCustomized) {
      const sec = document.createElement('section');
      sec.className = 'section-group';
      sec.appendChild(createSectionTitle('Preferences'));
      const card = document.createElement('div');
      card.className = 'card';
      if (scCustomized) {
        const { row, metaLabel } = createDrillRow({
          label: 'Pause / Resume Shortcut',
          metaText: S.formatShortcut(sc),
          icon: 'settings',
          onClick: () => pushSubview('shortcuts')
        });
        customizedBindings.push({ type: 'shortcut-drill', metaLabel });
        card.appendChild(row);
      }
      if (qtCustomized) {
        card.appendChild(createDrillRow({
          label: 'Quick Toggles',
          metaText: 'Customized',
          icon: 'toggle',
          onClick: () => pushSubview('quickEdit')
        }).row);
      }
      sec.appendChild(card);
      listEl.appendChild(sec);
    }

    requestAnimationFrame(snapAllPills);
  }

  // === SECTION: Presets & Settings Persistence ===

  // Stored synchronously in localStorage so popup open renders My Setup
  // immediately (unlike barefeedPrePaperMode in chrome.storage.local for content.js).
  const CUSTOM_MODE_SNAPSHOT_KEY = 'bf_custom_mode_snapshot_v1';

  const extractPresetSlice = S.extractPresetSlice;

  function readCustomModeSnapshot() {
    try {
      const raw = localStorage.getItem(CUSTOM_MODE_SNAPSHOT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  function writeCustomModeSnapshot(snap) {
    try { localStorage.setItem(CUSTOM_MODE_SNAPSHOT_KEY, JSON.stringify(snap)); } catch {}
  }

  function buildPresetSummary(key) {
    if (key === 'bare') return 'Full X, zero clutter';
    if (key === 'paper') return 'Distraction-free reading';
    if (key === 'quiet') return 'Ideas without the scoreboard';
    if (key === 'custom') {
      const snap = readCustomModeSnapshot();
      if (!snap) return 'Tweak any setting to save your personal setup';
      return 'Your saved settings · updates automatically as you tweak';
    }
    return 'Your saved settings · updates automatically as you tweak';
  }

  function detectActivePreset() {
    const mode = settings?.activeMode;
    if (mode && ['custom', 'bare', 'paper', 'quiet'].includes(mode)) return mode;
    const baseKeys = S.PRESET_BASE ? Object.keys(S.PRESET_BASE) : [];
    if (!baseKeys.length || !S.PRESETS) return 'bare';
    for (const key of ['bare', 'paper', 'quiet']) {
      const preset = S.PRESETS[key];
      if (preset && baseKeys.every((k) => settings[k] === preset[k])) return key;
    }
    return 'custom';
  }

  function hasTempPresetTweak() {
    const mode = detectActivePreset();
    if (mode !== 'paper' && mode !== 'quiet') return false;
    const preset = S.PRESETS?.[mode];
    const baseKeys = S.PRESET_BASE ? Object.keys(S.PRESET_BASE) : [];
    if (!preset || !baseKeys.length) return false;
    return baseKeys.some((k) => settings[k] !== preset[k]);
  }

  function updatePresetUI() {
    const activePreset = detectActivePreset();
    if (presetPillApi) presetPillApi.setValue(activePreset);
    // Keep a hover/focus subtitle preview alive across settings syncs.
    setPresetDesc(presetPreviewKey || activePreset);
    const nudgeEl = document.getElementById('presetTempNudge');
    if (nudgeEl) {
      nudgeEl.hidden = !hasTempPresetTweak();
    }
  }

  function updateTweakBadge() {
    const n = S.countCustomized(settings, getActiveNavKeySet());
    const tweakBadge = document.getElementById('tweakCountBadge');
    const customBtn = document.getElementById('customizedDrillBtn');
    const customArrow = document.getElementById('customizedDrillArrow');
    if (tweakBadge) {
      tweakBadge.textContent = n === 0 ? 'Default' : String(n);
    }
    if (customBtn) {
      customBtn.disabled = n === 0;
    }
    if (customArrow) {
      customArrow.hidden = n === 0;
    }
    const resetAllCustomizedBtn = document.getElementById('resetAllCustomizedBtn');
    if (resetAllCustomizedBtn) {
      resetAllCustomizedBtn.hidden = n === 0;
    }
  }

  let pendingSaves = 0;
  let lastSaveErrorToastAt = 0;
  // False until saved settings have loaded (see DOMContentLoaded below).
  // Guards every save path against persisting DEFAULT_SETTINGS during the
  // brief startup window, no matter which control was clicked first.
  let settingsReady = false;

  function persistPopupSettings(nextSettings, alreadySanitized = false) {
    if (!settingsReady) return;
    pendingSaves += 1;
    Promise.resolve(S.setSettings(nextSettings, alreadySanitized))
      .catch(() => {
        // setSettings now throws on a failed local write. Surface it (deduped
        // so a burst of failing saves shows one toast, not a stream).
        const now = Date.now();
        if (now - lastSaveErrorToastAt > 3000) {
          lastSaveErrorToastAt = now;
          showFeedback('Could not save settings — storage unavailable');
        }
      })
      .finally(() => {
        pendingSaves = Math.max(0, pendingSaves - 1);
      });
  }

  const META_ONLY_KEYS = new Set(['theme', 'shortcut', 'quickToggles', 'activeMode', 'enabled']);

  function saveSetting(partial, rerender = true, options = {}) {
    if (!settingsReady) return;
    const prevMode = detectActivePreset();
    const touchesFeature = Object.keys(partial).some((k) => !META_ONLY_KEYS.has(k));
    const next = { ...settings, ...partial };
    if (!options.fromPreset && touchesFeature && prevMode === 'bare') {
      next.activeMode = 'custom';
    }
    settings = S.sanitizeSettings(next);
    const nextMode = detectActivePreset();
    if (!options.fromPreset && touchesFeature && (nextMode === 'custom' || prevMode === 'bare')) {
      writeCustomModeSnapshot(extractPresetSlice(settings));
    }
    updateTweakBadge();
    updatePresetUI();
    if (rerender) syncUI();
    else {
      for (const b of activeTabBindings) {
        if (b.type === 'inline-suggest') {
          b.update();
        }
      }
    }
    persistPopupSettings(settings, true);
  }

  // === SECTION: Subview Navigation & About Footer ===

  const SUBVIEW_TITLES = {
    quickEdit: 'Quick Toggles',
    navItems: 'Navigation Items',
    backup: 'Settings',
    shortcuts: 'Keyboard Shortcuts',
    customized: 'Customized Settings',
    backupData: 'Backup & Restore',
    diagnostics: 'Layout Diagnostics'
  };

  let scrolledHeaderRaf = 0;

  function updateScrolledHeaderTitle() {
    if (
      mainViewMode.kind !== 'tabs' ||
      document.body.hasAttribute('data-subview') ||
      document.body.hasAttribute('data-search')
    ) return;
    const scrolledTitle = document.getElementById('headerScrolledTitle');
    const headerEl = document.querySelector('.header');
    const tabBarWrap = document.getElementById('tabBarWrap');
    if (!scrolledTitle || !headerEl || !tabBarWrap) return;
    const tabRect = tabBarWrap.getBoundingClientRect();
    if (tabRect.height === 0) return;
    const isPastTabs = tabRect.bottom <= headerEl.getBoundingClientRect().bottom;
    const tabLabel = TAB_LABELS[activeTab] || activeTab;
    if (scrolledTitle.textContent !== tabLabel) {
      scrolledTitle.textContent = tabLabel;
    }

    const wasScrolled = document.body.hasAttribute('data-scrolled-tab');
    if (isPastTabs && !wasScrolled) document.body.setAttribute('data-scrolled-tab', 'true');
    else if (!isPastTabs && wasScrolled) document.body.removeAttribute('data-scrolled-tab');
  }

  function scheduleScrolledHeaderTitle() {
    if (scrolledHeaderRaf) return;
    scrolledHeaderRaf = requestAnimationFrame(() => {
      scrolledHeaderRaf = 0;
      updateScrolledHeaderTitle();
    });
  }

  const SUBVIEW_IDS = {
    navItems: 'viewNavItems',
    backup: 'viewBackup',
    quickEdit: 'viewQuickEdit',
    shortcuts: 'viewShortcuts',
    customized: 'viewCustomized',
    backupData: 'viewBackupData',
    diagnostics: 'viewDiagnostics'
  };

  /** @type {string[]} */
  let subviewStack = [];
  let onOpenDiagnostics = null;

  function cancelShortcutRecording() {
    if (!recordingShortcut) return;
    recordingShortcut = false;
    const btn = document.getElementById('shortcutRecorder');
    if (btn) {
      btn.classList.remove('recording');
      btn.textContent = S.formatShortcut(settings.shortcut);
    }
  }

  function applySubviewStack() {
    const vp = document.getElementById('viewport');
    const viewMain = document.getElementById('viewMain');
    const backupBtn = document.getElementById('openBackupBtn');
    const headerBackBtn = document.getElementById('headerBackBtn');
    const headerTitle = document.getElementById('headerTitle');

    const top = subviewStack[subviewStack.length - 1] || null;
    const activeSubId = top ? SUBVIEW_IDS[top] : null;
    const underIds = new Set(
      subviewStack.slice(0, -1).map((n) => SUBVIEW_IDS[n]).filter(Boolean)
    );

    if (top !== 'shortcuts') {
      cancelShortcutRecording();
    }

    if (viewMain) viewMain.inert = Boolean(top);
    for (const id of Object.values(SUBVIEW_IDS)) {
      const el = document.getElementById(id);
      if (!el) continue;
      el.inert = id !== activeSubId;
      el.classList.toggle('is-under', underIds.has(id));
    }

    clearTimeout(aboutRectResetTimer);
    aboutRectResetTimer = 0;

    if (top) {
      if (top === 'quickEdit' && !quickEditRendered) {
        quickEditRendered = true;
        renderQuickEditView();
      } else if (top === 'backup') {
        if (!aboutFooterInitialized) {
          aboutFooterInitialized = true;
          const aboutApi = initAboutFooter({ prefersReducedMotion });
          redrawAboutAscii = aboutApi.redrawAscii;
          resetAboutFooterRects = aboutApi.resetRects;
        }
        resetAboutFooterRects?.();
        aboutRectResetTimer = setTimeout(() => {
          aboutRectResetTimer = 0;
          resetAboutFooterRects?.();
        }, 320);
      } else if (top === 'customized') {
        renderCustomizedView();
      } else if (top === 'navItems') {
        renderNavItemsDrilldown();
      } else if (top === 'diagnostics') {
        onOpenDiagnostics?.();
      }

      vp.setAttribute('data-subview', top);
      document.body.setAttribute('data-subview', top);
      document.body.removeAttribute('data-scrolled-tab');
      if (backupBtn) backupBtn.setAttribute('data-active', String(subviewStack.includes('backup')));
      if (headerBackBtn) headerBackBtn.hidden = false;
      if (headerTitle) headerTitle.textContent = SUBVIEW_TITLES[top] || 'Barefeed';
      requestAnimationFrame(snapAllPills);
    } else {
      vp.removeAttribute('data-subview');
      document.body.removeAttribute('data-subview');
      if (backupBtn) backupBtn.removeAttribute('data-active');
      if (headerBackBtn) headerBackBtn.hidden = true;
      if (headerTitle) headerTitle.textContent = 'Barefeed';
      updateScrolledHeaderTitle();
      requestAnimationFrame(snapAllPills);
    }
  }

  function pushSubview(name) {
    if (!name || !SUBVIEW_IDS[name]) return;
    const idx = subviewStack.indexOf(name);
    if (idx !== -1) {
      if (idx === subviewStack.length - 1) return;
      subviewStack = subviewStack.slice(0, idx + 1);
    } else {
      subviewStack.push(name);
    }
    applySubviewStack();
  }

  function popSubview() {
    if (!subviewStack.length) return false;
    subviewStack.pop();
    applySubviewStack();
    return true;
  }

  function clearSubviews() {
    if (!subviewStack.length) return;
    subviewStack = [];
    applySubviewStack();
  }

  // === SECTION: Static Controls & Event Listeners ===

  // Focus rings show only during keyboard navigation (see the .bf-kbd
  // rules in popup.css): Tab and arrow keys switch keyboard mode on, any
  // pointer press switches it back off. Arrow keys inside a text field
  // only move the caret, so they do not switch it on.
  function setKeyboardMode(on) {
    document.documentElement.classList.toggle('bf-kbd', on);
  }

  function initStaticControls() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        setKeyboardMode(true);
        return;
      }
      const tag = document.activeElement?.tagName;
      const inTextField = tag === 'INPUT' || tag === 'TEXTAREA';
      if (!inTextField && (e.key.startsWith('Arrow') || e.key === 'Enter' || e.key === ' ')) {
        setKeyboardMode(true);
      }
    }, true);
    document.addEventListener('pointerdown', () => setKeyboardMode(false), true);

    const masterMount = document.getElementById('masterToggleMount');
    if (masterMount) {
      const powerBtn = document.createElement('button');
      powerBtn.className = 'icon-btn power-btn';
      powerBtn.type = 'button';
      powerBtn.setAttribute('aria-label', 'Enable Barefeed');
      powerBtn.title = 'Enable Barefeed';
      replaceSvgContent(powerBtn, '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"></path><line x1="12" y1="2" x2="12" y2="12"></line></svg>');
      const setPowerState = (checked) => {
        powerBtn.setAttribute('aria-pressed', String(Boolean(checked)));
        powerBtn.setAttribute('data-active', String(Boolean(checked)));
      };
      setPowerState(settings.enabled);
      powerBtn.addEventListener('click', () => {
        const next = !settings.enabled;
        setPowerState(next);
        saveSetting({ enabled: next });
      });
      masterToggleApi = { element: powerBtn, setChecked: setPowerState };
      masterMount.appendChild(powerBtn);
    }

    const viewMain = document.getElementById('viewMain');
    if (viewMain) {
      viewMain.addEventListener('scroll', scheduleScrolledHeaderTitle, { passive: true });
    }

    const versionEl = document.getElementById('settingsVersion');
    if (versionEl) {
      const ver = api?.runtime?.getManifest?.()?.version;
      if (ver) {
        versionEl.textContent = `v${ver}`;
      } else {
        versionEl.textContent = '';
        fetch('./manifest.json')
          .then((r) => (r.ok ? r.json() : null))
          .then((m) => {
            if (m?.version) versionEl.textContent = `v${m.version}`;
          })
          .catch(() => {});
      }
    }

    const brandMark = document.getElementById('brandMark');
    if (brandMark) {
      brandWatcher = createEyeWatcher({
        root: brandMark,
        isActive: () => !document.body.hasAttribute('data-subview')
          && !document.body.hasAttribute('data-search')
          && !document.body.hasAttribute('data-scrolled-tab'),
        pausedSquint: true,
        prefersReducedMotion
      });

      brandMark.addEventListener('click', () => {
        brandWatcher?.pokeBlink();
      });
    }

    const tabMount = document.getElementById('tabBarWrap');
    if (tabMount) {
      mainTabPillApi = createBeuiTabs({
        label: 'Settings sections',
        options: [
          { value: 'cockpit', label: 'Dashboard', icon: 'cockpit', iconOnly: true },
          { value: 'feed', label: 'Feed' },
          { value: 'clutter', label: 'Clutter' },
          { value: 'sidebar', label: 'Sidebar' }
        ],
        value: activeTab,
        variant: 'pill',
        fullWidth: true,
        registerDynamic: false,
        onChange: (nextTab) => {
          const prevIdx = TAB_ORDER.indexOf(activeTab);
          const nextIdx = TAB_ORDER.indexOf(nextTab);
          const dir = nextIdx === prevIdx ? 0 : (nextIdx > prevIdx ? 1 : -1);
          activeTab = nextTab;
          try { localStorage.setItem(S.ACTIVE_TAB_KEY, activeTab); } catch {}
          updateScrolledHeaderTitle();
          renderActiveTab(dir);
        }
      });
      tabMount.appendChild(mainTabPillApi.element);
    }

    const presetMount = document.getElementById('presetPillMount');
    if (presetMount) {
      const presetLabels = {
        custom: 'My Setup active',
        bare: 'Bare active',
        paper: 'Paper active',
        quiet: 'Quiet active'
      };
      presetPillApi = createBeuiTabs({
        label: 'Modes',
        options: [
          { value: 'custom', label: 'My Setup' },
          { value: 'bare', label: 'Bare', dividerBefore: true },
          { value: 'paper', label: 'Paper' },
          { value: 'quiet', label: 'Quiet' }
        ],
        value: detectActivePreset(),
        variant: 'segment',
        fullWidth: true,
        allowUnselected: false,
        registerDynamic: false,
        onChange: (key) => {
          clearModePreview();
          if (!key) return;
          if (key === 'custom') {
            const customSnap = readCustomModeSnapshot();
            if (!customSnap) {
              saveSetting({ activeMode: 'custom' }, false, { fromPreset: true });
              renderQuickToggles();
              return;
            }
            const prevSnap = { ...extractPresetSlice(settings), activeMode: detectActivePreset() };
            saveSetting({ ...customSnap, activeMode: 'custom' }, false, { fromPreset: true });
            renderQuickToggles();
            showFeedback(presetLabels.custom, {
              actionLabel: 'Undo',
              onAction: () => {
                saveSetting(prevSnap, false, { fromPreset: true });
                renderQuickToggles();
                showFeedback('Restored previous setup');
              }
            });
            return;
          }
          if (!S.PRESETS?.[key]) return;
          const prevSnap = { ...extractPresetSlice(settings), activeMode: detectActivePreset() };
          saveSetting({ ...S.PRESETS[key], activeMode: key }, false, { fromPreset: true });
          renderQuickToggles();
          showFeedback(presetLabels[key] || 'Mode active', {
            actionLabel: 'Undo',
            onAction: () => {
              saveSetting(prevSnap, false, { fromPreset: true });
              renderQuickToggles();
              showFeedback('Restored previous setup');
            }
          });
        }
      });

      presetPillApi.element.querySelectorAll('.beui-tab').forEach((btn) => {
        btn.addEventListener('mouseenter', () => {
          const mode = btn.dataset.val;
          if (!mode) return;
          showPresetPreviewDesc(mode);
          clearTimeout(previewHoverTimer);
          previewHoverTimer = setTimeout(() => {
            sendPreviewMessage({
              type: 'BF_PREVIEW_MODE',
              mode,
              customSnapshot: mode === 'custom' ? readCustomModeSnapshot() : undefined
            });
          }, 120);
        });
        btn.addEventListener('focus', () => {
          showPresetPreviewDesc(btn.dataset.val);
        });
      });
      presetPillApi.element.addEventListener('mouseleave', clearModePreview);
      presetPillApi.element.addEventListener('focusout', (e) => {
        if (!presetPillApi.element.contains(e.relatedTarget)) restorePresetDesc();
      });
      presetMount.appendChild(presetPillApi.element);
    }

    const cheatsheetMount = document.getElementById('shortcutCheatsheet');
    if (cheatsheetMount) {
      const builtIns = [
        { kbd: '/', desc: 'Focus X search' },
        { kbd: isMac ? '⌥ P' : 'Alt + P', desc: 'Toggle Paper Mode' },
        { kbd: isMac ? '⌥ ⇧ Z' : 'Alt + Shift + Z', desc: 'Toggle Zen Mode' },
        { kbd: 'Esc', desc: 'Reset photo zoom' }
      ];
      for (const item of builtIns) {
        const row = document.createElement('div');
        row.className = 'shortcut-cheat-row';
        const kbd = document.createElement('kbd');
        kbd.className = 'shortcut-cheat-kbd';
        kbd.textContent = item.kbd;
        const desc = document.createElement('span');
        desc.textContent = item.desc;
        row.append(kbd, desc);
        cheatsheetMount.appendChild(row);
      }
    }

    const themeMount = document.getElementById('themePillMount');
    if (themeMount) {
      themePillApi = createBeuiTabs({
        label: 'Popup Theme',
        options: [
          { value: 'auto', label: 'Auto' },
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' }
        ],
        value: settings.theme,
        variant: 'segment',
        registerDynamic: false,
        onChange: (nextTheme) => saveSetting({ theme: nextTheme })
      });
      themeMount.appendChild(themePillApi.element);
    }
  }

  function setupListeners() {
    document.addEventListener('click', (e) => {
      if (e.target instanceof Element && e.target.closest('.bf-dropdown-wrap')) return;
      document.querySelectorAll('.bf-dropdown-wrap.is-open').forEach((wrap) => {
        wrap.classList.remove('is-open');
        const trig = wrap.querySelector('.bf-dropdown-pill');
        if (trig) trig.setAttribute('aria-expanded', 'false');
      });
    });

    document.getElementById('presetResetBtn')?.addEventListener('click', () => {
      const mode = detectActivePreset();
      if ((mode !== 'paper' && mode !== 'quiet') || !S.PRESETS?.[mode]) return;
      saveSetting({ ...S.PRESETS[mode], activeMode: mode }, true, { fromPreset: true });
      const label = mode === 'paper' ? 'Paper' : 'Quiet';
      showFeedback(`Reset to ${label}`);
    });

    document.getElementById('shortcutsDrillBtn')?.addEventListener('click', () => {
      pushSubview('shortcuts');
    });

    document.getElementById('customizedDrillBtn')?.addEventListener('click', () => {
      if (S.countCustomized(settings, getActiveNavKeySet()) > 0) {
        pushSubview('customized');
      }
    });

    document.getElementById('backupDataDrillBtn')?.addEventListener('click', () => {
      pushSubview('backupData');
    });

    document.getElementById('diagnosticsDrillBtn')?.addEventListener('click', () => pushSubview('diagnostics'));

    document.getElementById('communityGithubBtn')?.addEventListener('click', () => {
      openExternalLink(LINKS.github, 'GitHub');
    });
    document.getElementById('communityFeedbackXBtn')?.addEventListener('click', () => {
      openExternalLink(LINKS.xProfile, 'Feedback on X');
    });
    document.getElementById('communityShareXBtn')?.addEventListener('click', () => {
      openShareOnX();
    });
    document.getElementById('communityRateBtn')?.addEventListener('click', () => {
      openExternalLink(LINKS.chromeWebStore, 'Chrome Web Store');
    });
    document.getElementById('communityCoffeeBtn')?.addEventListener('click', () => {
      openExternalLink(LINKS.buyMeACoffee, 'Buy Me a Coffee');
    });

    document.getElementById('aboutAuthorLink')?.addEventListener('click', (e) => {
      e.stopPropagation();
      openExternalLink(LINKS.xProfile, '@pranavlalpuria');
    });
    document.getElementById('aboutChangelogLink')?.addEventListener('click', (e) => {
      e.stopPropagation();
      openExternalLink(LINKS.changelog, 'Changelog');
    });
    document.getElementById('aboutPrivacyLink')?.addEventListener('click', (e) => {
      e.stopPropagation();
      openExternalLink(LINKS.privacy, 'Privacy');
    });

    const pausedPill = document.getElementById('pausedPill');
    if (pausedPill) {
      pausedPill.addEventListener('click', () => {
        saveSetting({ enabled: true });
      });
    }

    document.getElementById('openXLink').addEventListener('click', () => {
      if (api?.tabs?.create) api.tabs.create({ url: 'https://x.com/home' });
      else window.open('https://x.com/home', '_blank');
    });

    document.getElementById('editQuickBtn').addEventListener('click', () => {
      pushSubview('quickEdit');
    });

    document.getElementById('resetQuickBtn').addEventListener('click', () => {
      const prevQuick = [...(settings.quickToggles || [])];
      saveSetting({ quickToggles: [...S.DEFAULT_QUICK_TOGGLES] });
      showFeedback('Quick toggles reset', {
        actionLabel: 'Undo',
        onAction: () => {
          saveSetting({ quickToggles: prevQuick });
          showFeedback('Previous quick toggles restored');
        }
      });
    });

    document.getElementById('openBackupBtn').addEventListener('click', () => {
      if (subviewStack.length && subviewStack[0] === 'backup') {
        clearSubviews();
      } else {
        clearSubviews();
        pushSubview('backup');
      }
    });

    document.querySelectorAll('[data-back]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (document.body.hasAttribute('data-search')) return;
        popSubview();
      });
    });

    const searchToggle = document.getElementById('searchToggleBtn');
    if (searchToggle) {
      searchToggle.title = isMac ? 'Search (⌘F or /)' : 'Search (Ctrl+F or /)';
    }
    const searchDrawer = document.getElementById('searchDrawer');
    const searchInput = document.getElementById('searchInput');
    const searchClear = document.getElementById('searchClear');
    let searchDebounceTimer = 0;

    function openSearch(fromKeyboard = false) {
      if (fromKeyboard) setKeyboardMode(true);
      clearSubviews();
      document.body.removeAttribute('data-scrolled-tab');
      document.body.setAttribute('data-search', 'open');
      searchDrawer.inert = false;
      searchDrawer.classList.add('open');
      searchToggle.setAttribute('aria-expanded', 'true');
      void searchDrawer.offsetHeight;
      searchInput.focus();
    }

    function closeSearch() {
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = 0;
      document.body.removeAttribute('data-search');
      searchDrawer.classList.remove('open');
      searchDrawer.inert = true;
      searchToggle.setAttribute('aria-expanded', 'false');
      searchInput.value = '';
      searchClear.classList.remove('visible');
      renderGlobalSearch('');
      updateScrolledHeaderTitle();
    }
    closeSearchDrawer = closeSearch;

    const searchCloseBtn = document.getElementById('searchCloseBtn');
    if (searchCloseBtn) {
      searchCloseBtn.addEventListener('click', () => {
        const keyboardMode = document.documentElement.classList.contains('bf-kbd');
        closeSearch();
        if (keyboardMode) searchToggle.focus();
      });
    }

    searchToggle.addEventListener('click', () => {
      if (searchDrawer.classList.contains('open')) closeSearch();
      else openSearch();
    });

    searchInput.addEventListener('input', () => {
      searchClear.classList.toggle('visible', searchInput.value.length > 0);
      clearTimeout(searchDebounceTimer);
      if (searchInput.value.trim() === '') {
        searchDebounceTimer = 0;
        renderGlobalSearch('');
      } else {
        const val = searchInput.value;
        searchDebounceTimer = setTimeout(() => {
          searchDebounceTimer = 0;
          renderGlobalSearch(val);
        }, 90);
      }
    });

    searchClear.addEventListener('click', () => {
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = 0;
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
          showFeedback(isMac ? 'Include ⌥, ⌘, or ⌃ in shortcut' : 'Include Alt or Ctrl in shortcut');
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
        openSearch(true);
        return;
      }
      if (e.key === '/' && !inInput) {
        e.preventDefault();
        openSearch(true);
        return;
      }
      if (e.key === 'Escape') {
        const openDropdown = document.querySelector('.bf-dropdown-wrap.is-open');
        if (openDropdown) {
          e.preventDefault();
          openDropdown.classList.remove('is-open');
          const trigger = openDropdown.querySelector('.bf-dropdown-pill, #navMoreBtn, [aria-expanded="true"]');
          if (trigger) {
            trigger.setAttribute('aria-expanded', 'false');
            setKeyboardMode(true);
            trigger.focus();
          }
          return;
        }
        if (subviewStack.length > 0) {
          e.preventDefault();
          popSubview();
        } else if (searchDrawer.classList.contains('open')) {
          e.preventDefault();
          setKeyboardMode(true);
          closeSearch();
          searchToggle.focus();
        } else if (mainViewMode.kind !== 'tabs') {
          e.preventDefault();
          setMainViewMode({ kind: 'tabs' });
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

    const navMoreWrap = document.getElementById('navMoreWrap');
    const navMoreBtn = document.getElementById('navMoreBtn');
    const closeNavMore = () => {
      if (!navMoreWrap || !navMoreBtn) return;
      navMoreWrap.classList.remove('is-open');
      navMoreBtn.setAttribute('aria-expanded', 'false');
    };
    if (navMoreWrap && navMoreBtn) {
      navMoreBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const nextOpen = !navMoreWrap.classList.contains('is-open');
        navMoreWrap.classList.toggle('is-open', nextOpen);
        navMoreBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
      });
      document.addEventListener('pointerdown', (e) => {
        if (navMoreWrap.classList.contains('is-open') && !navMoreWrap.contains(e.target)) {
          closeNavMore();
        }
      });
    }

    document.getElementById('showAllNavBtn').addEventListener('click', () => {
      closeNavMore();
      const nextMap = {};
      for (const k of Object.keys(S.DEFAULT_HIDDEN_NAV)) nextMap[k] = false;
      for (const item of getActiveNavItems()) nextMap[item.key] = false;
      saveSetting({ hiddenNavKeys: nextMap });
      showFeedback('All sidebar items visible');
    });

    document.getElementById('resetNavBtn').addEventListener('click', () => {
      closeNavMore();
      const prevNav = { ...(settings.hiddenNavKeys || {}) };
      saveSetting({ hiddenNavKeys: { ...S.DEFAULT_HIDDEN_NAV } });
      showFeedback('Sidebar defaults restored', {
        actionLabel: 'Undo',
        onAction: () => {
          saveSetting({ hiddenNavKeys: prevNav });
          showFeedback('Sidebar items restored');
        }
      });
    });

    document.getElementById('resetNavOrderBtn').addEventListener('click', () => {
      closeNavMore();
      const prevOrder = Array.isArray(settings.navOrder) ? [...settings.navOrder] : [];
      if (!prevOrder.length) return;
      saveSetting({ navOrder: [] });
      showFeedback('Navigation order reset', {
        actionLabel: 'Undo',
        onAction: () => {
          saveSetting({ navOrder: prevOrder });
          showFeedback('Navigation order restored');
        }
      });
    });

    const toolsApi = globalThis.BarefeedPopupTools?.setupBackupAndDiagnostics({
      getSettings: () => settings,
      applyImportedSettings: (nextClean) => {
        settings = nextClean;
        if (nextClean.activeMode === 'custom') {
          writeCustomModeSnapshot(S.extractPresetSlice(nextClean));
        }
        persistPopupSettings(settings, true);
        syncUI();
      },
      getDetectedNav: () => detectedNav,
      getDetectedSidebar: () => detectedSidebar,
      getActiveNavKeySet,
      showFeedback
    });
    onOpenDiagnostics = () => {
      toolsApi?.populateDiagPreview();
    };

    const resetAllSettingsWithUndo = () => {
      const prevSettings = typeof structuredClone === 'function'
        ? structuredClone(settings)
        : JSON.parse(JSON.stringify(settings));
      const prevSnapshot = (() => {
        try { return localStorage.getItem(CUSTOM_MODE_SNAPSHOT_KEY); } catch { return null; }
      })();
      // Reset to Defaults also forgets the saved My Setup snapshot, or the
      // custom-mode pill keeps restoring the pre-reset setup afterwards.
      try { localStorage.removeItem(CUSTOM_MODE_SNAPSHOT_KEY); } catch {}
      S.setPrePaperMode?.(null).catch(() => {});
      clearAllTipDismissals();
      settings = S.sanitizeSettings(null);
      persistPopupSettings(settings, true);
      syncUI();
      showFeedback('Restored defaults', {
        actionLabel: 'Undo',
        onAction: () => {
          if (prevSnapshot !== null) {
            try { localStorage.setItem(CUSTOM_MODE_SNAPSHOT_KEY, prevSnapshot); } catch {}
          }
          settings = S.sanitizeSettings(prevSettings);
          persistPopupSettings(settings, true);
          syncUI();
          showFeedback('Previous settings restored');
        }
      });
    };

    document.getElementById('resetAllCustomizedBtn')?.addEventListener('click', resetAllSettingsWithUndo);

    const resetBtn = document.getElementById('resetBtn');
    resetBtn.addEventListener('click', () => {
      if (!resetBtn.classList.contains('confirming')) {
        resetBtn.classList.add('confirming');
        resetBtn.textContent = 'Confirm Reset?';
        clearTimeout(resetConfirmTimer);
        resetConfirmTimer = setTimeout(() => {
          resetBtn.classList.remove('confirming');
          resetBtn.textContent = 'Reset to Defaults';
        }, 3000);
        return;
      }
      clearTimeout(resetConfirmTimer);
      resetBtn.classList.remove('confirming');
      resetBtn.textContent = 'Reset to Defaults';
      resetAllSettingsWithUndo();
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    try {
      const savedTab = localStorage.getItem(S.ACTIVE_TAB_KEY);
      if (S.VALID_TABS.includes(savedTab)) activeTab = savedTab;
      else activeTab = S.DEFAULT_TAB;
    } catch {}

    let loadedNotice;
    try {
      // Load saved state BEFORE wiring any control that can save. Wiring
      // first would let an early click persist DEFAULT_SETTINGS plus that
      // one change and silently wipe the user's saved preferences.
      const [loadedSettings, loadedNav, loadedSidebar, noticeValue] = await Promise.all([
        S.getSettings(),
        S.getDetectedNav(),
        S.getDetectedSidebar(),
        S.getNewNavNotice()
      ]);
      loadedNotice = noticeValue;
      settings = loadedSettings;
      detectedNav = loadedNav;
      detectedSidebar = loadedSidebar;
      settingsReady = true;

      initStaticControls();
      setupListeners();
      applySubviewStack();
      detectCurrentTab();
      renderUI();
    } catch {
      // Startup failed (e.g. a storage or manifest read threw). Never leave a
      // silently dead popup: if real settings loaded, still render them;
      // otherwise show a persistent note and leave controls unwired so no
      // default-overwrite can happen from this state.
      if (settingsReady) {
        try { renderUI(); } catch {}
      } else {
        const note = document.createElement('div');
        note.className = 'empty-note';
        note.textContent = 'Could not load saved settings. Reopen Barefeed to try again.';
        document.getElementById('viewMain')?.prepend(note);
      }
      showFeedback('Could not load saved settings — reopen Barefeed to try again');
      return;
    }

    const noticeEl = document.getElementById('newNavNotice');
    const noticeIconEl = document.getElementById('newNavNoticeIcon');
    const noticeTitleEl = document.getElementById('newNavNoticeTitle');
    const hideNoticeBtn = document.getElementById('hideNewNavBtn');
    const dismissNoticeBtn = document.getElementById('dismissNewNavBtn');
    if (noticeEl && loadedNotice?.items?.length) {
      const seenCount = Number(loadedNotice.seenCount || 0);
      if (seenCount >= 3) {
        S.setNewNavNotice(null);
      } else {
        S.setNewNavNotice({ ...loadedNotice, seenCount: seenCount + 1 });
        const first = loadedNotice.items[0];
        if (noticeIconEl) noticeIconEl.replaceChildren(createSvg(first.icon, first.key));
        noticeTitleEl.textContent = loadedNotice.items.length === 1
          ? `New in X sidebar: "${first.label}"`
          : `New in X sidebar: ${loadedNotice.items.length} items`;
        noticeEl.hidden = false;
        hideNoticeBtn.onclick = () => {
          const nextHidden = { ...settings.hiddenNavKeys };
          for (const item of loadedNotice.items) nextHidden[item.key] = true;
          saveSetting({ hiddenNavKeys: nextHidden });
          S.setNewNavNotice(null);
          noticeEl.hidden = true;
          showFeedback('Hidden from sidebar');
        };
        dismissNoticeBtn.onclick = () => {
          S.setNewNavNotice(null);
          noticeEl.hidden = true;
        };
      }
    }

    S.onSettingsChanged((next) => {
      if (pendingSaves > 0) return false;
      if (JSON.stringify(next) === JSON.stringify(settings)) return true;
      settings = next;
      if (!isSweepingSlider) syncUI();
      return true;
    });

    if (api?.storage?.onChanged) {
      api.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== 'local') return;
        const searchInput = document.getElementById('searchInput');
        const activeQuery = searchInput?.value?.trim() || '';
        if (changes[S.DETECTED_NAV_KEY]) {
          detectedNav = changes[S.DETECTED_NAV_KEY].newValue || null;
          if (subviewStack.includes('navItems')) renderNavItemsDrilldown();
          if (activeTab === 'sidebar') syncActiveTabControls();
          if (activeQuery) renderGlobalSearch(searchInput.value);
        }
        if (changes[S.DETECTED_SIDEBAR_KEY]) {
          detectedSidebar = changes[S.DETECTED_SIDEBAR_KEY].newValue || null;
          if (activeTab === 'sidebar' && mainViewMode.kind === 'tabs') renderActiveTab();
          if (activeQuery) renderGlobalSearch(searchInput.value);
        }
      });
    }
  });
})();
