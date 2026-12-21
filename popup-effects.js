/* Popup SVG icon registries, spring stepper, eye watcher, and About footer canvas. */
(() => {
  'use strict';

  const S = globalThis.BarefeedSchema;
  if (!S) return;

  const FEATURE_ICONS = Object.freeze({
    width: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12H3"/><path d="m17 8 4 4-4 4"/><path d="m7 8-4 4 4 4"/></svg>',
    sidebar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/></svg>',
    tabs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/><path d="M12 4v5"/></svg>',
    zen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/></svg>',
    font: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V4h16v3"/><path d="M12 4v16"/><path d="M8 20h8"/></svg>',
    plainText: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/><path d="m4 4 16 16"/></svg>',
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
    xLogo: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.742 21.75l-7.563-11.179 7.056-8.321h-2.456l-5.691 6.714-4.54-6.714H2.359l7.29 10.776L2.25 21.75h2.456l6.035-7.118 4.818 7.118h6.191-.008zM7.739 3.818L18.81 20.182h-2.447L5.29 3.818h2.447z"/></svg>',
    postBtn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    account: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"/><path d="m20.5 20.5-4.2-4.2"/></svg>',
    grokDrawer: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9.27 15.29l7.978-5.897c.391-.29.95-.177 1.137.272.98 2.369.542 5.215-1.41 7.169-1.951 1.954-4.667 2.382-7.149 1.406l-2.711 1.257c3.889 2.661 8.611 2.003 11.562-.953 2.341-2.344 3.066-5.539 2.388-8.42l.006.007c-.983-4.232.242-5.924 2.75-9.383.06-.082.12-.164.179-.248l-3.301 3.305v-.01L9.267 15.292M7.623 16.723c-2.792-2.67-2.31-6.801.071-9.184 1.761-1.763 4.647-2.483 7.166-1.425l2.705-1.25a7.808 7.808 0 0 0-1.829-1A8.975 8.975 0 0 0 5.984 5.83c-2.533 2.536-3.33 6.436-1.962 9.764 1.022 2.487-.653 4.246-2.34 6.022-.599.63-1.199 1.259-1.682 1.925l7.62-6.815"/></svg>',
    chatDrawer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
    toggle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="10" rx="5"/><circle cx="16" cy="12" r="2.5"/></svg>',
    timeline: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="6" rx="1.5"/><rect x="4" y="14" width="16" height="6" rx="1.5"/></svg>',
    navigation: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    sensitiveMedia: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>',
    imageZoom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"/><line x1="20.5" y1="20.5" x2="16.5" y2="16.5"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>',
    cockpit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>'
  });

  const FALLBACK_ICONS = Object.freeze({
    home: 'M12 1.696L.622 8.807l1.06 1.696L3 9.679V19.5C3 20.881 4.119 22 5.5 22h13c1.381 0 2.5-1.119 2.5-2.5V9.679l1.318.824 1.06-1.696L12 1.696z',
    explore: 'M10.25 3.75c-3.59 0-6.5 2.91-6.5 6.5s2.91 6.5 6.5 6.5c1.795 0 3.419-.726 4.596-1.904l4.781 4.781-1.414 1.414-4.781-4.781c-1.447 1.142-3.276 1.824-5.262 1.824-4.694 0-8.5-3.806-8.5-8.5s3.806-8.5 8.5-8.5 8.5 3.806 8.5 8.5c0 1.986-.682 3.815-1.824 5.262z',
    history: 'M18.5 7c0-.72 0-1.2-.03-1.56a2 2 0 0 0-.13-.62 1.5 1.5 0 0 0-.66-.66c-.1-.05-.26-.1-.62-.13S16.22 4 15.5 4h-7c-.72 0-1.2 0-1.56.03s-.52.08-.62.13a1.5 1.5 0 0 0-.66.66c-.05.1-.1.26-.13.62-.03.37-.03.84-.03 1.56v11.33l6.5-3.46 6.5 3.46zm2 14.67L12 17.13l-8.5 4.54V7q-.01-1.03.04-1.72c.04-.48.12-.94.34-1.37a3.5 3.5 0 0 1 1.53-1.53c.43-.22.89-.3 1.37-.34q.7-.05 1.72-.04h7q1.02-.01 1.72.04c.48.04.94.12 1.37.34.66.34 1.2.87 1.53 1.53.22.43.3.89.34 1.37q.05.7.04 1.72z',
    generic: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12zm0 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z'
  });

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const SAFE_SVG_TAGS = S.SAFE_SVG_TAGS;
  const SAFE_SVG_ATTRS = new Set(S.SAFE_SVG_ATTRS);
  const svgParser = new DOMParser();
  const svgTemplateCache = new Map();

  function stepSpring(s, target, stiffness, damping, mass, subDt) {
    const accel = ((target - s.pos) * stiffness - s.vel * damping) / mass;
    s.vel += accel * subDt;
    s.pos += s.vel * subDt;
  }

  function replaceSvgContent(container, svgMarkup) {
    if (!container) return;
    if (!svgMarkup || typeof svgMarkup !== 'string') {
      container.replaceChildren();
      return;
    }
    const normalized = /\bxmlns\s*=/.test(svgMarkup)
      ? svgMarkup
      : svgMarkup.replace(/<svg\b/i, `<svg xmlns="${SVG_NS}"`);
    let template = svgTemplateCache.get(normalized);
    if (!template) {
      const doc = svgParser.parseFromString(normalized, 'image/svg+xml');
      const root = doc.documentElement;
      if (!root || root.namespaceURI !== SVG_NS || doc.querySelector('parsererror')) {
        container.replaceChildren();
        return;
      }
      template = root;
      svgTemplateCache.set(normalized, template);
    }
    container.replaceChildren(document.importNode(template, true));
  }

  function createSvg(liveIcon, key) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('fill', 'currentColor');
    if (liveIcon?.shapes?.length) {
      const vb = typeof liveIcon.viewBox === 'string' && /^[\d.\s-]+$/.test(liveIcon.viewBox)
        ? liveIcon.viewBox
        : '0 0 24 24';
      svg.setAttribute('viewBox', vb);
      for (const sh of liveIcon.shapes) {
        if (!sh || !SAFE_SVG_TAGS.has(sh.tag)) continue;
        const el = document.createElementNS(SVG_NS, sh.tag);
        for (const [k, v] of Object.entries(sh.attrs || {})) {
          if (SAFE_SVG_ATTRS.has(k)) el.setAttribute(k, String(v));
        }
        svg.appendChild(el);
      }
      return svg;
    }
    svg.setAttribute('viewBox', '0 0 24 24');
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', FALLBACK_ICONS[key] || FALLBACK_ICONS.generic);
    svg.appendChild(path);
    return svg;
  }

  function createEyeWatcher({ root, frameEl = null, isActive = null, pausedSquint = false, prefersReducedMotion = () => false } = {}) {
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
        if (!document.hidden && (!isActive || isActive())) { blinkStart = performance.now(); start(); }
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

    draw(performance.now());
    scheduleBlink(2200);

    return {
      pokeBlink() {
        if (prefersReducedMotion()) return;
        blinkStart = performance.now();
        start();
      },
      syncPausedSquint() {
        if (!pausedSquint) return;
        draw(performance.now());
        start();
      }
    };
  }

  /** Mounts the About footer eye watcher and wake-dot canvas; returns `{ redrawAscii, resetRects }`. */
  function initAboutFooter({ prefersReducedMotion = () => false } = {}) {
    const aboutWrap = document.getElementById('settingsAboutFooter');
    const aboutWake = document.getElementById('aboutWakeCanvas');
    const aboutEyes = document.getElementById('aboutEyes');
    if (!aboutWrap || !aboutWake || !aboutEyes) return { redrawAscii: null, resetRects: null };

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

        const rx = (c.x - CX) / (W * 0.72);
        const ry = (c.y - (CY + 48)) / (H * 0.68);
        const radialDist = Math.hypot(rx, ry);
        const semiFade = smooth01((1.45 - radialDist) / 0.85);
        const topFade = smooth01(c.y / 88);
        const edgeFade = semiFade * topFade * textFade;

        const restAlpha = 0.095 * edgeFade;
        const alpha = Math.max(restAlpha, energy * 0.82 * edgeFade);
        if (alpha < 0.015) continue;

        const ch = energy > 0.08
          ? RAMP[Math.min(RAMP.length - 1, Math.floor(energy * RAMP.length))]
          : '·';

        if (energy > 0.06) {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(c.x + c.vx * 2, c.y + c.vy * 2);
          ctx.rotate(c.vx * 0.38 + c.vy * 0.16);
          ctx.fillText(ch, 0, 0);
          ctx.restore();
        } else {
          ctx.globalAlpha = alpha;
          ctx.fillText(ch, c.x, c.y);
        }
      }

      if (stillActive && !prefersReducedMotion()) {
        raf = requestAnimationFrame(renderSolidIconWake);
      }
    }

    const redrawAscii = () => {
      cachedInkColor = getComputedStyle(document.documentElement).getPropertyValue('--bw-ink').trim() || '#ffffff';
      renderSolidIconWake();
    };
    renderSolidIconWake();

    const viewBackupEl = document.getElementById('viewBackup');
    const wakeHitTarget = viewBackupEl || aboutWrap;
    const aboutWatcher = createEyeWatcher({
      root: aboutEyes,
      frameEl: wakeHitTarget,
      prefersReducedMotion,
      isActive: () => document.body.getAttribute('data-subview') === 'backup'
    });

    let cachedWrapRect = null;
    let cachedWakeRect = null;

    const refreshAboutRects = () => {
      cachedWrapRect = aboutWrap.getBoundingClientRect();
      cachedWakeRect = aboutWake.getBoundingClientRect();
      if (syncWakeCanvasSize(false)) renderSolidIconWake();
    };

    const clearCachedAboutRects = () => {
      cachedWrapRect = null;
      cachedWakeRect = null;
    };

    const invalidateAboutRects = () => {
      clearCachedAboutRects();
      if (syncWakeCanvasSize(false)) renderSolidIconWake();
    };

    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(invalidateAboutRects);
      ro.observe(aboutWrap);
    }

    wakeHitTarget.addEventListener('pointerenter', refreshAboutRects, { passive: true });
    if (viewBackupEl) {
      viewBackupEl.addEventListener('scroll', clearCachedAboutRects, { passive: true });
    }
    window.addEventListener('resize', invalidateAboutRects, { passive: true });

    wakeHitTarget.addEventListener('pointermove', (e) => {
      if (prefersReducedMotion()) return;
      if (!cachedWrapRect || !cachedWakeRect) refreshAboutRects();
      if (!cachedWakeRect || !cachedWakeRect.width || !cachedWakeRect.height) return;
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
      if (!raf && !prefersReducedMotion()) raf = requestAnimationFrame(renderSolidIconWake);
    });

    aboutWrap.addEventListener('click', (e) => {
      if (prefersReducedMotion()) return;
      const wakeRect = cachedWakeRect || aboutWake.getBoundingClientRect();
      if (!wakeRect || !wakeRect.width || !wakeRect.height) return;
      const rx = ((e.clientX - wakeRect.left) / wakeRect.width) * W;
      const ry = ((e.clientY - wakeRect.top) / wakeRect.height) * H;
      ripples.push({ x: rx, y: ry, radius: 14, strength: 1 });
      aboutWatcher?.pokeBlink();
      if (!raf) raf = requestAnimationFrame(renderSolidIconWake);
    });

    return { redrawAscii, resetRects: invalidateAboutRects };
  }

  globalThis.BarefeedPopupEffects = Object.freeze({
    FEATURE_ICONS,
    FALLBACK_ICONS,
    stepSpring,
    replaceSvgContent,
    createSvg,
    createEyeWatcher,
    initAboutFooter
  });
})();
