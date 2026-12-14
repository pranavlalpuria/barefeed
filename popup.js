/* ============================================================================
   Barefeed — popup.js
   Monochrome Apple HIG popup with pointer-scrub toggles (.bf-toggle),
   sliding pill pickers (.bf-pill-group), wave-wake bar sliders (.wks),
   left-side icons on every feature row, editable 2x2 Quick Toggles, and
   auto/light/dark theme sync.
   ============================================================================ */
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

  const SESSION_MODE_OVERRIDE_KEY = 'bf_session_mode_override_v1';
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

  function getEffectiveSessionMode() {
    if (settings.sessionMode === 'none') {
      try {
        const legacy = localStorage.getItem(SESSION_MODE_OVERRIDE_KEY);
        if (legacy === 'balanced' || legacy === 'bare') return 'bare';
      } catch {}
    }
    return S.migrateModeName ? S.migrateModeName(settings.sessionMode) : settings.sessionMode;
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

  const FEATURE_ICONS = Object.freeze({
    width: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12H3"/><path d="m17 8 4 4-4 4"/><path d="m7 8-4 4 4 4"/></svg>',
    sidebar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/></svg>',
    tabs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/><path d="M12 4v5"/></svg>',
    zen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/></svg>',
    font: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V4h16v3"/><path d="M12 4v16"/><path d="M8 20h8"/></svg>',
    plainText: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16"/><path d="M4 12h12"/><path d="M4 18h8"/></svg>',
    imageEdit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>',
    fontSize: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19 8 5l5 14"/><path d="M4.8 14.5h6.4"/><path d="M15 19l3-8 3 8"/><path d="M16 16.5h4"/></svg>',
    postBorders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M3 18h18"/></svg>',
    railBorders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4v16"/><path d="M18 4v16"/></svg>',
    following: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><polyline points="17 11 19 13 23 9"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    directLink: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>',
    ads: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/></svg>',
    upgrade: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    metrics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>',
    followers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    verifiedBadge: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m9 12 2 2 4-4"/></svg>',
    companyBadge: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/></svg>',
    topics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h16"/><path d="M4 15h16"/><path d="M10 3 8 21"/><path d="M16 3l-2 18"/></svg>',
    discover: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>',
    repost: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>',
    composer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    newPill: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>',
    /* X.com native Grok mark */
    grokSpark: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9.27 15.29l7.978-5.897c.391-.29.95-.177 1.137.272.98 2.369.542 5.215-1.41 7.169-1.951 1.954-4.667 2.382-7.149 1.406l-2.711 1.257c3.889 2.661 8.611 2.003 11.562-.953 2.341-2.344 3.066-5.539 2.388-8.42l.006.007c-.983-4.232.242-5.924 2.75-9.383.06-.082.12-.164.179-.248l-3.301 3.305v-.01L9.267 15.292M7.623 16.723c-2.792-2.67-2.31-6.801.071-9.184 1.761-1.763 4.647-2.483 7.166-1.425l2.705-1.25a7.808 7.808 0 0 0-1.829-1A8.975 8.975 0 0 0 5.984 5.83c-2.533 2.536-3.33 6.436-1.962 9.764 1.022 2.487-.653 4.246-2.34 6.022-.599.63-1.199 1.259-1.682 1.925l7.62-6.815"/></svg>',
    spaces: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/></svg>',
    expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 3 6 6"/><path d="m9 21-6-6"/><path d="M21 3v6h-6"/><path d="M3 21v-6h6"/><path d="M21 3 14 10"/><path d="M3 21 10 14"/></svg>',
    hoverActions: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
    badgeDot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><circle cx="18" cy="5" r="2.5"/></svg>',
    tabTitle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 5H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5"/><path d="M3 10h12"/><circle cx="18.5" cy="6.5" r="2.5"/></svg>',
    labels: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>',
    spacing: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h14"/><path d="M5 20h14"/><path d="M12 7.5v9"/><path d="m9.5 10 2.5-2.5L14.5 10"/><path d="m9.5 14 2.5 2.5 2.5-2.5"/></svg>',
    centerVert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h18"/><path d="m8 7 4-4 4 4"/><path d="m8 17 4 4 4-4"/></svg>',
    navList: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>',
    moreMenu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="7.5" cy="12" r="1.25" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none"/><circle cx="16.5" cy="12" r="1.25" fill="currentColor" stroke="none"/></svg>',
    /* X.com native brand mark */
    xLogo: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.742 21.75l-7.563-11.179 7.056-8.321h-2.456l-5.691 6.714-4.54-6.714H2.359l7.29 10.776L2.25 21.75h2.456l6.035-7.118 4.818 7.118h6.191-.008zM7.739 3.818L18.81 20.182h-2.447L5.29 3.818h2.447z"/></svg>',
    postBtn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    account: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"/><path d="m20.5 20.5-4.2-4.2"/></svg>',
    /* X.com native Grok drawer icon */
    grokDrawer: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9.27 15.29l7.978-5.897c.391-.29.95-.177 1.137.272.98 2.369.542 5.215-1.41 7.169-1.951 1.954-4.667 2.382-7.149 1.406l-2.711 1.257c3.889 2.661 8.611 2.003 11.562-.953 2.341-2.344 3.066-5.539 2.388-8.42l.006.007c-.983-4.232.242-5.924 2.75-9.383.06-.082.12-.164.179-.248l-3.301 3.305v-.01L9.267 15.292M7.623 16.723c-2.792-2.67-2.31-6.801.071-9.184 1.761-1.763 4.647-2.483 7.166-1.425l2.705-1.25a7.808 7.808 0 0 0-1.829-1A8.975 8.975 0 0 0 5.984 5.83c-2.533 2.536-3.33 6.436-1.962 9.764 1.022 2.487-.653 4.246-2.34 6.022-.599.63-1.199 1.259-1.682 1.925l7.62-6.815"/></svg>',
    /* X.com native Chat / Direct Messages speech bubble icon */
    chatDrawer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
    toggle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="10" rx="5"/><circle cx="16" cy="12" r="2.5"/></svg>',
    timeline: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="6" rx="1.5"/><rect x="4" y="14" width="16" height="6" rx="1.5"/></svg>',
    navigation: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    sensitiveMedia: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>',
    imageZoom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"/><line x1="20.5" y1="20.5" x2="16.5" y2="16.5"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>',
    cockpit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>'
  });

  const QUICK_OPTION_MAP = new Map(S.QUICK_TOGGLE_OPTIONS.map((o) => [o.key, o]));

  const FALLBACK_ICONS = {
    home: 'M12 1.696L.622 8.807l1.06 1.696L3 9.679V19.5C3 20.881 4.119 22 5.5 22h13c1.381 0 2.5-1.119 2.5-2.5V9.679l1.318.824 1.06-1.696L12 1.696z',
    explore: 'M10.25 3.75c-3.59 0-6.5 2.91-6.5 6.5s2.91 6.5 6.5 6.5c1.795 0 3.419-.726 4.596-1.904l4.781 4.781-1.414 1.414-4.781-4.781c-1.447 1.142-3.276 1.824-5.262 1.824-4.694 0-8.5-3.806-8.5-8.5s3.806-8.5 8.5-8.5 8.5 3.806 8.5 8.5c0 1.986-.682 3.815-1.824 5.262z',
    history: 'M18.5 7c0-.72 0-1.2-.03-1.56a2 2 0 0 0-.13-.62 1.5 1.5 0 0 0-.66-.66c-.1-.05-.26-.1-.62-.13S16.22 4 15.5 4h-7c-.72 0-1.2 0-1.56.03s-.52.08-.62.13a1.5 1.5 0 0 0-.66.66c-.05.1-.1.26-.13.62-.03.37-.03.84-.03 1.56v11.33l6.5-3.46 6.5 3.46zm2 14.67L12 17.13l-8.5 4.54V7q-.01-1.03.04-1.72c.04-.48.12-.94.34-1.37a3.5 3.5 0 0 1 1.53-1.53c.43-.22.89-.3 1.37-.34q.7-.05 1.72-.04h7q1.02-.01 1.72.04c.48.04.94.12 1.37.34.66.34 1.2.87 1.53 1.53.22.43.3.89.34 1.37q.05.7.04 1.72z',
    generic: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12zm0 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z'
  };
  const SAFE_SVG_TAGS = new Set(['path', 'circle', 'rect', 'polygon', 'polyline', 'line', 'ellipse']);

  const TAB_ORDER = ['cockpit', 'feed', 'clutter', 'sidebar'];
  const TAB_LABELS = Object.freeze({
    cockpit: 'Dashboard',
    feed: 'Feed',
    clutter: 'Clutter',
    sidebar: 'Sidebar'
  });

  let settings = S.sanitizeSettings(null);
  let sessionState = S.sanitizeSessionState(null);
  let sessionTickTimer = 0;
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
  let mainTabPillApi = null;
  let themePillApi = null;
  let presetPillApi = null;
  let sessionModeCtrl = null;
  const pillGroupApis = [];

  function clearDynamicPillGroups() {
    for (const item of pillGroupApis) {
      item.destroy?.();
    }
    pillGroupApis.length = 0;
  }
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
  let quickEditBindings = [];
  let navItemBindings = [];

  const mediaDark = window.matchMedia('(prefers-color-scheme: dark)');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReducedMotion = () => Boolean(reducedMotionQuery?.matches);

  // Bencho Watcher eye motion in vanilla JS: one spring turns a point on a
  // sphere and both eyes read off it, so the far eye shrinks as it turns away.
  function createEyeWatcher({ root, frameEl = null, isActive = null, pausedSquint = false } = {}) {
    const eyeGroups = root ? Array.from(root.querySelectorAll('.bf-eye')) : [];
    const rects = eyeGroups.map((g) => g.querySelector('.bf-eye-rect'));
    if (eyeGroups.length !== 2 || rects.some((r) => !r)) return null;

    const R = 50;
    const GAP = 0.19;
    const TILT = 64;
    const FOLLOW = 60;
    const BOUNCE = 30;
    const eyeScale = 1.55;
    const eye = { w: 9 * eyeScale, h: 15 * eyeScale * 1.08, r: 4.5 * eyeScale };
    const gap = GAP * Math.max(1, eyeScale * 0.8);
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

    const t = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
    let raf = 0;
    let prev = 0;
    let seen = false;
    let blinkStart = -1e9;
    let blinkTimer = 0;
    let frameRect = null;
    let centreX = 0;
    let centreY = 0;

    const lidAt = (start, now) => {
      const since = now - start;
      return since >= 0 && since < 160 ? 1 - 0.9 * Math.sin((since / 160) * Math.PI) : 1;
    };

    function draw(now) {
      const as = (v) => Math.asin(clamp(v, -0.92, 0.92));
      const yaw = as(t.x);
      const pitch = -as(t.y);
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const tilt = TILT * t.x * t.y;
      let lid = lidAt(blinkStart, now);
      if (pausedSquint && document.body.dataset.paused === 'true') lid = 0.56;
      [-gap, gap].forEach((x0, i) => {
        const g = eyeGroups[i];
        const rect = rects[i];
        const z0 = Math.sqrt(1 - x0 * x0);
        const x1 = x0 * cy + z0 * sy;
        const z1 = -x0 * sy + z0 * cy;
        const y2 = -z1 * sp;
        const z2 = z1 * cp;
        const near = clamp(z2, 0, 1);
        const k = 0.45 + 0.55 * near;
        const sx = k * (0.7 + 0.3 * near);
        const w = eye.w * sx;
        const h = Math.max(0.6, eye.h * k * lid);
        rect.setAttribute('x', (-w / 2).toFixed(2));
        rect.setAttribute('y', (-h / 2).toFixed(2));
        rect.setAttribute('width', w.toFixed(2));
        rect.setAttribute('height', h.toFixed(2));
        rect.setAttribute('rx', Math.min(eye.r, w / 2, h / 2).toFixed(2));
        g.setAttribute('transform', `translate(${(50 + x1 * R).toFixed(2)} ${(50 + y2 * R).toFixed(2)}) rotate(${tilt.toFixed(2)})`);
        g.style.opacity = z2 < 0.05 ? '0' : '1';
      });
    }

    function tick(now) {
      if (!seen || document.hidden) { raf = 0; prev = 0; return; }
      const dt = prev ? Math.min(2.5, (now - prev) / 16.67) : 1;
      prev = now;
      if (prefersReducedMotion()) {
        t.x = t.tx;
        t.y = t.ty;
      } else {
        const k = 0.06;
        const d = 0.34 - (clamp(BOUNCE, 0, 100) / 100) * 0.22;
        t.vx += ((t.tx - t.x) * k - t.vx * d) * dt;
        t.vy += ((t.ty - t.y) * k - t.vy * d) * dt;
        t.x += t.vx * dt;
        t.y += t.vy * dt;
      }
      draw(now);
      const lidAnimating = now - blinkStart < 160;
      const settled = Math.abs(t.tx - t.x) < 0.0005 && Math.abs(t.ty - t.y) < 0.0005
        && Math.abs(t.vx) < 0.0005 && Math.abs(t.vy) < 0.0005 && !lidAnimating;
      if (settled) { raf = 0; prev = 0; return; }
      raf = requestAnimationFrame(tick);
    }

    function start() {
      if (!raf && seen && !document.hidden) raf = requestAnimationFrame(tick);
    }

    function refreshRects() {
      frameRect = frameEl
        ? frameEl.getBoundingClientRect()
        : { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight, width: window.innerWidth, height: window.innerHeight };
      const r = root.getBoundingClientRect();
      centreX = r.left + r.width / 2;
      centreY = r.top + r.height / 2;
    }

    function invalidateRects() { frameRect = null; }

    function aim(e) {
      if (!seen) { t.tx = 0; t.ty = 0; return; }
      if (!frameRect) refreshRects();
      const inside = e.clientX >= frameRect.left && e.clientX <= frameRect.right
        && e.clientY >= frameRect.top && e.clientY <= frameRect.bottom;
      if (!inside || (isActive && !isActive())) {
        t.tx = 0;
        t.ty = 0;
        start();
        return;
      }
      const dx = e.clientX - centreX;
      const dy = e.clientY - centreY;
      const d = Math.hypot(dx, dy) || 1;
      const reach = Math.max(60, Math.min(frameRect.width, frameRect.height) * 0.28);
      const far = Math.min(0.85, Math.tanh(d / reach) * (clamp(FOLLOW, 0, 100) / 100) * 1.5);
      t.tx = (dx / d) * far;
      t.ty = (dy / d) * far;
      start();
    }

    function rest() { t.tx = 0; t.ty = 0; start(); }

    function scheduleBlink(delay) {
      clearTimeout(blinkTimer);
      if (prefersReducedMotion()) return;
      blinkTimer = setTimeout(() => {
        if (!document.hidden) { blinkStart = performance.now(); start(); }
        scheduleBlink(2600 + Math.random() * 3200);
      }, delay);
    }

    const io = typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(([entry]) => {
        seen = Boolean(entry.isIntersecting);
        if (seen) { invalidateRects(); start(); } else { t.tx = 0; t.ty = 0; }
      })
      : null;
    if (io) io.observe(root);
    else seen = true;
    window.addEventListener('pointermove', aim, { passive: true });
    document.documentElement.addEventListener('pointerleave', rest);
    document.addEventListener('visibilitychange', start);
    window.addEventListener('resize', invalidateRects, { passive: true });
    document.addEventListener('scroll', invalidateRects, { passive: true, capture: true });
    root.addEventListener('pointerenter', invalidateRects, { passive: true });
    if (frameEl) frameEl.addEventListener('pointerleave', rest);
    if (pausedSquint && typeof MutationObserver === 'function') {
      new MutationObserver(start).observe(document.body, { attributes: true, attributeFilter: ['data-paused'] });
    }

    draw(performance.now());
    scheduleBlink(2200);

    return {
      pokeBlink() {
        if (prefersReducedMotion()) return;
        blinkStart = performance.now();
        start();
      },
    };
  }

  function stepSpring(s, target, stiffness, damping, mass, subDt) {
    const accel = ((target - s.pos) * stiffness - s.vel * damping) / mass;
    s.vel += accel * subDt;
    s.pos += s.vel * subDt;
  }

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const svgParser = new DOMParser();

  function replaceSvgContent(container, svgMarkup) {
    if (!container) return;
    if (!svgMarkup || typeof svgMarkup !== 'string') {
      container.replaceChildren();
      return;
    }
    const normalized = /\bxmlns\s*=/.test(svgMarkup)
      ? svgMarkup
      : svgMarkup.replace(/<svg\b/i, `<svg xmlns="${SVG_NS}"`);
    const doc = svgParser.parseFromString(normalized, 'image/svg+xml');
    const root = doc.documentElement;
    if (!root || root.namespaceURI !== SVG_NS || doc.querySelector('parsererror')) {
      container.replaceChildren();
      return;
    }
    container.replaceChildren(document.importNode(root, true));
  }

  try {
    const savedEarlyTheme = localStorage.getItem(S.THEME_CACHE_KEY) || 'auto';
    const earlyDark = savedEarlyTheme === 'dark' || (savedEarlyTheme === 'auto' && mediaDark.matches);
    document.documentElement.setAttribute('data-theme', earlyDark ? 'dark' : 'light');
    const metaColorScheme = document.querySelector('meta[name="color-scheme"]');
    if (metaColorScheme) {
      metaColorScheme.content = savedEarlyTheme === 'dark' ? 'dark' : (savedEarlyTheme === 'light' ? 'light' : 'light dark');
    }
  } catch {}

  function snapAllPills() {
    if (mainTabPillApi) mainTabPillApi.snap();
    if (themePillApi) themePillApi.snap();
    if (presetPillApi) presetPillApi.snap();
    for (const apiItem of pillGroupApis) {
      if (apiItem.element.isConnected) apiItem.snap();
    }
  }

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

  let lastAppliedTheme = null;
  let lastAppliedMediaDark = null;

  function notifyToolbarOsDark(isDark) {
    try {
      if (api?.action?.setIcon) {
        api.action.setIcon({ path: isDark ? DARK_ICONS : LIGHT_ICONS })?.catch?.(() => {});
      }
      if (api?.runtime?.sendMessage) {
        api.runtime.sendMessage({ type: 'BF_THEME_HINT', isDark }).catch(() => {});
      }
    } catch {}
  }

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

  let activeTabUrl = '';
  let previewPort = null;
  let previewHoverTimer = 0;

  function sendPreviewMessage(payload) {
    try {
      previewPort?.postMessage?.(payload);
    } catch {
      previewPort = null;
    }
  }

  function clearModePreview() {
    clearTimeout(previewHoverTimer);
    previewHoverTimer = 0;
    sendPreviewMessage({ type: 'BF_CLEAR_PREVIEW' });
  }

  async function detectCurrentTab() {
    const openLink = document.getElementById('openXLink');
    if (!openLink || !api?.tabs?.query) return;
    try {
      const tabs = await api.tabs.query({ active: true, currentWindow: true });
      const tab = tabs?.[0];
      const url = tab?.url || '';
      activeTabUrl = url;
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
      if (typeof renderSpotlightCard === 'function') renderSpotlightCard(true);
    } catch {
      openLink.classList.add('visible');
      document.body.setAttribute('data-has-open-x', 'true');
    }
  }

  // === SECTION: UI Controls Bridge (popup-ui.js) ===
  /* --------------------------------------------------------------------------
     Design Element Factories (see popup-ui.js)
     -------------------------------------------------------------------------- */

  globalThis.BarefeedPopupUI.init({
    prefersReducedMotion: () => prefersReducedMotion(),
    stepSpring: (...args) => stepSpring(...args),
    getFeatureIcon: (key) => FEATURE_ICONS[key] || '',
    replaceSvgContent: (...args) => replaceSvgContent(...args),
    onRegisterTabApi: (ctrlApi) => pillGroupApis.push(ctrlApi),
    onSliderSweepChange: (sweeping) => { isSweepingSlider = sweeping; },
    showFeedback: (...args) => showFeedback(...args)
  });

  const {
    createToggle,
    createBeuiTabs,
    createNumberFlow,
    createRollingCounter,
    createWakeSlider
  } = globalThis.BarefeedPopupUI;

  // === SECTION: Icon & Row Helpers ===
  /* --------------------------------------------------------------------------
     Icon & Row Helpers
     -------------------------------------------------------------------------- */

  const SAFE_SVG_ATTRS = new Set([
    'd', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'width', 'height',
    'points', 'x1', 'y1', 'x2', 'y2', 'fill-rule', 'clip-rule'
  ]);

  function createSvg(liveIcon, key) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('fill', 'currentColor');
    if (liveIcon?.shapes?.length) {
      const vb = typeof liveIcon.viewBox === 'string' && /^[\d.\s-]+$/.test(liveIcon.viewBox)
        ? liveIcon.viewBox
        : '0 0 24 24';
      svg.setAttribute('viewBox', vb);
      for (const sh of liveIcon.shapes) {
        if (!SAFE_SVG_TAGS.has(sh.tag)) continue;
        const el = document.createElementNS(ns, sh.tag);
        for (const [k, v] of Object.entries(sh.attrs || {})) {
          if (SAFE_SVG_ATTRS.has(k)) el.setAttribute(k, String(v));
        }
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
    return detectedSidebar.items
      .toSorted((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .filter((c) => !seen.has(c.key) && seen.add(c.key));
  }

  // === SECTION: Quick Toggles & Edit View ===
  /* --------------------------------------------------------------------------
     Quick Toggles (2x2 Monochrome Grid + Edit Subview)
     -------------------------------------------------------------------------- */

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
    const badge = document.getElementById('quickCountBadge');
    if (!container) return;
    container.textContent = '';
    quickEditBindings = [];

    const selected = (settings.quickToggles && settings.quickToggles.length)
      ? settings.quickToggles
      : [...S.DEFAULT_QUICK_TOGGLES];
    if (badge) badge.textContent = `${selected.length} / ${QUICK_TOGGLES_MAX} selected`;

    const selectedSet = new Set(selected);
    const atMax = selected.length >= QUICK_TOGGLES_MAX;
    const atMin = selected.length <= QUICK_TOGGLES_MIN;

    // 1. Pinned on Home (exact Home grid order, drag-to-reorder)
    const pinnedSec = document.createElement('section');
    pinnedSec.className = 'section-group';
    pinnedSec.appendChild(createSectionTitle('Pinned on Home'));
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
      if (atMin) {
        dragHandle.setAttribute('aria-disabled', 'true');
        dragHandle.tabIndex = -1;
      } else {
        dragHandle.tabIndex = 0;
      }

      dragHandle.addEventListener('keydown', (e) => {
        if (atMin) return;
        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
        e.preventDefault();
        const swapIdx = e.key === 'ArrowUp' ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= selected.length) return;
        const next = [...selected];
        [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
        saveSetting({ quickToggles: next });
        const nextHandle = container.querySelector(`.quick-pinned-row[data-key="${key}"] .quick-drag-handle`);
        if (nextHandle) nextHandle.focus();
      });

      let dragState = null;

      dragHandle.addEventListener('pointerdown', (e) => {
        if (atMin) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        try { dragHandle.setPointerCapture(e.pointerId); } catch {}
        const rects = pinnedRows.map((r) => r.getBoundingClientRect());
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
        pinnedCard.classList.add('is-reordering');
      });

      dragHandle.addEventListener('pointermove', (e) => {
        if (!dragState || e.pointerId !== dragState.pointerId) return;
        const { startY, startIndex, rects, rowHeight, minDy, maxDy } = dragState;
        const dy = Math.max(minDy, Math.min(maxDy, e.clientY - startY));
        row.style.transform = `translate3d(0, ${dy.toFixed(1)}px, 0)`;

        const dragCenter = rects[startIndex].top + rects[startIndex].height / 2 + dy;
        let nextTarget = startIndex;
        if (dy > 0) {
          for (let i = startIndex + 1; i < rects.length; i++) {
            const mid = rects[i].top + rects[i].height / 2;
            if (dragCenter > mid) nextTarget = i;
          }
        } else if (dy < 0) {
          for (let i = startIndex - 1; i >= 0; i--) {
            const mid = rects[i].top + rects[i].height / 2;
            if (dragCenter < mid) nextTarget = i;
          }
        }

        if (nextTarget !== dragState.targetIndex) {
          dragState.targetIndex = nextTarget;
          for (let i = 0; i < pinnedRows.length; i++) {
            if (i === startIndex) continue;
            if (startIndex < nextTarget && i > startIndex && i <= nextTarget) {
              pinnedRows[i].style.transform = `translate3d(0, ${(-rowHeight).toFixed(1)}px, 0)`;
            } else if (startIndex > nextTarget && i >= nextTarget && i < startIndex) {
              pinnedRows[i].style.transform = `translate3d(0, ${rowHeight.toFixed(1)}px, 0)`;
            } else {
              pinnedRows[i].style.transform = '';
            }
          }
        }
      });

      const finishDrag = (e, commit) => {
        if (!dragState || e.pointerId !== dragState.pointerId) return;
        const { startIndex, targetIndex } = dragState;
        dragState = null;
        try {
          if (dragHandle.hasPointerCapture(e.pointerId)) {
            dragHandle.releasePointerCapture(e.pointerId);
          }
        } catch {}

        row.classList.remove('is-dragging');
        pinnedCard.classList.remove('is-reordering');
        for (const r of pinnedRows) {
          r.style.transition = 'none';
          r.style.transform = '';
        }
        void pinnedCard.offsetHeight;
        for (const r of pinnedRows) {
          r.style.transition = '';
        }

        if (commit && targetIndex !== startIndex) {
          const next = [...selected];
          const [moved] = next.splice(startIndex, 1);
          next.splice(targetIndex, 0, moved);
          saveSetting({ quickToggles: next });
        }
      };

      dragHandle.addEventListener('pointerup', (e) => finishDrag(e, true));
      dragHandle.addEventListener('pointercancel', (e) => finishDrag(e, false));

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
    container.appendChild(pinnedSec);

    // 2. Available Toggles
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
  /* --------------------------------------------------------------------------
     Feature Row Rendering (Inline Option Pickers, Wake Sliders, Toggles)
     -------------------------------------------------------------------------- */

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

  function createDisclosureRow(item, getOpen, setOpen, descText) {
    const frag = document.createDocumentFragment();
    const row = document.createElement('div');
    row.className = 'row';

    const mainLeft = document.createElement('div');
    mainLeft.className = 'row-main';
    mainLeft.appendChild(makeRowIcon(item.icon));

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'disclosure-trigger';
    trigger.setAttribute('aria-expanded', String(getOpen()));
    const trigLbl = document.createElement('span');
    trigLbl.className = 'row-label';
    trigLbl.textContent = item.label;
    trigger.append(trigLbl, createChevronSvg());

    let descEl = null;
    if (descText) {
      const copy = document.createElement('div');
      copy.className = 'row-copy';
      descEl = document.createElement('span');
      descEl.className = 'row-desc';
      descEl.textContent = descText;
      copy.append(trigger, descEl);
      mainLeft.appendChild(copy);
    } else {
      mainLeft.appendChild(trigger);
    }

    const subWrap = document.createElement('div');
    const subInner = document.createElement('div');
    subInner.className = 'sub-rows-inner';
    subWrap.appendChild(subInner);

    const setExpanded = (nextOpen) => {
      setOpen(nextOpen);
      subWrap.className = 'sub-rows' + (nextOpen ? ' open' : '');
      subWrap.inert = !nextOpen;
      trigger.setAttribute('aria-expanded', String(nextOpen));
    };
    setExpanded(getOpen());
    trigger.addEventListener('click', () => setExpanded(!getOpen()));

    return { frag, row, mainLeft, subWrap, subInner, descEl, setExpanded };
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
        if (el !== wrap) el.classList.remove('is-open');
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
    const { frag, row, mainLeft, subWrap, subInner, descEl, setExpanded } = createDisclosureRow(
      item,
      () => sidebarOpen,
      (v) => { sidebarOpen = v; },
      item.desc ? (parentHidden ? 'All sidebar boxes hidden' : item.desc) : ''
    );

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
        const cRow = document.createElement('div');
        cRow.className = 'row' + (parentHidden ? ' is-disabled' : '');
        const cLbl = document.createElement('span');
        cLbl.className = 'row-label';
        cLbl.textContent = card.label;
        const isCardVisible = parentHidden ? false : !Boolean(settings.hiddenSidebarKeys[card.key]);
        const childToggle = createToggle({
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
        });
        cRow.append(cLbl, childToggle.element);
        subInner.appendChild(cRow);
        childEntries.push({ key: card.key, row: cRow, ctrl: childToggle });
      }
    }
    frag.appendChild(subWrap);
    targetBindings.push({
      type: 'sidebar-group',
      key: item.key,
      parentToggle,
      descEl,
      descText: item.desc,
      children: childEntries
    });
    return frag;
  }

  function renderSwitchGroupRow(item, targetBindings = activeTabBindings) {
    const { frag, row, mainLeft, subWrap, subInner } = createDisclosureRow(
      item,
      () => Boolean(switchGroupOpen[item.key]),
      (v) => { switchGroupOpen[item.key] = v; },
      item.desc || ''
    );

    const parentOn = Boolean(settings[item.key]);
    const isShowParent = item.key === 'showSearchBar' || item.key === 'showAccountSwitcher';
    const disableChildren = isShowParent ? !parentOn : parentOn;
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
      cRow.className = 'row' + (disableChildren ? ' is-disabled' : '');
      const cLbl = document.createElement('span');
      cLbl.className = 'row-label';
      cLbl.textContent = child.label;
      const childToggle = createToggle({
        label: child.label,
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
      });
      if (child.desc) {
        const copy = document.createElement('div');
        copy.className = 'row-copy';
        const desc = document.createElement('span');
        desc.className = 'row-desc';
        desc.textContent = child.desc;
        copy.append(cLbl, desc);
        cRow.append(copy, childToggle.element);
      } else {
        cRow.append(cLbl, childToggle.element);
      }
      subInner.appendChild(cRow);
      childEntries.push({ key: child.key, row: cRow, ctrl: childToggle });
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
    frag.appendChild(subWrap);
    targetBindings.push({
      type: 'switch-group',
      key: item.key,
      parentToggle,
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

  /** @param {import('./schema.js').SettingMetaItem} item */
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
  /* --------------------------------------------------------------------------
     Navigation Items Drill-Down
     -------------------------------------------------------------------------- */

  function getActiveNavItems() {
    if (!detectedNav?.items?.length) return [];
    const seen = new Set();
    const orderList = Array.isArray(settings.navOrder) ? settings.navOrder : [];
    const list = detectedNav.items
      .toSorted((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((i) => (i.key === 'bookmarks' ? { ...i, key: 'history', label: 'History' } : i))
      .filter((i) => !seen.has(i.key) && seen.add(i.key));
    if (!orderList.length) return list;
    return list.toSorted((a, b) => {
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

  function attachNavDragReorder(handle, row, card, rows, idx, key, keys) {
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
      saveSetting({ navOrder: next });
      const nextHandle = card.querySelector(`.nav-item-row[data-key="${key}"] .quick-drag-handle`);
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
        saveSetting({ navOrder: next });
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
    const sw = createToggle({
      label: displayLabel,
      checked: isVisible,
      onChange: (checked) => {
        saveSetting({ hiddenNavKeys: { ...settings.hiddenNavKeys, [item.key]: !checked } });
      }
    });
    if (dragHandle) row.append(dragHandle, mainLeft, sw.element);
    else row.append(mainLeft, sw.element);
    if (Array.isArray(registerIn)) {
      registerIn.push({ type: 'nav-item', key: item.key, ctrl: sw });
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
    const activeItems = getActiveNavItems();
    const orderChanged = activeItems.length !== navItemBindings.length ||
      activeItems.some((item, i) => navItemBindings[i]?.key !== item.key);
    if (orderChanged) {
      renderNavItemsDrilldown();
      return;
    }
    for (const entry of navItemBindings) {
      entry.ctrl.setChecked(!Boolean(settings.hiddenNavKeys[entry.key]));
    }
  }

  function renderNavItemsDrilldown() {
    const card = document.getElementById('navItemsCard');
    const hint = document.getElementById('navSyncHint');
    const resetOrderBtn = document.getElementById('resetNavOrderBtn');
    if (resetOrderBtn) {
      resetOrderBtn.disabled = !(Array.isArray(settings.navOrder) && settings.navOrder.length > 0);
    }
    if (!card) return;
    card.textContent = '';
    navItemBindings = [];

    const items = getActiveNavItems();
    if (hint) hint.textContent = items.length ? 'Synced · Drag to reorder · ON = visible' : 'Open x.com to sync';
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
      attachNavDragReorder(navHandles[i], navRows[i], card, navRows, i, navKeys[i], navKeys);
    }
  }

  // === SECTION: Session Timer Card ===
  /* --------------------------------------------------------------------------
     Session Timer Card (Cockpit Tab)
     -------------------------------------------------------------------------- */

  function formatTodayBrief(totalSeconds) {
    const secs = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    if (secs < 60) return secs === 0 ? '0m' : `${secs}s`;
    const mins = Math.floor(secs / 60);
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    const remMins = mins % 60;
    return remMins > 0 ? `${hours}h ${remMins}m` : `${hours}h`;
  }

  // === Custom session length (the 4th pill, after 10m / 15m / 30m) ===
  // The typed value is remembered in localStorage (like the share-tip and
  // session-mode-override keys above) so reopening the popup pre-fills the
  // last length used. Range checks live in schema.js (parseSessionMinutes)
  // so the popup field and the background message gate always agree.
  const CUSTOM_SESSION_KEY = 'bf_custom_session_min_v1';
  const CUSTOM_SESSION_MIN = S.SESSION_MINUTES_MIN ?? 1;
  const CUSTOM_SESSION_MAX = S.SESSION_MINUTES_MAX ?? 480;
  const CUSTOM_SESSION_HINT = `Type ${CUSTOM_SESSION_MIN} to ${CUSTOM_SESSION_MAX} minutes, tap + / −, or drag the number — then Start or Enter.`;
  let sessionCounter = null;
  let morphTimer = 0;
  let morphPillRect = null;
  let morphing = false;

  function getCustomSessionEls() {
    return {
      btn: document.getElementById('sessionCustomBtn'),
      row: document.getElementById('sessionCustomRow'),
      input: document.getElementById('sessionCustomInput'),
      hint: document.getElementById('sessionCustomHint'),
      startBtn: document.getElementById('sessionCustomStartBtn'),
      idleRow: document.getElementById('sessionIdleRow')
    };
  }

  function setCustomSessionError(message) {
    const { input, hint } = getCustomSessionEls();
    if (hint) {
      hint.textContent = message || CUSTOM_SESSION_HINT;
      hint.classList.toggle('is-error', Boolean(message));
    }
    if (input) {
      if (message) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
      input.closest?.('.rc')?.classList.toggle('is-invalid', Boolean(message));
    }
  }

  function clearSessionMorph() {
    clearTimeout(morphTimer);
    morphTimer = 0;
    morphing = false;
    const el = sessionCounter?.element;
    if (!el) return;
    el.classList.remove('is-morphing');
    el.style.transition = '';
    el.style.transform = '';
    el.style.opacity = '';
  }

  // The Custom pill morphs in place into the rolling counter (FLIP: the
  // counter starts at the pill's rect and springs to its own), the other
  // pills hide, and Start/Cancel sit in the row below. Closing reverses
  // it back into the pill. Reduced motion skips straight to the end state.
  function closeCustomSessionEditor({ focusBtn = false } = {}) {
    const { btn, row, idleRow } = getCustomSessionEls();
    if (!row || !idleRow) return;
    const isOpen = idleRow.classList.contains('is-custom-open');
    if (row.hidden && !isOpen) return;
    const counterEl = sessionCounter?.element;
    const finishClose = () => {
      row.hidden = true;
      idleRow.classList.remove('is-custom-open');
      if (btn) btn.setAttribute('aria-expanded', 'false');
      setCustomSessionError(null);
      if (focusBtn && btn) {
        try { btn.focus({ preventScroll: true }); } catch {}
      }
    };
    if (morphing) {
      clearSessionMorph();
      finishClose();
      return;
    }
    if (!counterEl || !morphPillRect || prefersReducedMotion() || idleRow.hidden || !isOpen) {
      finishClose();
      return;
    }
    const from = counterEl.getBoundingClientRect();
    if (!from.width) {
      finishClose();
      return;
    }
    const to = morphPillRect;
    row.hidden = true;
    morphing = true;
    const dx = (to.left + to.width / 2) - (from.left + from.width / 2);
    const dy = (to.top + to.height / 2) - (from.top + from.height / 2);
    counterEl.classList.add('is-morphing');
    counterEl.style.transition = 'none';
    counterEl.style.transform = 'none';
    counterEl.style.opacity = '';
    void counterEl.offsetWidth;
    counterEl.style.transition = '';
    counterEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${(to.width / from.width).toFixed(3)}, ${(to.height / from.height).toFixed(3)})`;
    counterEl.style.opacity = '0.3';
    clearTimeout(morphTimer);
    morphTimer = setTimeout(() => { clearSessionMorph(); finishClose(); }, 240);
  }

  function openCustomSessionEditor() {
    const { btn, row, input, idleRow } = getCustomSessionEls();
    if (!row || !input || !idleRow) return;
    if (!input.value.trim()) {
      try {
        const remembered = S.parseSessionMinutes?.(localStorage.getItem(CUSTOM_SESSION_KEY));
        if (remembered !== null && remembered !== undefined) {
          if (sessionCounter) sessionCounter.setValue(remembered);
          else input.value = String(remembered);
        }
      } catch {}
    }
    setCustomSessionError(null);
    if (btn) btn.setAttribute('aria-expanded', 'true');
    const focusInput = () => {
      if (!idleRow.classList.contains('is-custom-open')) return;
      try { input.focus({ preventScroll: true }); input.select(); } catch {}
    };
    clearSessionMorph();
    const counterEl = sessionCounter?.element;
    let fromRect = null;
    if (counterEl && btn && !prefersReducedMotion() && !idleRow.hidden) {
      const r = btn.getBoundingClientRect();
      if (r.width > 0) fromRect = r;
    }
    idleRow.classList.add('is-custom-open');
    row.hidden = false;
    if (!fromRect || !counterEl) {
      focusInput();
      return;
    }
    morphPillRect = fromRect;
    const to = counterEl.getBoundingClientRect();
    if (!to.width) {
      focusInput();
      return;
    }
    morphing = true;
    const dx = (fromRect.left + fromRect.width / 2) - (to.left + to.width / 2);
    const dy = (fromRect.top + fromRect.height / 2) - (to.top + to.height / 2);
    counterEl.classList.add('is-morphing');
    counterEl.style.transition = 'none';
    counterEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${(fromRect.width / to.width).toFixed(3)}, ${(fromRect.height / to.height).toFixed(3)})`;
    counterEl.style.opacity = '0.35';
    void counterEl.offsetWidth;
    counterEl.style.transition = '';
    counterEl.style.transform = '';
    counterEl.style.opacity = '';
    clearTimeout(morphTimer);
    morphTimer = setTimeout(() => clearSessionMorph(), 320);
    setTimeout(focusInput, 300);
  }

  async function startCustomSession() {
    const { input, startBtn } = getCustomSessionEls();
    if (!input || startBtn?.disabled) return;
    const minutes = S.parseSessionMinutes ? S.parseSessionMinutes(input.value) : null;
    if (minutes === null) {
      setCustomSessionError(`Enter a whole number from ${CUSTOM_SESSION_MIN} to ${CUSTOM_SESSION_MAX}.`);
      try { input.focus({ preventScroll: true }); input.select(); } catch {}
      return;
    }
    try { localStorage.setItem(CUSTOM_SESSION_KEY, String(minutes)); } catch {}
    if (startBtn) startBtn.disabled = true;
    try {
      const res = await api?.runtime?.sendMessage?.({
        type: 'BF_START_SESSION', minutes, mode: getEffectiveSessionMode()
      });
      if (res?.ok === false) throw new Error('Session start was rejected');
    } catch {
      showFeedback('Could not start session — try again');
      return;
    } finally {
      if (startBtn) startBtn.disabled = false;
    }
    closeCustomSessionEditor();
  }

  function formatCountdown(remMs) {
    const totalSec = Math.max(0, Math.ceil(remMs / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')} left`;
  }

  function updateSessionCardUI() {
    const idleRow = document.getElementById('sessionIdleRow');
    const activeRow = document.getElementById('sessionActiveRow');
    const progressTrack = document.getElementById('sessionProgressTrack');
    const progressBar = document.getElementById('sessionProgressBar');
    const todayReadout = document.getElementById('sessionTodayReadout');
    const countdownReadout = document.getElementById('sessionCountdownReadout');
    if (!idleRow || !activeRow) return;

    const now = Date.now();
    const remMs = sessionState?.sessionEndsAt ? (sessionState.sessionEndsAt - now) : 0;

    if (remMs > 0) {
      closeCustomSessionEditor();
      idleRow.hidden = true;
      activeRow.hidden = false;
      if (progressTrack) progressTrack.hidden = false;
      if (countdownReadout) countdownReadout.textContent = formatCountdown(remMs);
      if (progressBar) {
        const totalMs = Math.max(60_000, (sessionState.sessionDurationMin || 10) * 60_000);
        const pct = Math.min(100, Math.max(0, (remMs / totalMs) * 100));
        progressBar.style.width = `${pct.toFixed(2)}%`;
      }
      if (!sessionTickTimer) {
        sessionTickTimer = setInterval(updateSessionCardUI, 1000);
      }
    } else {
      idleRow.hidden = false;
      activeRow.hidden = true;
      if (progressTrack) progressTrack.hidden = true;
      if (progressBar) progressBar.style.width = '0%';
      if (sessionTickTimer) {
        clearInterval(sessionTickTimer);
        sessionTickTimer = 0;
      }
      if (todayReadout) {
        const today = S.getLocalDateString();
        const secs = sessionState?.todayDate === today ? (sessionState.todaySeconds || 0) : 0;
        todayReadout.textContent = formatTodayBrief(secs);
      }
    }
  }

  // === SECTION: Tab Rendering & Global Search ===
  /* --------------------------------------------------------------------------
     Tab Rendering & Global Search
     -------------------------------------------------------------------------- */

  function renderActiveTab(animateDirection = 0) {
    const cockpitPane = document.getElementById('cockpitPane');
    const container = document.getElementById('tabContent');
    if (!container) return;

    if (activeTab === 'cockpit') {
      clearDynamicPillGroups();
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
      updateSessionCardUI();
      requestAnimationFrame(snapAllPills);
      return;
    }

    if (cockpitPane) cockpitPane.hidden = true;
    container.style.display = 'block';
    clearDynamicPillGroups();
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
    clearDynamicPillGroups();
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
      { label: 'During a session', keywords: 'session timer mode bare paper quiet balanced reader zero noise', subview: 'backup' },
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
          if (b.descEl) {
            b.descEl.textContent = parentHidden ? 'All sidebar boxes hidden' : b.descText;
          }
          for (const c of b.children) {
            c.row.classList.toggle('is-disabled', parentHidden);
            c.ctrl.setDisabled(parentHidden);
            c.ctrl.setChecked(parentHidden ? false : !Boolean(settings.hiddenSidebarKeys[c.key]));
          }
          break;
        }
        case 'switch-group': {
          const parentOn = Boolean(settings[b.key]);
          const isShowParent = b.key === 'showSearchBar' || b.key === 'showAccountSwitcher';
          const disableChildren = isShowParent ? !parentOn : parentOn;
          b.parentToggle.setChecked(parentOn);
          for (const c of b.children) {
            c.row.classList.toggle('is-disabled', disableChildren);
            c.ctrl.setDisabled(disableChildren);
            c.ctrl.setChecked(isShowParent ? Boolean(settings[c.key]) : (parentOn ? true : Boolean(settings[c.key])));
          }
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
    if (masterToggleApi) masterToggleApi.setChecked(Boolean(settings.enabled));
    if (mainTabPillApi) mainTabPillApi.setValue(activeTab);
    if (sessionModeCtrl) sessionModeCtrl.setValue(getEffectiveSessionMode());
    applyTheme(settings.theme);

    const formattedShortcut = S.formatShortcut(settings.shortcut);
    const shortcutBtn = document.getElementById('shortcutRecorder');
    if (shortcutBtn && !recordingShortcut) {
      shortcutBtn.textContent = formattedShortcut;
    }
    const shortcutMeta = document.getElementById('shortcutDrillMeta');
    if (shortcutMeta) {
      shortcutMeta.textContent = formattedShortcut;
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
    if (typeof renderSpotlightCard === 'function') renderSpotlightCard();
  }

  function renderUI() {
    syncHeaderAndChrome();
    renderQuickToggles();
    if (quickEditRendered) renderQuickEditView();
    renderActiveTab();
    renderNavItemsDrilldown();
    if (typeof renderSpotlightCard === 'function') renderSpotlightCard(true);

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
    if (customNavKeys.length) {
      const sec = document.createElement('section');
      sec.className = 'section-group';
      sec.appendChild(createSectionTitle('Sidebar · Left Sidebar Items', 'ON = visible'));
      const card = document.createElement('div');
      card.className = 'card';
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

  const PRESET_SNAPSHOT_KEY = 'bf_pre_preset_snapshot_v1';
  const CUSTOM_MODE_SNAPSHOT_KEY = 'bf_custom_mode_snapshot_v1';

  function extractPresetSlice(src) {
    const snap = {};
    if (S.PRESET_BASE && src) {
      for (const k of Object.keys(S.PRESET_BASE)) snap[k] = src[k];
    }
    return snap;
  }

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

  function readPresetSnapshot() {
    try {
      const raw = localStorage.getItem(PRESET_SNAPSHOT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function writePresetSnapshot(snap) {
    try { localStorage.setItem(PRESET_SNAPSHOT_KEY, JSON.stringify(snap)); } catch {}
  }

  function clearPresetSnapshot() {
    try { localStorage.removeItem(PRESET_SNAPSHOT_KEY); } catch {}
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
    const undoBtn = document.getElementById('undoPresetBtn');
    if (undoBtn) undoBtn.hidden = !readPresetSnapshot();

    const activePreset = detectActivePreset();
    if (presetPillApi) presetPillApi.setValue(activePreset);
    const descEl = document.getElementById('presetDesc');
    if (descEl) {
      descEl.textContent = buildPresetSummary(activePreset);
    }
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
  }

  let pendingSaves = 0;
  let lastLocalSaveAt = 0;
  let lastSaveErrorToastAt = 0;
  // False until saved settings have loaded (see DOMContentLoaded below).
  // Guards every save path against persisting DEFAULT_SETTINGS during the
  // brief startup window, no matter which control was clicked first.
  let settingsReady = false;

  function persistPopupSettings(nextSettings, alreadySanitized = false) {
    if (!settingsReady) return;
    pendingSaves += 1;
    lastLocalSaveAt = Date.now();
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
        lastLocalSaveAt = Date.now();
      });
  }

  const META_ONLY_KEYS = new Set(['theme', 'sessionMode', 'shortcut', 'quickToggles', 'activeMode', 'enabled']);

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
      if (typeof renderSpotlightCard === 'function') renderSpotlightCard();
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
    if (tabBarWrap.getBoundingClientRect().height === 0) return;
    const isPastTabs = tabBarWrap.getBoundingClientRect().bottom <= headerEl.getBoundingClientRect().bottom;
    const tabLabel = TAB_LABELS[activeTab] || activeTab;
    if (scrolledTitle.textContent !== tabLabel) {
      scrolledTitle.textContent = tabLabel;
    }

    if (isPastTabs) document.body.setAttribute('data-scrolled-tab', 'true');
    else document.body.removeAttribute('data-scrolled-tab');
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

  function initAboutFooter() {
    if (aboutFooterInitialized) return;
    aboutFooterInitialized = true;

    const aboutWrap = document.getElementById('settingsAboutFooter');
    const aboutWake = document.getElementById('aboutWakeCanvas');
    const aboutEyes = document.getElementById('aboutEyes');
    if (aboutWrap && aboutWake && aboutEyes) {
      const ctx = aboutWake.getContext('2d');
      const STEP = 9;
      let W = 400;
      let H = 240;
      let dpr = Math.min(2, window.devicePixelRatio || 1);
      let CX = W / 2;
      let CY = 66;
      const cells = [];

      function rebuildCells() {
        cells.length = 0;
        for (let y = STEP / 2; y < H; y += STEP) {
          for (let x = STEP / 2; x < W; x += STEP) {
            cells.push({ x, y, heat: 0, vx: 0, vy: 0 });
          }
        }
      }

      function syncWakeCanvasSize(force = false) {
        // Canvas extends 40px above the footer (see .settings-about-wake), so
        // size and icon center are measured against the canvas, not the wrap.
        const wakeRect = aboutWake.getBoundingClientRect();
        const nextW = Math.max(1, Math.round(wakeRect.width || aboutWake.clientWidth || 400));
        const nextH = Math.max(1, Math.round(wakeRect.height || aboutWake.clientHeight || 240));
        const nextDpr = Math.min(2, window.devicePixelRatio || 1);
        const eyesRect = aboutEyes.getBoundingClientRect();
        const nextCX = eyesRect.width && wakeRect.width
          ? (eyesRect.left - wakeRect.left) + eyesRect.width / 2
          : nextW / 2;
        const nextCY = eyesRect.height && wakeRect.height
          ? (eyesRect.top - wakeRect.top) + eyesRect.height / 2
          : nextH * 0.3;

        const sizeChanged = force || nextW !== W || nextH !== H || nextDpr !== dpr;
        W = nextW;
        H = nextH;
        dpr = nextDpr;
        CX = nextCX;
        CY = nextCY;
        if (sizeChanged) {
          aboutWake.width = W * dpr;
          aboutWake.height = H * dpr;
          rebuildCells();
        }
        return sizeChanged;
      }

      syncWakeCanvasSize(true);

      const RAMP = ['·', ':', '-', '=', '+', '*', '#', '@'];
      let ptrX = -999;
      let ptrY = -999;
      let hoverActive = false;
      const ripples = [];
      let raf = 0;
      let cachedInkColor = getComputedStyle(document.documentElement).getPropertyValue('--bw-ink').trim() || '#ffffff';

      function renderSolidIconWake() {
        raf = 0;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = cachedInkColor;
        ctx.font = '600 9px ui-monospace, "SF Mono", Consolas, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        let stillActive = false;
        const maxRippleRadius = Math.hypot(W, H);
        const smooth01 = (t) => {
          const v = Math.min(1, Math.max(0, t));
          return v * v * (3 - 2 * v);
        };

        for (let r = ripples.length - 1; r >= 0; r--) {
          ripples[r].radius += 3.6;
          ripples[r].strength *= 0.94;
          if (ripples[r].strength < 0.04 || ripples[r].radius > maxRippleRadius) {
            ripples.splice(r, 1);
          } else {
            stillActive = true;
          }
        }

        for (let i = 0; i < cells.length; i++) {
          const c = cells[i];
          if (hoverActive && !prefersReducedMotion()) {
            const dx = c.x - ptrX;
            const dy = c.y - ptrY;
            const dist = Math.hypot(dx, dy);
            if (dist < 56) {
              const boost = 1 - dist / 56;
              if (boost > c.heat) c.heat = boost;
              if (dist > 0.5) {
                c.vx = (dx / dist) * boost;
                c.vy = (dy / dist) * boost;
              }
            }
          }

          let rippleEnergy = 0;
          for (let r = 0; r < ripples.length; r++) {
            const rp = ripples[r];
            const dRing = Math.abs(Math.hypot(c.x - rp.x, c.y - rp.y) - rp.radius);
            if (dRing < 13) {
              rippleEnergy = Math.max(rippleEnergy, (1 - dRing / 13) * rp.strength);
            }
          }

          const energy = Math.min(1, Math.max(c.heat, rippleEnergy));
          c.heat *= 0.905;
          c.vx *= 0.89;
          c.vy *= 0.89;
          if (c.heat > 0.02) stillActive = true;

          const inIconCore = Math.abs(c.x - CX) <= 44 && Math.abs(c.y - CY) <= 44;
          if (inIconCore) continue;
          const textDist = Math.hypot((c.x - CX) / 86, (c.y - (CY + 78)) / 36);
          const textFade = textDist < 1 ? (0.24 + 0.76 * textDist * textDist) : 1;

          // Wide, soft falloff so the dots cover the whole footer (corners
          // included) and fade out gradually at every edge instead of
          // ending in a hard oval line. The top fade spans 88px and starts
          // in the strip above the footer, so it crosses the footer edge
          // softly with no visible cutoff row.
          const rx = (c.x - CX) / (W * 0.72);
          const ry = (c.y - (CY + 48)) / (H * 0.68);
          const radialDist = Math.hypot(rx, ry);
          const semiFade = smooth01((1.32 - radialDist) / 0.78);
          const topFade = smooth01(c.y / 88);
          const bottomFade = smooth01((H - c.y) / 44);
          const edgeFade = semiFade * topFade * bottomFade * textFade;

          const restAlpha = 0.095 * edgeFade;
          const alpha = Math.max(restAlpha, energy * 0.82 * edgeFade);
          if (alpha < 0.015) continue;

          const ch = energy > 0.08
            ? RAMP[Math.min(RAMP.length - 1, Math.floor(energy * RAMP.length))]
            : '·';

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(c.x + c.vx * 2, c.y + c.vy * 2);
          if (energy > 0.06) ctx.rotate(c.vx * 0.38 + c.vy * 0.16);
          ctx.fillText(ch, 0, 0);
          ctx.restore();
        }

        if (stillActive && !prefersReducedMotion()) {
          raf = requestAnimationFrame(renderSolidIconWake);
        }
      }

      redrawAboutAscii = () => {
        cachedInkColor = getComputedStyle(document.documentElement).getPropertyValue('--bw-ink').trim() || '#ffffff';
        renderSolidIconWake();
      };
      renderSolidIconWake();

      const viewBackupEl = document.getElementById('viewBackup');
      const wakeHitTarget = viewBackupEl || aboutWrap;
      const aboutWatcher = createEyeWatcher({ root: aboutEyes, frameEl: wakeHitTarget });

      let cachedWrapRect = null;
      let cachedWakeRect = null;

      const refreshAboutRects = () => {
        cachedWrapRect = aboutWrap.getBoundingClientRect();
        cachedWakeRect = aboutWake.getBoundingClientRect();
        if (syncWakeCanvasSize(false)) renderSolidIconWake();
      };

      const invalidateAboutRects = () => {
        cachedWrapRect = null;
        cachedWakeRect = null;
        if (syncWakeCanvasSize(false)) renderSolidIconWake();
      };
      resetAboutFooterRects = invalidateAboutRects;

      if (typeof ResizeObserver === 'function') {
        const ro = new ResizeObserver(() => {
          invalidateAboutRects();
        });
        ro.observe(aboutWrap);
      }

      wakeHitTarget.addEventListener('pointerenter', refreshAboutRects, { passive: true });
      if (viewBackupEl) {
        viewBackupEl.addEventListener('scroll', invalidateAboutRects, { passive: true });
      }
      window.addEventListener('resize', invalidateAboutRects, { passive: true });

      wakeHitTarget.addEventListener('pointermove', (e) => {
        if (prefersReducedMotion()) return;
        if (!cachedWrapRect || !cachedWakeRect) refreshAboutRects();
        if (e.clientY < cachedWakeRect.top - 8) {
          hoverActive = false;
          return;
        }
        ptrX = ((e.clientX - cachedWakeRect.left) / cachedWakeRect.width) * W;
        ptrY = ((e.clientY - cachedWakeRect.top) / cachedWakeRect.height) * H;
        hoverActive = true;
        if (!raf) raf = requestAnimationFrame(renderSolidIconWake);
      }, { passive: true });

      wakeHitTarget.addEventListener('pointerleave', () => {
        hoverActive = false;
        if (!raf) raf = requestAnimationFrame(renderSolidIconWake);
      });

      aboutWrap.addEventListener('click', (e) => {
        if (prefersReducedMotion()) return;
        const wakeRect = cachedWakeRect || aboutWake.getBoundingClientRect();
        const rx = ((e.clientX - wakeRect.left) / wakeRect.width) * W;
        const ry = ((e.clientY - wakeRect.top) / wakeRect.height) * H;
        ripples.push({ x: rx, y: ry, radius: 14, strength: 1 });
        aboutWatcher?.pokeBlink();
        if (!raf) raf = requestAnimationFrame(renderSolidIconWake);
      });
    }
  }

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
        if (!aboutFooterInitialized) initAboutFooter();
        resetAboutFooterRects?.();
        aboutRectResetTimer = setTimeout(() => {
          aboutRectResetTimer = 0;
          resetAboutFooterRects?.();
        }, 320);
      } else if (top === 'customized') {
        renderCustomizedView();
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

  function initStaticControls() {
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
      viewMain.addEventListener('scroll', updateScrolledHeaderTitle, { passive: true });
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
      const brandWatcher = createEyeWatcher({
        root: brandMark,
        isActive: () => !document.body.hasAttribute('data-subview')
          && !document.body.hasAttribute('data-search')
          && !document.body.hasAttribute('data-scrolled-tab'),
        pausedSquint: true,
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
            writePresetSnapshot(prevSnap);
            saveSetting({ ...customSnap, activeMode: 'custom' }, false, { fromPreset: true });
            renderQuickToggles();
            showFeedback(presetLabels.custom, {
              actionLabel: 'Undo',
              onAction: () => {
                clearPresetSnapshot();
                saveSetting(prevSnap, false, { fromPreset: true });
                renderQuickToggles();
                showFeedback('Restored previous setup');
              }
            });
            return;
          }
          if (!S.PRESETS?.[key]) return;
          const prevSnap = { ...extractPresetSlice(settings), activeMode: detectActivePreset() };
          writePresetSnapshot(prevSnap);
          saveSetting({ ...S.PRESETS[key], activeMode: key }, false, { fromPreset: true });
          renderQuickToggles();
          showFeedback(presetLabels[key] || 'Mode active', {
            actionLabel: 'Undo',
            onAction: () => {
              clearPresetSnapshot();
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
          clearTimeout(previewHoverTimer);
          previewHoverTimer = setTimeout(() => {
            sendPreviewMessage({
              type: 'BF_PREVIEW_MODE',
              mode,
              customSnapshot: mode === 'custom' ? readCustomModeSnapshot() : undefined
            });
          }, 120);
        });
      });
      presetPillApi.element.addEventListener('mouseleave', clearModePreview);
      presetMount.appendChild(presetPillApi.element);
    }

    const sessionModeMount = document.getElementById('sessionModeMount');
    if (sessionModeMount) {
      sessionModeCtrl = createDropdownControl({
        options: [
          { value: 'none', label: 'Keep current' },
          { value: 'bare', label: 'Bare' },
          { value: 'paper', label: 'Paper' },
          { value: 'quiet', label: 'Quiet' }
        ],
        value: getEffectiveSessionMode(),
        onChange: (val) => {
          try { localStorage.removeItem(SESSION_MODE_OVERRIDE_KEY); } catch {}
          saveSetting({ sessionMode: val }, false);
        }
      });
      sessionModeMount.appendChild(sessionModeCtrl.element);
    }

    const cheatsheetMount = document.getElementById('shortcutCheatsheet');
    if (cheatsheetMount) {
      const isMac = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent || '');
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

    document.querySelectorAll('[data-session-min]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const minutes = Number(btn.getAttribute('data-session-min'));
        if (!Number.isFinite(minutes) || minutes <= 0) return;
        closeCustomSessionEditor();
        try {
          await api?.runtime?.sendMessage?.({
            type: 'BF_START_SESSION', minutes, mode: getEffectiveSessionMode()
          });
        } catch {}
      });
    });

    const sessionCustomMount = document.getElementById('sessionCustomCounterMount');
    if (sessionCustomMount && typeof createRollingCounter === 'function' && !sessionCounter) {
      let rememberedInitial = null;
      try { rememberedInitial = S.parseSessionMinutes?.(localStorage.getItem(CUSTOM_SESSION_KEY)); } catch {}
      sessionCounter = createRollingCounter({
        label: 'Minutes',
        min: CUSTOM_SESSION_MIN,
        max: CUSTOM_SESSION_MAX,
        initial: rememberedInitial,
        unit: 'min',
        inputId: 'sessionCustomInput',
        describedBy: 'sessionCustomHint'
      });
      sessionCustomMount.appendChild(sessionCounter.element);
    }

    const sessionCustomBtn = document.getElementById('sessionCustomBtn');
    const sessionCustomRow = document.getElementById('sessionCustomRow');
    const sessionCustomInput = document.getElementById('sessionCustomInput');
    if (sessionCustomBtn && sessionCustomRow && sessionCustomInput) {
      sessionCustomBtn.addEventListener('click', () => {
        if (sessionCustomRow.hidden) openCustomSessionEditor();
        else closeCustomSessionEditor();
      });
      document.getElementById('sessionCustomStartBtn')?.addEventListener('click', () => {
        startCustomSession();
      });
      document.getElementById('sessionCustomCancelBtn')?.addEventListener('click', () => {
        closeCustomSessionEditor({ focusBtn: true });
      });
      sessionCustomInput.addEventListener('input', () => {
        if (sessionCustomInput.getAttribute('aria-invalid') === 'true') setCustomSessionError(null);
      });
      sessionCustomInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          event.stopPropagation();
          startCustomSession();
        } else if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          closeCustomSessionEditor({ focusBtn: true });
        }
      });
      sessionCustomRow.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && event.target !== sessionCustomInput) {
          event.preventDefault();
          event.stopPropagation();
          closeCustomSessionEditor({ focusBtn: true });
        }
      });
    }

    const sessionExtendBtn = document.getElementById('sessionExtendBtn');
    if (sessionExtendBtn) {
      sessionExtendBtn.addEventListener('click', () => {
        try {
          api?.runtime?.sendMessage?.({ type: 'BF_EXTEND_SESSION', minutes: 5 })?.catch?.(() => {});
        } catch {}
      });
    }

    const sessionEndBtn = document.getElementById('sessionEndBtn');
    if (sessionEndBtn) {
      sessionEndBtn.addEventListener('click', () => {
        try {
          api?.runtime?.sendMessage?.({ type: 'BF_END_SESSION' })?.catch?.(() => {});
        } catch {}
      });
    }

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
    document.getElementById('diagnosticsDrillArrowBtn')?.addEventListener('click', () => pushSubview('diagnostics'));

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

    function openSearch() {
      clearSubviews();
      document.body.removeAttribute('data-scrolled-tab');
      document.body.setAttribute('data-search', 'open');
      const headerBackBtn = document.getElementById('headerBackBtn');
      if (headerBackBtn) headerBackBtn.hidden = false;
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
      const headerBackBtn = document.getElementById('headerBackBtn');
      if (headerBackBtn) headerBackBtn.hidden = !document.body.hasAttribute('data-subview');
      searchDrawer.classList.remove('open');
      searchDrawer.inert = true;
      searchToggle.setAttribute('aria-expanded', 'false');
      searchInput.value = '';
      searchClear.classList.remove('visible');
      renderGlobalSearch('');
      updateScrolledHeaderTitle();
    }
    closeSearchDrawer = closeSearch;

    const headerBackBtn = document.getElementById('headerBackBtn');
    if (headerBackBtn) {
      headerBackBtn.addEventListener('click', () => {
        if (document.body.hasAttribute('data-search')) closeSearch();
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
        openSearch();
        return;
      }
      if (e.key === '/' && !inInput) {
        e.preventDefault();
        openSearch();
        return;
      }
      if (e.key === 'Escape') {
        const openDropdown = document.querySelector('.bf-dropdown-wrap.is-open');
        if (openDropdown) {
          e.preventDefault();
          openDropdown.classList.remove('is-open');
          const pill = openDropdown.querySelector('.bf-dropdown-pill');
          if (pill) {
            pill.setAttribute('aria-expanded', 'false');
            pill.focus();
          }
          return;
        }
        if (subviewStack.length > 0) {
          e.preventDefault();
          popSubview();
        } else if (searchDrawer.classList.contains('open')) {
          e.preventDefault();
          closeSearch();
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

    document.getElementById('showAllNavBtn').addEventListener('click', () => {
      const nextMap = {};
      for (const k of Object.keys(S.DEFAULT_HIDDEN_NAV)) nextMap[k] = false;
      for (const item of getActiveNavItems()) nextMap[item.key] = false;
      saveSetting({ hiddenNavKeys: nextMap });
      showFeedback('All sidebar items visible');
    });

    document.getElementById('resetNavBtn').addEventListener('click', () => {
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
        showFeedback('Settings copied');
      } catch {
        showFeedback('Clipboard unavailable — use Export Settings');
      }
    });

    const jsonInput = document.getElementById('jsonInput');
    const importStatus = document.getElementById('importStatus');
    const RECOGNIZED_IMPORT_KEYS = new Set(Object.keys(S.DEFAULT_SETTINGS));

    function isJsonFile(file) {
      if (!file) return false;
      const name = (file.name || '').toLowerCase();
      const type = (file.type || '').toLowerCase();
      return name.endsWith('.json') || type === 'application/json' || type === 'text/json';
    }

    function showImportError(statusText, toastText) {
      if (importStatus) {
        importStatus.textContent = statusText;
        importStatus.classList.add('visible');
      }
      if (toastText) showFeedback(toastText);
    }

    function importJsonString(text) {
      const trimmed = String(text || '').trim();
      if (!trimmed) {
        showImportError('Paste settings JSON or choose a .json file first.', 'Nothing to import');
        return;
      }
      let parsed;
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        showImportError('Invalid JSON — check formatting and try again.', 'Invalid JSON');
        return;
      }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        showImportError('Expected a JSON settings object, not a list or value.', 'Invalid settings format');
        return;
      }
      const matchedKeys = Object.keys(parsed).filter((k) => RECOGNIZED_IMPORT_KEYS.has(k));
      if (matchedKeys.length === 0) {
        showImportError('No recognized Barefeed settings found in this JSON.', 'No Barefeed settings found');
        return;
      }

      const prevSettings = typeof structuredClone === 'function'
        ? structuredClone(settings)
        : JSON.parse(JSON.stringify(settings));
      // Merge over current settings so a partial backup cannot reset every
      // other setting to defaults (sanitize fills missing keys with defaults).
      settings = S.sanitizeSettings({ ...settings, ...parsed });
      clearPresetSnapshot();
      persistPopupSettings(settings, true);
      syncUI();
      updatePresetUI();
      if (jsonInput) jsonInput.value = '';
      if (importStatus) {
        importStatus.textContent = `Imported ${matchedKeys.length} setting${matchedKeys.length === 1 ? '' : 's'}.`;
        importStatus.classList.add('visible');
      }
      showFeedback('Settings imported', {
        actionLabel: 'Undo',
        onAction: () => {
          settings = S.sanitizeSettings(prevSettings);
          persistPopupSettings(settings, true);
          syncUI();
          updatePresetUI();
          if (importStatus) {
            importStatus.textContent = 'Reverted imported settings.';
            importStatus.classList.add('visible');
          }
          showFeedback('Previous settings restored');
        }
      });
    }

    function importJsonFile(file) {
      if (!isJsonFile(file)) {
        showImportError('Please choose a valid .json file.', 'Please choose a .json file');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const content = String(reader.result || '');
        if (jsonInput) jsonInput.value = content;
        importJsonString(content);
      };
      reader.readAsText(file);
    }

    if (jsonInput) {
      jsonInput.addEventListener('dragenter', (e) => {
        e.preventDefault();
        jsonInput.classList.add('is-dragover');
      });
      jsonInput.addEventListener('dragover', (e) => {
        e.preventDefault();
        jsonInput.classList.add('is-dragover');
      });
      jsonInput.addEventListener('dragleave', () => {
        jsonInput.classList.remove('is-dragover');
      });
      jsonInput.addEventListener('drop', (e) => {
        e.preventDefault();
        jsonInput.classList.remove('is-dragover');
        const file = e.dataTransfer?.files?.[0];
        if (file) {
          importJsonFile(file);
          return;
        }
        const droppedText = e.dataTransfer?.getData('text/plain');
        if (droppedText) {
          jsonInput.value = droppedText;
          importJsonString(droppedText);
        }
      });
    }

    document.getElementById('applyJsonBtn').addEventListener('click', () => {
      importJsonString(jsonInput?.value || '');
    });

    const fileInput = document.getElementById('fileInput');
    document.getElementById('pickFileBtn').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      importJsonFile(file);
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
          resetBtn.textContent = 'Reset to Defaults';
        }, 3000);
        return;
      }
      clearTimeout(resetConfirmTimer);
      resetBtn.classList.remove('confirming');
      resetBtn.textContent = 'Reset to Defaults';
      const prevSettings = typeof structuredClone === 'function'
        ? structuredClone(settings)
        : JSON.parse(JSON.stringify(settings));
      let prevSessionOverride = null;
      try {
        prevSessionOverride = localStorage.getItem(SESSION_MODE_OVERRIDE_KEY);
        localStorage.removeItem(SESSION_MODE_OVERRIDE_KEY);
      } catch {}
      clearPresetSnapshot();
      // Reset to Defaults also forgets the saved My Setup snapshot, or the
      // custom-mode pill keeps restoring the pre-reset setup afterwards.
      try { localStorage.removeItem(CUSTOM_MODE_SNAPSHOT_KEY); } catch {}
      clearAllTipDismissals();
      settings = S.sanitizeSettings(null);
      persistPopupSettings(settings, true);
      syncUI();
      updatePresetUI();
      showFeedback('Restored defaults', {
        actionLabel: 'Undo',
        onAction: () => {
          try {
            if (prevSessionOverride === 'balanced' || prevSessionOverride === 'bare') {
              localStorage.setItem(SESSION_MODE_OVERRIDE_KEY, prevSessionOverride);
            } else {
              localStorage.removeItem(SESSION_MODE_OVERRIDE_KEY);
            }
          } catch {}
          settings = S.sanitizeSettings(prevSettings);
          persistPopupSettings(settings, true);
          syncUI();
          updatePresetUI();
          showFeedback('Previous settings restored');
        }
      });
    });

    function buildOfflineDiagnostics(reason) {
      const ver = api?.runtime?.getManifest?.()?.version || 'unknown';
      const customized = [];
      for (const [k, defVal] of Object.entries(S.DEFAULT_SETTINGS)) {
        if (JSON.stringify(settings[k]) !== JSON.stringify(defVal)) {
          customized.push(`${k}=${JSON.stringify(settings[k])}`);
        }
      }
      const navKeys = (detectedNav?.items || []).map((i) => i.key);
      const sbKeys = (detectedSidebar?.items || []).map((c) => c.key);
      return [
        `Barefeed Popup Diagnostics v${ver} | ${new Date().toISOString()}`,
        `Note=${reason}`,
        `CustomizedCount=${S.countCustomized(settings, getActiveNavKeySet())}`,
        `CustomizedSettings=${customized.join(' | ') || 'Default'}`,
        `DetectedNav (${navKeys.length})=${navKeys.join(', ') || 'none'}`,
        `DetectedSidebar (${sbKeys.length})=${sbKeys.join(', ') || 'none'}`
      ].join('\n');
    }

    async function collectDiagnosticsReport() {
      const diagDesc = document.getElementById('diagSourceDesc');
      try {
        if (api?.tabs?.query && api?.tabs?.sendMessage) {
          const activeTabs = await api.tabs.query({ active: true, currentWindow: true });
          const candidates = [...(activeTabs || [])];
          const xTabs = await api.tabs.query({ url: ['https://x.com/*', 'https://twitter.com/*'] });
          for (const t of xTabs || []) {
            if (!candidates.some((c) => c.id === t.id)) candidates.push(t);
          }
          for (const tab of candidates) {
            if (!tab?.id) continue;
            try {
              // Race each tab with a 1.5s timeout so an unresponsive tab
              // cannot leave diagnostics stuck on "Collecting...".
              let diagTimer = 0;
              const timeoutPromise = new Promise((resolve) => {
                diagTimer = setTimeout(() => resolve(null), 1500);
              });
              const sendPromise = Promise.resolve()
                .then(() => api.tabs.sendMessage(tab.id, { type: 'BF_GET_DIAGNOSTICS' }))
                .catch(() => null);
              const res = await Promise.race([sendPromise, timeoutPromise]);
              clearTimeout(diagTimer);
              if (res?.ok && res.diagnostics) {
                if (diagDesc) diagDesc.textContent = 'Live x.com tab';
                return { text: res.diagnostics, live: true };
              }
            } catch {}
          }
        }
      } catch {}
      if (diagDesc) diagDesc.textContent = 'Popup snapshot · open X for live';
      return { text: buildOfflineDiagnostics('No active x.com content script reachable'), live: false };
    }

    const diagPreview = document.getElementById('diagPreview');
    const refreshDiagBtn = document.getElementById('refreshDiagBtn');
    const downloadDiagBtn = document.getElementById('downloadDiagBtn');
    const copyDiagDetailsBtn = document.getElementById('copyDiagDetailsBtn');

    let diagPopulatePromise = null;

    function populateDiagPreview() {
      if (!diagPreview) return Promise.resolve('');
      // One collection at a time: concurrent callers (open, refresh, Save)
      // all await the same in-flight report instead of racing placeholders.
      if (diagPopulatePromise) return diagPopulatePromise;
      diagPopulatePromise = (async () => {
        diagPreview.value = 'Collecting diagnostics...';
        const { text } = await collectDiagnosticsReport();
        diagPreview.value = text;
        return text;
      })().finally(() => { diagPopulatePromise = null; });
      return diagPopulatePromise;
    }
    onOpenDiagnostics = () => {
      populateDiagPreview();
    };

    if (refreshDiagBtn) {
      refreshDiagBtn.addEventListener('click', async () => {
        await populateDiagPreview();
        showFeedback('Diagnostics refreshed');
      });
    }

    if (downloadDiagBtn) {
      downloadDiagBtn.addEventListener('click', async () => {
        // Never save the "Collecting..." placeholder: while a collection is
        // in flight (or the preview still only holds the placeholder), wait
        // for the real report before downloading.
        const currentText = diagPreview?.value?.trim() || '';
        const text = currentText && currentText !== 'Collecting diagnostics...'
          ? diagPreview.value
          : await populateDiagPreview();
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'barefeed-diagnostics.txt';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showFeedback('Saved barefeed-diagnostics.txt');
      });
    }

    async function copyDiagnosticsToClipboard() {
      try {
        const { text, live } = await collectDiagnosticsReport();
        if (diagPreview) diagPreview.value = text;
        await navigator.clipboard.writeText(text);
        showFeedback(live ? 'Live x.com diagnostics copied' : 'Popup diagnostics copied');
      } catch {
        showFeedback('Clipboard unavailable — save .txt instead');
      }
    }

    document.getElementById('copyDiagBtn')?.addEventListener('click', async (e) => {
      e.stopPropagation();
      await copyDiagnosticsToClipboard();
    });

    if (copyDiagDetailsBtn) {
      copyDiagDetailsBtn.addEventListener('click', async () => {
        await copyDiagnosticsToClipboard();
      });
    }
  }

  let spotlightAck = {};
  let spotlightIdx = 0;
  let spotlightForcedOpen = false;
  let spotlightOrder = null;

  const isMacPlatform = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent || '');
  const PAPER_SHORTCUT_LABEL = isMacPlatform ? 'Option+P' : 'Alt+P';

  // === SECTION: Feature Spotlight Card ===

  const SPOTLIGHT_TIPS = [
    {
      id: 'paperShortcut',
      title: 'Paper Mode Shortcut',
      alwaysOn: true,
      routes: ['status', 'bookmarks', 'home'],
      offDesc: '',
      activeCue: `Press ${PAPER_SHORTCUT_LABEL} on any thread for distraction-free Paper mode.`
    },
    {
      id: 'imageZoom',
      title: 'HD Image Zoom',
      isEnabled: () => Boolean(settings.imageZoom),
      enablePatch: { imageZoom: true },
      routes: ['home', 'status'],
      offDesc: 'Pinch or scroll directly over timeline photos in HD.',
      activeCue: 'Pinch or scroll over any image to zoom in HD — press Esc to reset.'
    },
    {
      id: 'feedMode',
      title: 'Following-Only Feed',
      isEnabled: () => settings.feedMode === 'following-only',
      enablePatch: { feedMode: 'following-only' },
      routes: ['home'],
      offDesc: 'Lock Home to Following and hide the algorithmic For You tab.',
      activeCue: 'Home stays locked to Following — switch back anytime in Feed.'
    },
    {
      id: 'hideEngagements',
      title: 'Hide Vanity Metrics',
      isEnabled: () => Boolean(settings.hideEngagements),
      enablePatch: { hideEngagements: true },
      routes: ['home', 'status', 'explore'],
      offDesc: 'Strip likes, reposts, replies, and views so ideas stand alone.',
      activeCue: 'Engagement counts are hidden — or switch to Quiet mode.'
    },
    {
      id: 'autoExpandPosts',
      title: 'Auto-Expand Long Posts',
      isEnabled: () => Boolean(settings.autoExpandPosts),
      enablePatch: { autoExpandPosts: true },
      routes: ['status', 'bookmarks', 'home'],
      offDesc: 'Automatically expand truncated "Show more" posts as you scroll.',
      activeCue: 'Long posts expand inline automatically as they enter your feed.'
    }
  ];

  function getSpotlightRouteBucket(url) {
    if (!url || !/^https?:\/\/((www|mobile)\.)?(x|twitter)\.com\//i.test(url)) return 'other';
    try {
      const path = new URL(url).pathname;
      if (/^\/([^/]+\/status\/\d+|i\/articles\/)/i.test(path)) return 'status';
      if (/^\/i\/bookmarks/i.test(path)) return 'bookmarks';
      if (/^\/(home)?$/i.test(path)) return 'home';
      if (/^\/explore/i.test(path)) return 'explore';
    } catch {}
    return 'other';
  }

  function computeOrderedSpotlights() {
    const bucket = getSpotlightRouteBucket(activeTabUrl);
    return SPOTLIGHT_TIPS.toSorted((a, b) => {
      const aAck = Boolean(spotlightAck[a.id]) ? 1 : 0;
      const bAck = Boolean(spotlightAck[b.id]) ? 1 : 0;
      if (aAck !== bAck) return aAck - bAck;
      const aIdx = a.routes.indexOf(bucket);
      const bIdx = b.routes.indexOf(bucket);
      const aScore = aIdx === -1 ? 99 : aIdx;
      const bScore = bIdx === -1 ? 99 : bIdx;
      return aScore - bScore;
    });
  }

  function renderSpotlightCard(recomputeOrder = false) {
    const card = document.getElementById('spotlightCard');
    if (!card) return;
    if (recomputeOrder || !spotlightOrder) {
      spotlightOrder = computeOrderedSpotlights();
      const firstUnack = spotlightOrder.findIndex((t) => !spotlightAck[t.id]);
      spotlightIdx = firstUnack >= 0 ? firstUnack : 0;
    }

    const total = spotlightOrder.length;
    const ackCount = spotlightOrder.filter((t) => Boolean(spotlightAck[t.id])).length;
    const allDone = ackCount >= total;
    card.setAttribute('data-collapsed', allDone && !spotlightForcedOpen ? 'true' : 'false');

    const summaryEl = document.getElementById('spotlightSummaryText');
    if (summaryEl) summaryEl.textContent = `${ackCount}/${total} tips explored`;

    const tip = spotlightOrder[((spotlightIdx % total) + total) % total];
    if (!tip) return;

    const isOn = tip.alwaysOn || (tip.isEnabled ? tip.isEnabled() : false);
    const titleEl = document.getElementById('spotlightTitle');
    const activePill = document.getElementById('spotlightActivePill');
    const counterEl = document.getElementById('spotlightCounter');
    const descEl = document.getElementById('spotlightDesc');
    const actionBtn = document.getElementById('spotlightActionBtn');

    if (titleEl) titleEl.textContent = tip.title;
    if (activePill) activePill.hidden = !isOn;
    if (counterEl) counterEl.textContent = `${((spotlightIdx % total) + total) % total + 1} / ${total}`;
    if (descEl) descEl.textContent = isOn ? tip.activeCue : tip.offDesc;
    if (actionBtn) {
      actionBtn.textContent = isOn ? 'Got it' : 'Enable';
      actionBtn.setAttribute('data-kind', isOn ? 'got-it' : 'enable');
      actionBtn.onclick = () => {
        if (!isOn && tip.enablePatch) {
          saveSetting(tip.enablePatch, true);
          renderSpotlightCard(false);
          return;
        }
        spotlightAck = { ...spotlightAck, [tip.id]: true };
        S.setSpotlightAck?.(spotlightAck);
        spotlightForcedOpen = false;
        const nextUnack = spotlightOrder.findIndex((t) => !spotlightAck[t.id]);
        if (nextUnack >= 0) spotlightIdx = nextUnack;
        renderSpotlightCard(false);
      };
    }
  }

  document.getElementById('spotlightPrevBtn')?.addEventListener('click', () => {
    if (!spotlightOrder) spotlightOrder = computeOrderedSpotlights();
    spotlightIdx = (spotlightIdx - 1 + spotlightOrder.length) % spotlightOrder.length;
    renderSpotlightCard(false);
  });

  document.getElementById('spotlightNextBtn')?.addEventListener('click', () => {
    if (!spotlightOrder) spotlightOrder = computeOrderedSpotlights();
    spotlightIdx = (spotlightIdx + 1) % spotlightOrder.length;
    renderSpotlightCard(false);
  });

  document.getElementById('spotlightViewBtn')?.addEventListener('click', () => {
    spotlightForcedOpen = true;
    spotlightIdx = 0;
    renderSpotlightCard(false);
  });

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
      const [loadedSettings, loadedSession, loadedNav, loadedSidebar, noticeValue, loadedSpotlightAck] = await Promise.all([
        S.getSettings(),
        S.getSessionState(),
        S.getDetectedNav(),
        S.getDetectedSidebar(),
        S.getNewNavNotice(),
        S.getSpotlightAck ? S.getSpotlightAck() : Promise.resolve({})
      ]);
      loadedNotice = noticeValue;
      settings = loadedSettings;
      sessionState = loadedSession;
      detectedNav = loadedNav;
      detectedSidebar = loadedSidebar;
      spotlightAck = loadedSpotlightAck || {};
      settingsReady = true;

      initStaticControls();
      setupListeners();
      applySubviewStack();
      detectCurrentTab();
      renderUI();
      updateSessionCardUI();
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

    S.onSessionStateChanged((nextState) => {
      sessionState = nextState;
      updateSessionCardUI();
    });

    S.onSettingsChanged((next) => {
      if (pendingSaves > 0 || (Date.now() - lastLocalSaveAt) < 250) return;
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
