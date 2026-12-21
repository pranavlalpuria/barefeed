/* Core X.com controller for root attributes, DOM updates, links, and shortcuts. */
(() => {
  'use strict';

  const S = globalThis.BarefeedSchema;
  if (!S) return;

  // === SECTION: Selectors & State ===

  const L = globalThis.BarefeedLandmarks;
  if (!L) return;
  const SELECTORS = L.SELECTORS;

  const TL = globalThis.BarefeedTimeline;
  if (!TL) return;

  const ZERO_FLASH_NAV_ATTRS = Object.freeze({
    home: 'data-bf-hide-nav-home',
    explore: 'data-bf-hide-nav-explore',
    notifications: 'data-bf-hide-nav-notifications',
    messages: 'data-bf-hide-nav-messages',
    calls: 'data-bf-hide-nav-calls',
    follow: 'data-bf-hide-nav-follow',
    grok: 'data-bf-hide-nav-grok',
    lists: 'data-bf-hide-nav-lists',
    history: 'data-bf-hide-nav-history',
    communities: 'data-bf-hide-nav-communities',
    premium: 'data-bf-hide-nav-premium',
    verifiedOrgs: 'data-bf-hide-nav-verified-orgs',
    jobs: 'data-bf-hide-nav-jobs',
    creatorStudio: 'data-bf-hide-nav-creator-studio',
    articles: 'data-bf-hide-nav-articles',
    profile: 'data-bf-hide-nav-profile'
  });

  const FONT_STACKS = Object.freeze({
    default: 'TwitterChirp, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    system: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    serif: 'ui-serif, Georgia, "Times New Roman", Times, serif',
    mono: 'ui-monospace, "SF Mono", Consolas, Menlo, Monaco, monospace'
  });

  const SAFE_SVG_TAGS = S.SAFE_SVG_TAGS;
  const SAFE_SVG_ATTRS = S.SAFE_SVG_ATTRS;

  const HOME_ROUTE_RE = /^\/(home)?$/i;
  const UNREAD_TITLE_RE = /^\(\d+\+?\)\s*/;

  let prePaperSnapshot = null;

  let settings = S.sanitizeSettings(null);
  let previewSettings = null;
  let lastPathname = location.pathname;
  // Incremented by every broadcast applySettingsUpdate. Startup getSettings()
  // compares against this so a slow load never overwrites newer updates.
  let settingsUpdateSeq = 0;
  // Refresh scroll-drift guard: browser restoration and initial layout collapse
  // can leave the page scrolled past the composer. Snap small drifts back to the
  // top after the first tick, unless the user scrolled, used bfcache, or started deep.
  let userScrolledDuringLoad = false;
  let initialScrollResetDone = false;
  let initialScrollRestoration = null;
  let scrollGuardActive = false;
  const markScrollKey = (e) => {
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End'].includes(e.key)) userScrolledDuringLoad = true;
  };
  const markUserScrolled = () => { userScrolledDuringLoad = true; };
  const markBfcacheRestore = (e) => {
    // Bfcache restore: keep the browser-restored position untouched.
    if (e.persisted) userScrolledDuringLoad = true;
  };

  function armInitialScrollGuard() {
    if (initialScrollResetDone || scrollGuardActive) return;
    scrollGuardActive = true;
    try {
      if ('scrollRestoration' in history) {
        initialScrollRestoration = history.scrollRestoration;
        history.scrollRestoration = 'manual';
      }
    } catch {}
    addEventListener('wheel', markUserScrolled, { passive: true, capture: true });
    addEventListener('touchmove', markUserScrolled, { passive: true, capture: true });
    addEventListener('keydown', markScrollKey, { capture: true });
    addEventListener('pageshow', markBfcacheRestore, { once: true });
    scrollGuardTimer = setTimeout(releaseInitialScrollGuard, 5000);
  }

  function releaseInitialScrollGuard() {
    if (scrollGuardTimer) {
      clearTimeout(scrollGuardTimer);
      scrollGuardTimer = 0;
    }
    if (!scrollGuardActive) return;
    scrollGuardActive = false;
    if (initialScrollRestoration !== null) {
      try { history.scrollRestoration = initialScrollRestoration; } catch {}
      initialScrollRestoration = null;
    }
    removeEventListener('wheel', markUserScrolled, { capture: true });
    removeEventListener('touchmove', markUserScrolled, { capture: true });
    removeEventListener('keydown', markScrollKey, { capture: true });
    removeEventListener('pageshow', markBfcacheRestore);
  }

  function maybeResetInitialScroll() {
    if (initialScrollResetDone) return;
    if (!document.querySelector('main')) return;
    initialScrollResetDone = true;
    releaseInitialScrollGuard();
    if (userScrolledDuringLoad) return;
    const y = window.scrollY;
    if (y > 0 && y <= window.innerHeight) window.scrollTo(0, 0);
  }
  let lastSavedNavSignature = '';
  let lastSavedSidebarSignature = '';

  let rawTitle = document.title || '';
  let isUpdatingTitle = false;
  // Last title we wrote ourselves. The title watcher also fires for our own
  // writes (async, after isUpdatingTitle clears); without this it overwrites
  // the saved original with the stripped title and the count is lost.
  let lastOwnTitleWrite = '';
  let titleObserver = null;
  let observedTitleEl = null;
  let domObserver = null;
  let observedRoot = null;
  let drawerResizeObserver = null;
  let observedLaunchers = new Set();
  let scrollGuardTimer = 0;
  let lastDrawerReserve = '';
  let rafScheduled = false;
  let rafId = 0;
  // Bounded pre-paint stamp passes per frame (see observer) so recycled
  // or late-mounted rows collapse before paint without risking runaway loops.
  const MAX_EARLY_STAMP_PASSES = 6;
  let earlyStampPasses = 0;
  let toastTimer = null;

  const dirty = {
    nav: true,
    hug: true,
    sidebar: true,
    menu: true,
    timeline: true,
    dm: true,
    links: true,
    fullTimeline: true,
    fullLinks: true
  };
  const dirtyCells = new Set();
  const pendingLinkRoots = new Set();

  function markAllDirty(full = true) {
    dirty.nav = dirty.hug = dirty.sidebar = dirty.menu = dirty.timeline = dirty.dm = dirty.links = true;
    if (full) {
      dirty.fullTimeline = true;
      dirty.fullLinks = true;
      dirtyCells.clear();
      pendingLinkRoots.clear();
    }
  }

  let lastCachedXDark = null;
  try {
    const storedDark = window.localStorage.getItem('bf_x_dark_cache_v1');
    if (storedDark === '1') lastCachedXDark = true;
    else if (storedDark === '0') lastCachedXDark = false;
  } catch {}
  let lastSearchFitsWidth = -1;
  let lastSearchFitsTimeline = -1;
  let lastViewportSearchFits = null;
  let lastCheckedThemeKey = '';
  let bodyWasMissingForDarkCheck = false;

  function readLocalCache() {
    try {
      const raw = window.localStorage.getItem(S.CACHE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function writeLocalCache(data) {
    try {
      window.localStorage.setItem(S.CACHE_KEY, JSON.stringify(data));
    } catch {}
  }

  function getRouteName(path) {
    return L.isWideFullPage() ? 'exempt' : L.getRouteName(path);
  }



  function runSafe(fn) {
    try {
      fn();
    } catch {}
  }

  const MODAL_SELECTOR = '[role="dialog"], [aria-modal="true"], [data-slot="xds-modal-surface"], [role="alertdialog"], [data-app-frame][aria-hidden="true"], [data-app-frame][data-base-ui-inert]';
  let lastNonModalRoute = '';
  let lastNonModalMain = null;
  let lastNonModalSection = null;

  function updateRouteAttribute(allowCommit = true) {
    const root = document.documentElement;
    const currentRoute = root.getAttribute('data-bf-route');
    const nextRoute = getRouteName(location.pathname);
    const main = document.querySelector('main');
    const hasModal = Boolean(document.querySelector(MODAL_SELECTOR));
    const sameBackgroundSection = Boolean(
      lastNonModalSection &&
      main &&
      main === lastNonModalMain &&
      main.contains(lastNonModalSection)
    );

    // Popovers/modals (Reply, Compose, Settings, Share, Premium) change the URL
    // while keeping the background <main> and its <section> mounted. Keep the
    // background route when a modal is open, or when the previous <section> is
    // still mounted on an 'other' route (e.g. /compose/post, /settings,
    // /i/premium_sign_up) during multi-frame transitions.
    let route;
    if ((hasModal || (sameBackgroundSection && nextRoute === 'other')) && main && main === lastNonModalMain && lastNonModalRoute) {
      route = lastNonModalRoute;
    } else {
      route = nextRoute;
      if (!hasModal && allowCommit) {
        lastNonModalRoute = route;
        lastNonModalMain = main;
        lastNonModalSection = main?.querySelector('section') || null;
      }
    }

    if (currentRoute !== route) {
      root.setAttribute('data-bf-route', route);
      dirty.timeline = true;
      dirty.fullTimeline = true;
    }
  }

  function getCollapsedDrawerLaunchers() {
    const out = [];
    const seen = new Set();
    const candidates = document.querySelectorAll(
      'button[data-slot="xds-dock-launcher"], [data-testid="GrokDrawer"] button, [data-testid="chat-drawer-root"] button'
    );
    for (const el of candidates) {
      if (seen.has(el)) continue;
      seen.add(el);
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      // Ignore expanded pop-up dialogs; only measure collapsed launcher buttons.
      if (r.width > 0 && r.width <= 200 && r.height > 0 && r.height <= 120) {
        out.push({ el, rect: r });
      }
    }
    return out;
  }

  function syncDrawerReserve(active = previewSettings || settings) {
    const root = document.documentElement;
    if (!root) return;

    let reservePx = 16;
    if (active.enabled && !active.zenThreadMode && (active.showGrokDrawer || active.showChatDrawer)) {
      const launchers = getCollapsedDrawerLaunchers();
      if (launchers.length > 0) {
        let maxFromRight = 0;
        for (const { rect } of launchers) {
          const fromRight = Math.max(0, window.innerWidth - rect.left);
          if (fromRight > maxFromRight) maxFromRight = fromRight;
        }
        reservePx = Math.max(16, Math.ceil(maxFromRight + 16));
        if (typeof ResizeObserver === 'function') {
          if (!drawerResizeObserver) {
            drawerResizeObserver = new ResizeObserver(() => {
              syncDrawerReserve(previewSettings || settings);
            });
          }
          const nextLaunchers = new Set(launchers.map((item) => item.el));
          let changed = nextLaunchers.size !== observedLaunchers.size;
          if (!changed) {
            for (const el of nextLaunchers) {
              if (!observedLaunchers.has(el)) { changed = true; break; }
            }
          }
          if (changed) {
            drawerResizeObserver.disconnect();
            for (const el of nextLaunchers) drawerResizeObserver.observe(el);
            observedLaunchers = nextLaunchers;
          }
        }
      } else {
        if (drawerResizeObserver && observedLaunchers.size > 0) {
          drawerResizeObserver.disconnect();
          observedLaunchers.clear();
        }
        // Before #layers mounts at document_start, reserve standard 84px to avoid a jump.
        reservePx = document.querySelector('#layers') ? 16 : 84;
      }
    } else if (drawerResizeObserver && observedLaunchers.size > 0) {
      drawerResizeObserver.disconnect();
      observedLaunchers.clear();
    }

    const val = `${reservePx}px`;
    if (val !== lastDrawerReserve) {
      lastDrawerReserve = val;
      root.style.setProperty('--bf-drawer-reserve', val);
    }
  }

  function syncDynamicRootAttrs(forceCheck = false) {
    const root = document.documentElement;
    if (!root) return;

    const active = previewSettings || settings;
    syncDrawerReserve(active);
    const winW = window.innerWidth;
    const tlW = active.timelineWidth;
    if (forceCheck || winW !== lastSearchFitsWidth || tlW !== lastSearchFitsTimeline || lastViewportSearchFits === null) {
      lastSearchFitsWidth = winW;
      lastSearchFitsTimeline = tlW;
      const searchFits = String(winW - tlW >= 300);
      lastViewportSearchFits = searchFits;
      if (root.getAttribute('data-bf-search-fits') !== searchFits) {
        root.setAttribute('data-bf-search-fits', searchFits);
      }
    }

    const scheme = root.style.colorScheme || '';
    const xTheme = root.getAttribute('data-theme') || '';
    const themeKey = `${xTheme}|${scheme}`;
    const hasBody = Boolean(document.body);
    const shouldCheckDark =
      forceCheck ||
      themeKey !== lastCheckedThemeKey ||
      (bodyWasMissingForDarkCheck && hasBody) ||
      lastCachedXDark === null;

    let isXDark = lastCachedXDark === true;
    if (shouldCheckDark) {
      lastCheckedThemeKey = themeKey;
      const resolved = L.resolveXDark();
      if (resolved !== null) {
        isXDark = resolved;
        bodyWasMissingForDarkCheck = false;
      } else {
        bodyWasMissingForDarkCheck = !hasBody;
      }
    }

    if ((hasBody || scheme === 'dark') && isXDark !== lastCachedXDark) {
      lastCachedXDark = isXDark;
      try { localStorage.setItem('bf_x_dark_cache_v1', isXDark ? '1' : '0'); } catch {}
    }

    const darkStr = String(isXDark);
    if (root.getAttribute('data-bf-x-dark') !== darkStr) {
      root.setAttribute('data-bf-x-dark', darkStr);
    }
  }

  function applySettingsToRoot() {
    const root = document.documentElement;
    if (!root) return;
    const active = previewSettings || settings;

    const attrs = {
      'data-bf-enabled': active.enabled,
      'data-bf-mode': active.activeMode || 'bare',
      'data-bf-header-tabs': active.headerTabs,
      'data-bf-show-right-sidebar': active.showRightSidebar,
      'data-bf-feed-mode': active.feedMode,
      'data-bf-zen-thread': active.zenThreadMode,
      'data-bf-hide-timeline-borders': active.hideTimelineBorders,
      'data-bf-hide-post-borders': active.hidePostBorders,
      'data-bf-font-family': active.fontFamily,
      'data-bf-custom-font-size': active.fontSize !== 100,
      'data-bf-hide-engagements': active.hideEngagements,
      'data-bf-hide-reply-count': active.hideReplyCount,
      'data-bf-hide-repost-count': active.hideRepostCount,
      'data-bf-hide-like-count': active.hideLikeCount,
      'data-bf-hide-view-counts': active.hideViewCounts,
      'data-bf-hide-follower-counts': active.hideFollowerCounts,
      'data-bf-hide-verified-badges': active.hideVerifiedBadges,
      'data-bf-hide-company-badges': active.hideCompanyBadges,
      'data-bf-hide-promoted': active.hidePromotedPosts,
      'data-bf-hide-upgrade-nags': active.hideUpgradeNags,
      'data-bf-hide-verified-nags': active.hideVerifiedNags,
      'data-bf-hide-analytics-upsells': active.hideAnalyticsUpsells,
      'data-bf-hide-creator-subs': active.hideCreatorSubs,
      'data-bf-hide-suggestions': active.hideTopicsToFollow,
      'data-bf-hide-discover-more': active.hideDiscoverMore,
      'data-bf-hide-live-spaces': active.hideLiveSpaces,
      'data-bf-hide-inline-composer': active.hideInlineComposer,
      'data-bf-hide-post-grok': active.hidePostGrok,
      'data-bf-hide-edit-image': active.hideEditImage,
      'data-bf-hide-new-posts-pill': active.hideNewPostsPill,
      'data-bf-hide-home-reposts': active.hideHomeReposts,
      'data-bf-hover-post-actions': active.hoverPostActions,
      'data-bf-image-zoom': active.imageZoom,
      'data-bf-auto-show-sensitive': active.autoShowSensitiveMedia,
      'data-bf-hide-unread-badges': active.hideUnreadBadges,
      'data-bf-nav-labels': active.navLabels,
      'data-bf-nav-spacing': active.navSpacing,
      'data-bf-center-nav': active.centerNavVertically,
      'data-bf-show-post-button': active.showPostButton,
      'data-bf-show-x-logo': active.showXLogo,
      'data-bf-show-account-switcher': active.showAccountSwitcher,
      'data-bf-avatar-opens-profile': active.avatarOpensProfile,
      'data-bf-show-search-bar': active.showSearchBar,
      'data-bf-transparent-search': active.transparentSearchBar,
      'data-bf-show-grok-drawer': active.showGrokDrawer,
      'data-bf-show-chat-drawer': active.showChatDrawer,
      'data-bf-strip-tracking': active.stripTrackingParams,
      'data-bf-unshorten-tco': active.unshortenTcoLinks,
      'data-bf-plain-post-text': active.plainPostText
    };

    for (const [navKey, attrName] of Object.entries(ZERO_FLASH_NAV_ATTRS)) {
      attrs[attrName] = Boolean(active.hiddenNavKeys[navKey]);
    }

    for (const [k, v] of Object.entries(attrs)) {
      const str = String(v);
      if (root.getAttribute(k) !== str) root.setAttribute(k, str);
    }

    root.style.setProperty('--bf-timeline-width', `${active.timelineWidth}px`);
    // Isolate cross-module helpers so one error never aborts observer sync below.
    runSafe(() => syncDynamicRootAttrs(true));
    runSafe(() => { if (!active.enabled || !active.imageZoom) globalThis.BarefeedZoom?.resetAll(true); });
    runSafe(() => globalThis.BarefeedZoom?.syncListeners(Boolean(active.enabled && active.imageZoom)));
    runSafe(() => { if (!active.enabled || !active.unshortenTcoLinks) restoreTcoLinks(); });
    runSafe(() => cleanupFeatureArtifacts(active));
    root.style.setProperty('--bf-font-family', FONT_STACKS[active.fontFamily] || FONT_STACKS.default);
    root.style.setProperty('--bf-font-size', `${active.fontSize}%`);

    updateRouteAttribute();
    if (active.enabled) runSafe(() => L.tagLayoutLandmarks());
    runSafe(() => applyNavOrder(active));
    runSafe(syncDocumentTitle);

    if (!active.enabled) {
      initialScrollResetDone = true;
      releaseInitialScrollGuard();
      stopObserver();
    } else if (document.readyState !== 'loading') {
      startObserver();
    }
  }

  // === SECTION: Right Sidebar Discovery ===

  function classifySidebarModules(sidebar = document.querySelector(SELECTORS.sidebarCol)) {
    if (!sidebar) return;

    const active = previewSettings || settings;
    const searchForm = sidebar.querySelector(SELECTORS.searchForm);
    const hasSearch = String(Boolean(searchForm));
    if (sidebar.dataset.bfHasSearch !== hasSearch) sidebar.dataset.bfHasSearch = hasSearch;

    if (active.enabled && !active.showRightSidebar && searchForm) {
      let curr = searchForm;
      while (curr && curr !== sidebar) {
        if (curr.dataset.bfSidebarDrop) delete curr.dataset.bfSidebarDrop;
        if (curr.dataset.bfSearchKeep !== 'true') curr.dataset.bfSearchKeep = 'true';
        curr = curr.parentElement;
      }
      curr = searchForm;
      while (curr && curr.parentElement && curr.parentElement !== sidebar) {
        const parent = curr.parentElement;
        if (curr !== searchForm) {
          for (const sibling of parent.children) {
            if (sibling === curr) continue;
            const isDropdown =
              sibling.getAttribute('role') === 'listbox' ||
              Boolean(sibling.querySelector('[role="listbox"], [data-testid*="typeahead" i]'));
            if (isDropdown) {
              if (sibling.dataset.bfSidebarDrop) delete sibling.dataset.bfSidebarDrop;
              if (sibling.dataset.bfSearchKeep !== 'true') sibling.dataset.bfSearchKeep = 'true';
              continue;
            }
            if (sibling.dataset.bfSearchKeep) delete sibling.dataset.bfSearchKeep;
            if (sibling.dataset.bfSidebarDrop !== 'true') sibling.dataset.bfSidebarDrop = 'true';
          }
        }
        curr = parent;
      }
    }

    const discoveredCards = [];
    const seenKeys = new Set();
    const stackSiblings = [];
    if (searchForm) {
      let c = searchForm;
      while (c && c.parentElement && c.parentElement !== sidebar) {
        if (c !== searchForm && c.parentElement.children.length > 2) {
          for (const sib of c.parentElement.children) {
            if (sib !== c && sib.getAttribute('role') !== 'listbox' && !sib.querySelector('[role="listbox"], [data-testid*="typeahead" i]')) {
              stackSiblings.push(sib);
            }
          }
          break;
        }
        c = c.parentElement;
      }
    }

    const candidates = stackSiblings.length
      ? stackSiblings
      : [...sidebar.querySelectorAll('section, aside, nav[data-bf-sidebar-footer="true"], nav:has(a[href*="tos"], a[href*="privacy"], a[href*="rules"]), div > div > div > div')];

    for (const el of candidates) {
      if (el.querySelector(SELECTORS.searchForm)) continue;
      if (el.parentElement?.closest('[data-bf-sb-card]')) continue;
      if (!stackSiblings.length && el.tagName === 'DIV' && el.querySelectorAll('section, aside, nav[data-bf-sidebar-footer="true"], h2, h3, [role="heading"]').length > 1) continue;

      const info = L.identifySidebarCard(el);
      if (!info) continue;

      let cardRoot = el;
      while (
        cardRoot.parentElement &&
        cardRoot.parentElement !== sidebar &&
        !cardRoot.parentElement.querySelector(SELECTORS.searchForm) &&
        cardRoot.parentElement.children.length === 1
      ) {
        cardRoot = cardRoot.parentElement;
      }

      if (cardRoot.dataset.bfSbCard !== info.key) cardRoot.dataset.bfSbCard = info.key;
      const shouldHide = Boolean(active.hiddenSidebarKeys[info.key]);
      const hideStr = shouldHide ? 'true' : 'false';
      if (cardRoot.dataset.bfSbHidden !== hideStr) cardRoot.dataset.bfSbHidden = hideStr;

      if (!seenKeys.has(info.key)) {
        seenKeys.add(info.key);
        discoveredCards.push({ key: info.key, label: info.label, order: discoveredCards.length });
      }
    }

    if (discoveredCards.length) {
      const sig = discoveredCards.map((c) => `${c.order}:${c.key}:${c.label}`).join('|');
      if (sig !== lastSavedSidebarSignature) {
        lastSavedSidebarSignature = sig;
        S.setDetectedSidebar({ items: discoveredCards, updatedAt: Date.now() });
      }
    }

    const markPromo = active.enabled && active.hidePromotedPosts;
    if (markPromo || sidebar.querySelector('[data-bf-hidden="promoted"]')) {
      for (const row of sidebar.querySelectorAll('[data-navigation-stop][data-href]')) {
        const isPromo = markPromo && Boolean(row.querySelector('svg[data-icon*="rocket" i], use[href*="rocket" i], a[href*="twclid="]'));
        if (isPromo) {
          if (row.dataset.bfHidden !== 'promoted') row.dataset.bfHidden = 'promoted';
        } else if (row.dataset.bfHidden === 'promoted') {
          delete row.dataset.bfHidden;
        }
      }
    }
  }

  // === SECTION: Left Navigation Sync ===

  function cleanNavLabel(el) {
    const labelSpan = el.querySelector('div > div:nth-child(2) span, :scope > span > span:nth-child(2)');
    if (labelSpan && labelSpan.textContent.trim()) return labelSpan.textContent.trim();

    const aria = (el.getAttribute('aria-label') || '').trim();
    if (aria) {
      return aria.replace(/\s*\([^)]*\d+[^)]*\)\s*/g, '').trim();
    }

    for (const s of el.querySelectorAll('span')) {
      const txt = s.textContent.trim();
      if (txt && !/^\d+\+?$/.test(txt)) return txt;
    }
    return '';
  }

  // The ··· icon lives inside the account button; stop climbing before any
  // container that also holds the name/handle text or avatar.
  function getAccountDotsTarget(accountBtn) {
    if (!accountBtn) return null;
    const icon = accountBtn.querySelector('svg[data-icon="icon-more-dots-hor"], use[href="#icon-more-dots-hor"]');
    if (!icon) return null;
    let dotsTarget = icon.closest('svg') || icon;
    while (
      dotsTarget.parentElement &&
      dotsTarget.parentElement !== accountBtn &&
      !dotsTarget.parentElement.textContent.trim() &&
      !dotsTarget.parentElement.querySelector('img, [data-slot*="avatar" i]')
    ) {
      dotsTarget = dotsTarget.parentElement;
    }
    return dotsTarget;
  }

  function tagPrimaryChrome(refs = null) {
    const nav = refs && 'nav' in refs ? refs.nav : L.getPrimaryNav();
    if (!nav) {
      clearAttrs(
        '[data-bf-primary-nav], [data-bf-account-menu], [data-bf-account-dots]',
        ['data-bf-primary-nav', 'data-bf-account-menu', 'data-bf-account-dots']
      );
    } else {
      if (nav.dataset.bfPrimaryNav !== 'true') nav.dataset.bfPrimaryNav = 'true';
      const railRoot = nav.closest('header[role="banner"]') || nav.parentElement?.parentElement;
      if (railRoot) {
        const acctBtn = L.findAccountMenu(nav, railRoot);
        if (acctBtn && acctBtn.dataset.bfAccountMenu !== 'true') {
          acctBtn.dataset.bfAccountMenu = 'true';
        }
        if (acctBtn) {
          const dotsTarget = getAccountDotsTarget(acctBtn);
          if (dotsTarget && dotsTarget.dataset.bfAccountDots !== 'true') {
            dotsTarget.dataset.bfAccountDots = 'true';
          }
        }
      }
    }

    const sidebar = refs && 'sidebar' in refs ? refs.sidebar : document.querySelector(SELECTORS.sidebarCol);
    if (sidebar) {
      for (const n of sidebar.querySelectorAll('nav')) {
        if (L.isFooterNav(n) && n.dataset.bfSidebarFooter !== 'true') {
          n.dataset.bfSidebarFooter = 'true';
        }
      }
    }

    for (const dock of document.querySelectorAll('button[data-slot="xds-dock-launcher"]')) {
      const icon = L.getSvgIconName(dock);
      let kind = '';
      if (icon.includes('grok')) kind = 'grok';
      else if (/(chat|message|dm|mail|envelope)/.test(icon)) kind = 'chat';
      if (kind && dock.dataset.bfDock !== kind) dock.dataset.bfDock = kind;
    }
  }

  function extractSafeSvg(el) {
    const svg = el.querySelector('svg');
    if (!svg) return null;
    let viewBox = svg.getAttribute('viewBox') || '0 0 24 24';
    const shapes = [];
    const collectShapes = (rootNode) => {
      for (const node of rootNode.querySelectorAll('path, circle, rect, polygon, polyline, line, ellipse')) {
        if (shapes.length >= 10) break;
        const tag = node.tagName.toLowerCase();
        if (!SAFE_SVG_TAGS.has(tag)) continue;
        const attrs = {};
        for (const a of SAFE_SVG_ATTRS) {
          const val = node.getAttribute(a);
          if (val !== null) attrs[a] = val;
        }
        if (Object.keys(attrs).length) shapes.push({ tag, attrs });
      }
    };
    collectShapes(svg);
    if (!shapes.length) {
      for (const useEl of svg.querySelectorAll('use')) {
        const href = useEl.getAttribute('href') || useEl.getAttribute('xlink:href') || '';
        if (!href.startsWith('#')) continue;
        const sym = document.getElementById(href.slice(1));
        if (!sym) continue;
        if (sym.getAttribute('viewBox')) viewBox = sym.getAttribute('viewBox');
        collectShapes(sym);
        if (shapes.length) break;
      }
    }
    return shapes.length ? { viewBox, shapes } : null;
  }

  async function checkNewNavItems(discovered) {
    const known = await S.getKnownNav();
    if (!Array.isArray(known) || !known.length) {
      await S.setKnownNav(discovered.map((d) => d.key));
      return;
    }
    const knownSet = new Set(known);
    const added = discovered.filter((d) => !knownSet.has(d.key) && !settings.hiddenNavKeys[d.key]);
    if (!added.length) return;

    await S.setKnownNav([...new Set([...known, ...added.map((d) => d.key)])]);
    const existing = await S.getNewNavNotice();
    const prevItems = Array.isArray(existing?.items) ? existing.items : [];
    const byKey = new Map(prevItems.map((i) => [i.key, i]));
    for (const item of added) {
      byKey.set(item.key, { key: item.key, label: item.label, icon: item.icon });
    }
    await S.setNewNavNotice({ items: [...byKey.values()], seenCount: 0 });
  }

  function scanAndSyncNavItems(nav = L.getPrimaryNav()) {
    if (!nav) return;

    const active = previewSettings || settings;
    const discovered = [];
    const seen = new Set();

    for (const el of nav.querySelectorAll('a, button, [role="link"], [role="button"]')) {
      if (el.closest('#layers, [role="menu"], [data-testid="Dropdown"], [role="dialog"], footer')) continue;
      if (el.parentElement?.closest('nav :is(a, button, [role="link"], [role="button"])')) continue;
      const rawLabel = cleanNavLabel(el);
      const key = L.identifyNavKey(el, rawLabel);
      if (!key) continue;

      const finalLabel = rawLabel || key.charAt(0).toUpperCase() + key.slice(1);
      if (el.dataset.bfNavItem !== key) el.dataset.bfNavItem = key;
      if (el.dataset.bfNavLabel !== finalLabel) el.dataset.bfNavLabel = finalLabel;

      const hiddenAttr = active.hiddenNavKeys[key] ? 'true' : 'false';
      if (el.dataset.bfNavHidden !== hiddenAttr) el.dataset.bfNavHidden = hiddenAttr;

      if (!seen.has(key)) {
        seen.add(key);
        discovered.push({
          key,
          label: finalLabel,
          href: (el.getAttribute('href') || '').toLowerCase(),
          order: discovered.length,
          el
        });
      }
    }

    if (discovered.length) {
      const sig = discovered.map((d) => `${d.order}:${d.key}:${d.label}`).join('|');
      if (sig !== lastSavedNavSignature) {
        lastSavedNavSignature = sig;
        dirty.hug = true;
        const payload = discovered.map(({ el, ...rest }) => ({
          ...rest,
          icon: extractSafeSvg(el)
        }));
        S.setDetectedNav({ items: payload, updatedAt: Date.now() });
        checkNewNavItems(payload);
      }
    }
    applyNavOrder(active, nav);
  }

  function applyNavOrder(activeSettings, nav = L.getPrimaryNav()) {
    if (!nav) return;
    const orderList = Array.isArray(activeSettings?.navOrder) ? activeSettings.navOrder : [];
    const enabled = Boolean(activeSettings?.enabled) && orderList.length > 0;
    let fallbackIdx = 0;
    for (const el of nav.querySelectorAll('[data-bf-nav-item]')) {
      if (!enabled) {
        if (el.style.order) el.style.removeProperty('order');
        continue;
      }
      const key = el.dataset.bfNavItem;
      const idx = orderList.indexOf(key);
      const nextOrder = String(idx !== -1 ? idx : orderList.length + fallbackIdx++);
      if (el.style.order !== nextOrder) el.style.order = nextOrder;
    }
    const tailOrder = String(orderList.length + 100);
    for (const ch of nav.children) {
      if (ch.hasAttribute('data-bf-nav-item')) continue;
      if (enabled) {
        if (ch.style.order !== tailOrder) ch.style.order = tailOrder;
      } else if (ch.style.order) {
        ch.style.removeProperty('order');
      }
    }
    const moreBtn = nav.querySelector('button[aria-haspopup="menu"]');
    if (moreBtn) {
      if (enabled) {
        if (moreBtn.style.order !== tailOrder) moreBtn.style.order = tailOrder;
      } else if (moreBtn.style.order) {
        moreBtn.style.removeProperty('order');
      }
    }
  }

  // === SECTION: More Menu Collapse ===

  function extractNativeMenuFont(menu) {
    for (const item of menu.querySelectorAll('[role="menuitem"]:not([data-bf-injected="true"])')) {
      const node = item.querySelector('[dir="ltr"] span, [dir="ltr"], span') || item;
      const font = getComputedStyle(node).fontFamily;
      if (font && !/times/i.test(font)) return font;
    }
    return FONT_STACKS.default;
  }

  const guardedMoreMenus = new WeakMap();

  function findMenuScroller(menu, boundary) {
    let el = menu;
    while (el && el !== document.body && el !== document.documentElement) {
      if (el.scrollHeight > el.clientHeight + 2) return el;
      if (boundary && el === boundary) break;
      el = el.parentElement;
    }
    return menu;
  }

  function restoreMenuScroll(scroller, targetTop) {
    if (!scroller || !scroller.isConnected) return;
    scroller.scrollTop = targetTop;
    queueMicrotask(() => {
      if (scroller.isConnected && scroller.scrollTop !== targetTop) scroller.scrollTop = targetTop;
    });
    requestAnimationFrame(() => {
      if (scroller.isConnected && scroller.scrollTop !== targetTop) scroller.scrollTop = targetTop;
    });
  }

  function attachMoreScrollGuard(menu, closingTarget) {
    let state = guardedMoreMenus.get(closingTarget);
    if (state) {
      state.menu = menu;
      const scroller = findMenuScroller(menu, closingTarget);
      if (scroller) {
        state.scrollEl = scroller;
        state.lastScrollTop = scroller.scrollTop;
      }
      return;
    }

    state = {
      menu,
      scrollEl: findMenuScroller(menu, closingTarget),
      lastScrollTop: 0,
      lastScrollAt: 0,
      lastUserScrollUpAt: 0,
      lastKeyNavAt: 0,
      lastTouchAt: 0,
      focusJumpUntil: 0,
      pointerDownOnTrack: false
    };
    guardedMoreMenus.set(closingTarget, state);

    const syncIdleReset = () => {
      const scroller = state.scrollEl;
      if (scroller && scroller.scrollTop === 0 && state.lastScrollTop > 0 && performance.now() - state.lastScrollAt > 300) {
        state.lastScrollTop = 0;
      }
    };

    closingTarget.addEventListener('wheel', (e) => {
      if (!settings.enabled || !settings.collapseHiddenToMore) return;
      syncIdleReset();
      if (e.deltaY < 0) state.lastUserScrollUpAt = performance.now();
    }, { capture: true, passive: true });

    closingTarget.addEventListener('touchstart', () => {
      if (!settings.enabled || !settings.collapseHiddenToMore) return;
      syncIdleReset();
      state.lastTouchAt = performance.now();
    }, { capture: true, passive: true });

    closingTarget.addEventListener('touchmove', () => {
      if (!settings.enabled || !settings.collapseHiddenToMore) return;
      state.lastTouchAt = performance.now();
    }, { capture: true, passive: true });

    closingTarget.addEventListener('pointerdown', (e) => {
      if (!settings.enabled || !settings.collapseHiddenToMore) return;
      syncIdleReset();
      if (!e.target?.closest?.('[role="menuitem"], .bf-more-item')) {
        state.pointerDownOnTrack = true;
        const clearTrackDrag = () => {
          state.pointerDownOnTrack = false;
          window.removeEventListener('pointerup', clearTrackDrag);
          window.removeEventListener('pointercancel', clearTrackDrag);
        };
        window.addEventListener('pointerup', clearTrackDrag, { passive: true, once: true });
        window.addEventListener('pointercancel', clearTrackDrag, { passive: true, once: true });
      }
    }, { capture: true });

    closingTarget.addEventListener('keydown', (e) => {
      if (!settings.enabled || !settings.collapseHiddenToMore) return;
      if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'Home') {
        state.lastUserScrollUpAt = performance.now();
        if (e.key === 'PageUp' || e.key === 'Home') state.lastKeyNavAt = performance.now();
      }
    }, { capture: true });

    closingTarget.addEventListener('focusin', (e) => {
      if (!settings.enabled || !settings.collapseHiddenToMore) return;
      const target = e.target;
      const isMenuContainerFocus =
        target === state.menu ||
        target === closingTarget ||
        target?.hasAttribute?.('data-base-ui-focus-guard') ||
        !target?.closest?.('[role="menuitem"]');
      if (!isMenuContainerFocus) return;
      state.focusJumpUntil = performance.now() + 120;
      const scroller = state.scrollEl || findMenuScroller(state.menu, closingTarget);
      if (scroller && state.lastScrollTop > 0 && scroller.scrollTop < state.lastScrollTop) {
        restoreMenuScroll(scroller, state.lastScrollTop);
      }
    }, { capture: true });

    closingTarget.addEventListener('scroll', (e) => {
      if (!settings.enabled || !settings.collapseHiddenToMore) return;
      const scroller = e.target;
      if (!(scroller instanceof Element)) return;
      state.scrollEl = scroller;
      if (closingTarget.dataset.bfMenuClosing) return;

      const top = scroller.scrollTop;
      const now = performance.now();
      const dropped = state.lastScrollTop - top;
      const allowKeyJump = now - state.lastKeyNavAt < 150;
      const userScrollingUp =
        state.pointerDownOnTrack ||
        (now - state.lastTouchAt < 250) ||
        (now - state.lastUserScrollUpAt < 250 && now > state.focusJumpUntil && (allowKeyJump || !(top === 0 && dropped > 120)));

      if (dropped > 0 && !userScrollingUp) {
        restoreMenuScroll(scroller, state.lastScrollTop);
        return;
      }
      state.lastScrollTop = top;
      state.lastScrollAt = now;
    }, { capture: true });
  }

  function syncMoreMenu() {
    const menu = L.findMoreMenu();
    if (!menu) return;
    const closingTarget = menu.closest('[data-slot="xds-menu-content"]') || menu;
    if (menu.dataset.bfMenuClosing) delete menu.dataset.bfMenuClosing;
    if (closingTarget.dataset.bfMenuClosing) delete closingTarget.dataset.bfMenuClosing;
    const active = previewSettings || settings;
    const shouldCollapse = active.enabled && active.collapseHiddenToMore;
    if (shouldCollapse) attachMoreScrollGuard(menu, closingTarget);
    const nav = shouldCollapse ? L.getPrimaryNav() : null;

    const toInject = [];
    if (shouldCollapse && nav) {
      const existingHrefs = new Set();
      const existingLabels = new Set();
      menu.querySelectorAll('[role="menuitem"]:not([data-bf-injected="true"])').forEach((n) => {
        const h = (n.getAttribute('href') || '').toLowerCase();
        if (h) existingHrefs.add(h);
        const t = (n.textContent || '').trim().toLowerCase();
        if (t) existingLabels.add(t);
      });

      const added = new Set();
      for (const origEl of nav.querySelectorAll('[data-bf-nav-item]')) {
        const key = origEl.dataset.bfNavItem;
        if (!key || added.has(key) || !active.hiddenNavKeys[key]) continue;
        const label = origEl.dataset.bfNavLabel || key;
        const href = (origEl.getAttribute('href') || '').toLowerCase();
        if ((href && existingHrefs.has(href)) || existingLabels.has(label.toLowerCase())) continue;
        added.add(key);
        toInject.push({ key, label, origEl });
      }
    }

    const sig = shouldCollapse ? `${active.fontFamily || 'default'}:${toInject.map((x) => x.key).join(',')}` : 'OFF';
    if (menu.dataset.bfSignature === sig) return;
    menu.dataset.bfSignature = sig;

    const firstNative = menu.querySelector('[role="menuitem"]:not([data-bf-injected="true"])');
    const nativeFont = extractNativeMenuFont(menu);
    menu.style.setProperty('--bf-native-menu-font', nativeFont);

    menu.querySelectorAll('[data-bf-injected="true"]').forEach((n) => n.remove());
    if (!toInject.length) return;

    const container = firstNative?.parentElement || menu;
    const frag = document.createDocumentFragment();

    for (const { label, origEl } of toInject) {
      const link = document.createElement('a');
      link.className = 'bf-more-item';
      link.setAttribute('role', 'menuitem');
      link.setAttribute('data-bf-injected', 'true');
      link.href = origEl.getAttribute('href') || '#';
      link.style.fontFamily = active.fontFamily === 'default' ? nativeFont : (FONT_STACKS[active.fontFamily] || nativeFont);

      const iconWrap = document.createElement('span');
      iconWrap.className = 'bf-more-icon';
      iconWrap.setAttribute('aria-hidden', 'true');
      const origSvg = origEl.querySelector('svg');
      if (origSvg) iconWrap.appendChild(origSvg.cloneNode(true));

      const labelSpan = document.createElement('span');
      labelSpan.textContent = label;
      link.append(iconWrap, labelSpan);

      link.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isPointerClick = e.detail > 0;
        const moreTrigger = document.querySelector(SELECTORS.moreBtn);
        if (isPointerClick) {
          const navRoot = L.getPrimaryNav() || document;
          const dropTriggerFocus = (ev) => {
            const target = ev?.target;
            if (target?.matches?.(SELECTORS.moreBtn)) target.blur();
          };
          navRoot.addEventListener('focusin', dropTriggerFocus, true);
          setTimeout(() => navRoot.removeEventListener('focusin', dropTriggerFocus, true), 350);
        }
        closingTarget.dataset.bfMenuClosing = 'true';
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
        if (isPointerClick) moreTrigger?.blur?.();
        requestAnimationFrame(() => {
          if (isPointerClick) {
            if (document.activeElement?.matches?.(SELECTORS.moreBtn)) {
              document.activeElement.blur();
            } else {
              moreTrigger?.blur?.();
            }
          }
          origEl.click();
          setTimeout(() => {
            if (closingTarget.isConnected) delete closingTarget.dataset.bfMenuClosing;
          }, 250);
        });
      });

      frag.appendChild(link);
    }

    const divider = document.createElement('div');
    divider.className = 'bf-more-divider';
    divider.setAttribute('data-bf-injected', 'true');
    frag.appendChild(divider);

    if (firstNative && firstNative.parentElement === container) container.insertBefore(frag, firstNative);
    else container.prepend(frag);
  }

  // === SECTION: Unread Title Management ===

  function syncDocumentTitle() {
    if (isUpdatingTitle) return;
    const current = document.title;
    if (!current) return;

    const active = previewSettings || settings;
    if (UNREAD_TITLE_RE.test(current) || !rawTitle || current !== rawTitle.replace(UNREAD_TITLE_RE, '')) {
      rawTitle = current;
    }
    const target = (active.enabled && active.hideTitleNotifications)
      ? rawTitle.replace(UNREAD_TITLE_RE, '')
      : rawTitle;

    if (document.title !== target) {
      isUpdatingTitle = true;
      lastOwnTitleWrite = target;
      document.title = target;
      isUpdatingTitle = false;
      // Clear after the watcher delivery for this write (queued microtask)
      // so a later identical title set by X itself is still processed.
      queueMicrotask(() => {
        if (lastOwnTitleWrite === target) lastOwnTitleWrite = '';
      });
    }
  }

  function detachTitleObserver() {
    const hadObserver = Boolean(titleObserver);
    if (titleObserver) {
      titleObserver.disconnect();
      titleObserver = null;
    }
    observedTitleEl = null;
    // Instant OFF: put X's original title (with unread count) back only when
    // we were actively stripping it, so unrelated toggles never revert routes.
    if (hadObserver && rawTitle && document.title !== rawTitle) document.title = rawTitle;
    rawTitle = '';
    lastOwnTitleWrite = '';
  }

  function attachTitleObserver() {
    const active = previewSettings || settings;
    if (!active.enabled || !active.hideTitleNotifications) {
      detachTitleObserver();
      return;
    }
    const titleEl = document.querySelector('title');
    if (!titleEl) return;
    if (titleObserver && observedTitleEl === titleEl) return;
    detachTitleObserver();
    observedTitleEl = titleEl;
    rawTitle = document.title;
    syncDocumentTitle();
    titleObserver = new MutationObserver(() => {
      if (isUpdatingTitle || document.title === lastOwnTitleWrite) return;
      rawTitle = document.title;
      syncDocumentTitle();
    });
    titleObserver.observe(titleEl, { childList: true, characterData: true, subtree: true });
  }

  // === SECTION: Timeline Delegation ===
  // Timeline classification lives in x-timeline.js (`BarefeedTimeline`).
  // This file owns the single MutationObserver + rAF loop and cleanup hooks.

  function clearAttrs(selector, attrs) {
    for (const el of document.querySelectorAll(selector)) {
      for (const attr of attrs) el.removeAttribute(attr);
    }
  }

  function cleanupFeatureArtifacts(active) {
    const activeRoute = document.documentElement?.getAttribute('data-bf-route') || getRouteName(location.pathname);
    const hiddenToClear = [];
    if (!active.enabled || !active.hidePromotedPosts) hiddenToClear.push('promoted');
    if (!active.enabled || !active.hideTopicsToFollow) hiddenToClear.push('suggestion');
    if (!active.enabled || !active.hideDiscoverMore) hiddenToClear.push('discover');
    if (!active.enabled || !active.hideHomeReposts) hiddenToClear.push('repost');
    if (!active.enabled || (!active.hideUpgradeNags && !active.hideVerifiedNags)) hiddenToClear.push('upgrade');
    if (!active.enabled || (!active.hideUpgradeNags && !active.hideAnalyticsUpsells)) hiddenToClear.push('analytics-upsell');
    if (!active.enabled || (!active.hideUpgradeNags && !active.hideCreatorSubs)) hiddenToClear.push('creator-sub');
    if (!active.enabled || !active.hideInlineComposer) hiddenToClear.push('inline-composer');
    if (hiddenToClear.length > 0) TL.clearHiddenByType(hiddenToClear);

    if (!active.enabled || !active.hidePostGrok) {
      clearAttrs('[data-bf-post-grok]', ['data-bf-post-grok']);
    }
    // Auto-Expand stamps only: X unmounts the "Show more" button after a
    // successful expand, so an opened post cannot be re-collapsed by a
    // click back. Clearing the stamp keeps OFF state honest; expanded
    // posts re-collapse when X recycles the row on scroll/navigation.
    if (!active.enabled || !active.autoExpandPosts) {
      clearAttrs('[data-bf-auto-expanded]', ['data-bf-auto-expanded']);
    }
    if (!active.enabled || !active.autoShowSensitiveMedia) TL.clearSensitiveStamps();
    if (!active.enabled || !active.hideFollowerCounts) TL.clearMetricCounts();
    if (!active.enabled || active.showRightSidebar) {
      clearAttrs('[data-bf-search-keep], [data-bf-sidebar-drop]', ['data-bf-search-keep', 'data-bf-sidebar-drop']);
    }
    if (!active.enabled || !active.zenThreadMode) {
      document.getElementById('bf-exit-zen')?.remove();
    }
    if (!active.enabled || !active.hideTitleNotifications) {
      detachTitleObserver();
    }
    if (!active.enabled || active.navLabels !== 'on-hover' || active.zenThreadMode || activeRoute === 'exempt') {
      lastHugMeasureKey = '';
      document.documentElement?.removeAttribute('data-bf-rail-hug');
    }
    if (!active.enabled) {
      TL.clearFeedSwitchingFlag?.();
      applyNavOrder(active);
      L.clearLayoutLandmarks?.();
      clearAttrs(
        '[data-bf-has-search], [data-bf-sb-card], [data-bf-sb-hidden]',
        ['data-bf-has-search', 'data-bf-sb-card', 'data-bf-sb-hidden']
      );
      clearAttrs(
        '[data-bf-nav-item], [data-bf-nav-label], [data-bf-nav-hidden], [data-bf-primary-nav], [data-bf-account-menu], [data-bf-account-dots], [data-bf-sidebar-footer], [data-bf-dock]',
        ['data-bf-nav-item', 'data-bf-nav-label', 'data-bf-nav-hidden', 'data-bf-primary-nav', 'data-bf-account-menu', 'data-bf-account-dots', 'data-bf-sidebar-footer', 'data-bf-dock']
      );
      clearAttrs(
        '[data-bf-checked], [data-bf-cell-sig]',
        ['data-bf-checked', 'data-bf-cell-sig']
      );
      clearAttrs('[data-bf-menu-closing]', ['data-bf-menu-closing']);
      for (const el of document.querySelectorAll('[data-bf-injected="true"]')) el.remove();
      for (const menu of document.querySelectorAll('[data-bf-is-more-menu]')) {
        menu.removeAttribute('data-bf-is-more-menu');
        menu.removeAttribute('data-bf-signature');
        menu.style.removeProperty('--bf-native-menu-font');
      }
    }
  }

  // === SECTION: DOM Observer & Tick Pipeline ===

  function enterPaperMode() {
    if (!S.PRESETS?.paper) return;
    if (settings.activeMode !== 'paper') {
      prePaperSnapshot = {
        activeMode: settings.activeMode || 'bare',
        slice: S.extractPresetSlice(settings)
      };
      S.setPrePaperMode(prePaperSnapshot).catch(() => {});
    }
    previewSettings = null;
    applySettingsUpdate(S.sanitizeSettings({ ...settings, ...S.PRESETS.paper, activeMode: 'paper' }), { persist: true });
    showToast('Paper Mode: On');
  }

  function exitPaperMode() {
    const prev = prePaperSnapshot;
    prePaperSnapshot = null;
    S.setPrePaperMode(null).catch(() => {});
    const targetMode = prev?.activeMode && ['bare', 'quiet', 'custom'].includes(prev.activeMode)
      ? prev.activeMode
      : 'bare';
    const targetSlice = prev?.slice && typeof prev.slice === 'object'
      ? prev.slice
      : (S.PRESETS?.[targetMode] || S.PRESETS.bare);
    previewSettings = null;
    applySettingsUpdate(S.sanitizeSettings({ ...settings, ...targetSlice, activeMode: targetMode }), { persist: true });
    showToast('Paper Mode: Off');
  }

  function togglePaperMode() {
    if (settings.activeMode === 'paper') exitPaperMode();
    else enterPaperMode();
  }

  function ensureExitZenButton() {
    if (!settings.enabled || !settings.zenThreadMode) {
      document.getElementById('bf-exit-zen')?.remove();
      return;
    }
    if (!document.body || document.getElementById('bf-exit-zen')) return;
    const btn = document.createElement('button');
    btn.id = 'bf-exit-zen';
    btn.type = 'button';
    btn.textContent = 'Exit Zen';
    btn.addEventListener('click', () => {
      if (settings.activeMode === 'paper') {
        exitPaperMode();
        return;
      }
      applySettingsUpdate(S.sanitizeSettings({ ...settings, zenThreadMode: false }), { persist: true });
      showToast('Zen Mode: Off');
    });
    document.body.appendChild(btn);
  }

  let lastHugMeasureKey = '';

  function updateRailHug(refs = null) {
    const root = document.documentElement;
    if (!root) return;
    const active = previewSettings || settings;
    const route = root.getAttribute('data-bf-route') || getRouteName(location.pathname);
    if (!active.enabled || active.navLabels !== 'on-hover' || active.zenThreadMode || route === 'exempt') {
      lastHugMeasureKey = '';
      root.removeAttribute('data-bf-rail-hug');
      return;
    }

    const rail = document.querySelector('[data-bf-shell="nav-col"], [data-bf-shell="nav-rail"]');
    const main = refs?.main || document.querySelector('main');
    const nav = refs && 'nav' in refs ? refs.nav : L.getPrimaryNav();
    if (!rail || !main || !nav) {
      lastHugMeasureKey = '';
      root.removeAttribute('data-bf-rail-hug');
      return;
    }
    // Never shift the rail while the user is actively hovering it.
    if (rail.matches(':hover') || rail.querySelector('[data-bf-shell="nav-rail"]:hover')) return;

    const visibleItems = nav.querySelectorAll('[data-bf-nav-item]:not([data-bf-nav-hidden="true"])');
    const hugKey = `${window.innerWidth}|${active.timelineWidth}|${active.navLabels}|${active.showRightSidebar}|${route}|${visibleItems.length}`;
    if (hugKey === lastHugMeasureKey) return;
    lastHugMeasureKey = hugKey;

    let maxLabelW = 0;
    for (const item of visibleItems) {
      const labelEl = item.querySelector(':scope > span > span:nth-child(2), :scope > div > div:nth-child(2), :scope > span > div:nth-child(2), :scope > div > span:nth-child(2)');
      if (labelEl) {
        const w = labelEl.scrollWidth;
        if (w > maxLabelW) maxLabelW = w;
      }
    }
    const expandedW = maxLabelW > 0 ? Math.min(240, maxLabelW + 96) : 200;

    const prevHug = root.getAttribute('data-bf-rail-hug');
    if (prevHug === 'true') root.removeAttribute('data-bf-rail-hug');
    const railRect = rail.getBoundingClientRect();
    const mainRect = main.getBoundingClientRect();
    if (railRect.width <= 0 || mainRect.width <= 0) {
      lastHugMeasureKey = '';
      if (prevHug === 'true') root.setAttribute('data-bf-rail-hug', 'true');
      return;
    }

    const isRtl = getComputedStyle(root).direction === 'rtl';
    const wouldOverlap = isRtl
      ? (railRect.right - expandedW < mainRect.right + 8)
      : (railRect.left + expandedW > mainRect.left - 8);

    if (wouldOverlap) {
      if (prevHug !== 'true') root.setAttribute('data-bf-rail-hug', 'true');
    } else if (prevHug !== null) {
      root.removeAttribute('data-bf-rail-hug');
    }
  }

  function onDomTick() {
    rafScheduled = false;
    rafId = 0;
    earlyStampPasses = 0;
    if (!settings.enabled) return;
    // Re-apply root attributes if X.com hydration cleared <html> attributes after document_start.
    if (document.documentElement?.getAttribute('data-bf-enabled') !== 'true') {
      applySettingsToRoot();
    }
    if (!titleObserver || !observedTitleEl?.isConnected) runSafe(attachTitleObserver);

    runSafe(updateRouteAttribute);

    if (location.pathname !== lastPathname) {
      const prevPathname = lastPathname;
      // Advance lastPathname only after route cleanup succeeds so a throw retries next tick.
      let routeHandled = false;
      runSafe(() => {
        TL.handleRouteChange(prevPathname);
        routeHandled = true;
      });
      if (routeHandled) lastPathname = location.pathname;
      runSafe(() => cleanupFeatureArtifacts(previewSettings || settings));
      markAllDirty(true);
    }

    const needNav = dirty.nav;
    const needHug = dirty.hug;
    const needSidebar = dirty.sidebar;
    const needMenu = dirty.menu;
    const needTimeline = dirty.timeline;
    const needDm = dirty.dm;
    const needLinks = dirty.links;
    const fullTimeline = dirty.fullTimeline;
    const fullLinks = dirty.fullLinks;
    const changedCells = fullTimeline ? null : Array.from(dirtyCells);
    const linkRoots = fullLinks ? null : Array.from(pendingLinkRoots);

    dirty.nav = dirty.hug = dirty.sidebar = dirty.menu = dirty.timeline = dirty.dm = dirty.links = false;
    dirty.fullTimeline = dirty.fullLinks = false;
    dirtyCells.clear();
    pendingLinkRoots.clear();

    runSafe(syncDynamicRootAttrs);
    runSafe(ensureExitZenButton);

    const observeRoot = document.body || document.documentElement;
    if (observeRoot && observedRoot !== observeRoot && domObserver) {
      domObserver.disconnect();
      domObserver.observe(observeRoot, { childList: true, subtree: true });
      observedRoot = observeRoot;
    }

    globalThis.BarefeedZoom?.pruneDisconnected();

    if (needNav || needSidebar || needHug) {
      const nav = L.getPrimaryNav();
      const main = document.querySelector('main');
      const sidebar = document.querySelector(SELECTORS.sidebarCol);
      const refs = { nav, main, sidebar };
      if (needNav || needSidebar) runSafe(() => tagPrimaryChrome(refs));
      if (needNav || needSidebar) runSafe(() => L.tagLayoutLandmarks(refs));
      if (needNav) runSafe(() => scanAndSyncNavItems(nav));
      if (needHug || dirty.hug) {
        dirty.hug = false;
        runSafe(() => updateRailHug(refs));
      }
      if (needSidebar) runSafe(() => classifySidebarModules(sidebar));
    }
    if (needMenu) runSafe(syncMoreMenu);
    if (needTimeline || needMenu) runSafe(() => TL.maybeSwitchToFollowing());
    if (needTimeline) runSafe(() => TL.maybeSkipSensitiveProfileGate());
    if (needTimeline || needDm || (needMenu && (previewSettings || settings).hideFollowerCounts)) {
      runSafe(() => TL.classifyTimelineCells(changedCells, needDm, fullTimeline || needMenu));
    }
    if (needLinks && settings.unshortenTcoLinks && document.body) {
      runSafe(() => {
        if (fullLinks) {
          unshortenLinksInScope(document.body);
        } else {
          for (const root of linkRoots) {
            if (root.isConnected) unshortenLinksInScope(root);
          }
        }
      });
    }
    maybeResetInitialScroll();
  }

  function scheduleDomTick() {
    if (rafScheduled || !settings.enabled) return;
    rafScheduled = true;
    rafId = requestAnimationFrame(onDomTick);
  }

  function stopObserver() {
    if (domObserver) {
      domObserver.disconnect();
      domObserver = null;
    }
    if (drawerResizeObserver) {
      drawerResizeObserver.disconnect();
      drawerResizeObserver = null;
    }
    lastDrawerReserve = '';
    observedRoot = null;
    dirtyCells.clear();
    pendingLinkRoots.clear();
    if (rafScheduled && rafId) {
      cancelAnimationFrame(rafId);
    }
    rafScheduled = false;
    rafId = 0;
    earlyStampPasses = 0;
  }

  function isBarefeedNode(node) {
    if (!(node instanceof Element)) return false;
    if (node.id && node.id.startsWith('bf-')) return true;
    return (
      node.classList.contains('bf-zoom-badge') ||
      node.dataset.bfInjected === 'true' ||
      node.getAttribute?.('data-bf-zoom-hd') === 'true'
    );
  }

  function startObserver() {
    if (!settings.enabled || domObserver) return;
    domObserver = new MutationObserver((mutations) => {
      let hasWork = false;
      const trackLinks = settings.unshortenTcoLinks;

      for (const m of mutations) {
        const t = m.target;
        if (t instanceof Element) {
          if (
            isBarefeedNode(t) ||
            t.closest('#bf-toast, video, [data-testid="videoPlayer"]')
          ) {
            continue;
          }
        }

        const onlyBarefeedAdded = m.addedNodes.length > 0 && Array.from(m.addedNodes).every(isBarefeedNode);
        const onlyBarefeedRemoved = m.removedNodes.length > 0 && Array.from(m.removedNodes).every(isBarefeedNode);
        if (
          (onlyBarefeedAdded && m.removedNodes.length === 0) ||
          (onlyBarefeedRemoved && m.addedNodes.length === 0) ||
          (onlyBarefeedAdded && onlyBarefeedRemoved)
        ) {
          continue;
        }

        hasWork = true;

        if (!(t instanceof Element)) {
          markAllDirty(true);
          continue;
        }

        if (t.closest('head')) {
          continue;
        }

        if (
          t.closest(SELECTORS.nav) ||
          t.closest(SELECTORS.banner) ||
          t.closest('[data-bf-account-menu="true"], [data-bf-shell="nav-rail"], button[data-slot="xds-dock-launcher"]')
        ) {
          dirty.nav = true;
          continue;
        }

        if (t.closest(SELECTORS.sidebarCol)) {
          dirty.sidebar = true;
          if (trackLinks && !dirty.fullLinks) {
            dirty.links = true;
            pendingLinkRoots.add(t);
          }
          continue;
        }

        const modalHost = t.closest(SELECTORS.modalSurface);
        if (!modalHost && t.closest('#layers, [data-base-ui-portal], [role="menu"], [data-slot="xds-menu-content"]')) {
          dirty.menu = true;
          for (const n of m.addedNodes) {
            if (!(n instanceof Element) || isBarefeedNode(n)) continue;
            if (n.matches(SELECTORS.modalSurface) || n.querySelector(SELECTORS.modalSurface)) {
              dirty.timeline = true;
              dirty.fullTimeline = true;
            }
            if (trackLinks && !dirty.fullLinks) {
              dirty.links = true;
              pendingLinkRoots.add(n);
            }
          }
          continue;
        }

        if (t.closest('[data-bf-dock="chat"], [data-testid="conversation"]')) {
          dirty.timeline = true;
          dirty.dm = true;
          continue;
        }

        const primaryHost = modalHost || t.closest(SELECTORS.primaryCol);
        if (primaryHost) {
          dirty.timeline = true;
          if (trackLinks && !dirty.fullLinks) dirty.links = true;

          const cell = L.findCellAncestor(t, primaryHost);
          if (cell) {
            dirtyCells.add(cell);
            if (trackLinks && !dirty.fullLinks) pendingLinkRoots.add(cell);
          } else {
            for (const n of m.addedNodes) {
              if (!(n instanceof Element) || isBarefeedNode(n)) continue;
              const addedCell = L.findCellAncestor(n, primaryHost);
              if (addedCell) {
                dirtyCells.add(addedCell);
              } else {
                const subCells = L.collectCellsInRoot(n, SELECTORS.modalCell);
                if (subCells.length > 0) {
                  for (const sc of subCells) dirtyCells.add(sc);
                } else if (modalHost || !n.closest('section')) {
                  dirty.fullTimeline = true;
                }
              }
              if (trackLinks && !dirty.fullLinks) pendingLinkRoots.add(n);
            }
            if (m.addedNodes.length === 0 && (modalHost || !t.closest('section'))) {
              dirty.fullTimeline = true;
            }
          }
          continue;
        }

        // Broad container mutation (body / shell wrapper): inspect added subtrees
        let matchedShellChild = false;
        for (const n of m.addedNodes) {
          if (!(n instanceof Element) || isBarefeedNode(n)) continue;
          if (n.matches(SELECTORS.banner) || n.querySelector(SELECTORS.nav)) {
            dirty.nav = true;
            matchedShellChild = true;
          }
          if (n.matches(SELECTORS.sidebarCol) || n.querySelector(SELECTORS.sidebarCol)) {
            dirty.sidebar = true;
            matchedShellChild = true;
          }
          if (n.matches(SELECTORS.dropdownMenu) || n.querySelector(SELECTORS.dropdownMenu)) {
            dirty.menu = true;
            matchedShellChild = true;
          }
          if (
            n.matches(`${SELECTORS.primaryCol}, ${SELECTORS.modalSurface}`) ||
            n.querySelector(`${SELECTORS.primaryCol}, ${SELECTORS.modalSurface}`)
          ) {
            dirty.timeline = true;
            dirty.dm = true;
            dirty.fullTimeline = true;
            matchedShellChild = true;
          }
          if (trackLinks && !dirty.fullLinks) {
            dirty.links = true;
            pendingLinkRoots.add(n);
          }
        }
        if (!matchedShellChild && m.addedNodes.length === 0) {
          const removedShell = Array.from(m.removedNodes).some(
            (node) => node instanceof Element && (
              node.matches?.(`${SELECTORS.banner}, ${SELECTORS.sidebarCol}, ${SELECTORS.primaryCol}, ${SELECTORS.modalSurface}, ${SELECTORS.dropdownMenu}, [data-bf-shell]`) ||
              node.querySelector?.(`${SELECTORS.banner}, ${SELECTORS.primaryCol}, [data-bf-shell]`)
            )
          );
          if (removedShell) markAllDirty(true);
        }
      }

      if (hasWork && settings.enabled && (dirty.nav || dirty.sidebar || dirty.timeline)) {
        if (!document.querySelector('[data-bf-shell="root"]')) {
          runSafe(tagPrimaryChrome);
          runSafe(() => L.tagLayoutLandmarks());
        }
        if (location.pathname !== lastPathname || !document.documentElement?.hasAttribute('data-bf-route')) {
          runSafe(() => updateRouteAttribute(false));
        }
      }

      // Pre-paint stamp runs in the observer microtask before paint, unlike rAF.
      // Without it, a row mounted above the viewport paints full height for one
      // frame then shrinks to 1px, jumping scroll. Bounded batches cover second-wave
      // recycled rows while capping per-frame work.
      if (hasWork && settings.enabled && earlyStampPasses < MAX_EARLY_STAMP_PASSES && dirty.timeline && dirtyCells.size > 0) {
        earlyStampPasses += 1;
        const cells = Array.from(dirtyCells);
        let classified = false;
        runSafe(() => {
          TL.classifyTimelineCells(cells, dirty.dm, false, true);
          classified = true;
        });
        if (classified) {
          if (!(previewSettings || settings).autoShowSensitiveMedia) {
            for (const cell of cells) dirtyCells.delete(cell);
            dirty.dm = false;
            if (!dirty.fullTimeline && dirtyCells.size === 0) {
              dirty.timeline = false;
            }
          }
        }
      }

      if (hasWork) scheduleDomTick();
    });
    const target = document.body || document.documentElement || document;
    observedRoot = target;
    domObserver.observe(target, { childList: true, subtree: true });
    syncDynamicRootAttrs(true);
    scheduleDomTick();
  }

  // === SECTION: Link Cleaning & Unshortening ===

  const cleanTrackingUrl = globalThis.BarefeedUrlCleaner?.cleanTrackingUrl || ((text) => text);

  const TCO_DOMAIN_RE = /^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i;

  function resolveRealTcoUrl(anchor) {
    const rawTitle = (anchor.getAttribute('title') || '').trim();
    const rawText = (anchor.textContent || '').trim();
    let candidate = rawTitle || rawText;
    if (!candidate) return null;
    if (candidate.endsWith('…') || candidate.endsWith('...')) return null;
    if (/\s/.test(candidate)) return null;
    if (/^(https?:\/\/)?pic\.(x|twitter)\.com(\/|$)/i.test(candidate)) return null;

    if (!/^https?:\/\//i.test(candidate)) {
      if (!TCO_DOMAIN_RE.test(candidate)) return null;
      candidate = `https://${candidate}`;
    }

    try {
      const u = new URL(candidate);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
      if (u.hostname.toLowerCase() === 't.co') return null;
      let resolved = u.toString();
      if (settings.stripTrackingParams) {
        resolved = cleanTrackingUrl(resolved);
      }
      return resolved;
    } catch {
      return null;
    }
  }

  const tcoFailedSignatures = new WeakMap();
  const tcoResolvedSignatures = new WeakMap();

  function getTcoSignature(anchor) {
    const href = anchor.getAttribute('href') || '';
    const title = anchor.getAttribute('title') || '';
    const text = (anchor.textContent || '').trim();
    return `${href}|${title}|${text}`;
  }

  function unshortenAnchor(anchor) {
    const sig = getTcoSignature(anchor);
    if (tcoFailedSignatures.get(anchor) === sig) return;
    if (tcoResolvedSignatures.get(anchor) === sig) return;
    const resolved = resolveRealTcoUrl(anchor);
    if (resolved) {
      // Store the original href only once. A re-scan sees the already-resolved
      // href, so overwriting would destroy the original t.co link needed for
      // OFF-restore. Exception: if React recycled this anchor to a NEW t.co
      // link, that new link is the original to restore.
      const currentHref = anchor.getAttribute('href') || anchor.href || '';
      const isFreshTcoLink = /^https?:\/\/(www\.)?t\.co\//i.test(currentHref)
        && currentHref !== anchor.dataset.bfOrigHref;
      if (!anchor.dataset.bfOrigHref || isFreshTcoLink) {
        anchor.dataset.bfOrigHref = currentHref;
      }
      anchor.href = resolved;
      tcoResolvedSignatures.set(anchor, sig);
      tcoFailedSignatures.delete(anchor);
    } else {
      tcoFailedSignatures.set(anchor, sig);
    }
  }

  function unshortenLinksInScope(scope) {
    if (!scope || !settings.enabled || !settings.unshortenTcoLinks) return;
    if (scope.matches?.(SELECTORS.tcoLink)) {
      unshortenAnchor(scope);
    }
    for (const anchor of scope.querySelectorAll(SELECTORS.tcoLink)) {
      unshortenAnchor(anchor);
    }
  }

  function restoreTcoLinks() {
    for (const anchor of document.querySelectorAll('a[data-bf-orig-href]')) {
      if (anchor.dataset.bfOrigHref) {
        anchor.setAttribute('href', anchor.dataset.bfOrigHref);
        delete anchor.dataset.bfOrigHref;
      }
      // Clear the resolved marker too, or the restored t.co signature
      // matches it and toggling back ON never re-resolves the link.
      tcoResolvedSignatures.delete(anchor);
    }
  }

  document.addEventListener('copy', (e) => {
    if (!settings.enabled || !settings.stripTrackingParams) return;
    const sel = window.getSelection()?.toString() || '';
    if (/^https?:\/\//i.test(sel.trim())) {
      const cleaned = cleanTrackingUrl(sel);
      if (cleaned !== sel && e.clipboardData) {
        e.clipboardData.setData('text/plain', cleaned);
        e.preventDefault();
      }
    }
  }, true);

  // === SECTION: Shortcuts, Search & Toast ===

  document.addEventListener('click', (e) => {
    if (!(e.target instanceof Element)) return;
    const tab = e.target.closest('[role="tab"]');
    if (tab && HOME_ROUTE_RE.test(location.pathname)) {
      const primaryTablist = document.querySelector(`${SELECTORS.primaryCol} [role="tablist"]`);
      if (primaryTablist && primaryTablist.contains(tab)) {
        // Identify by xweb's pinned-timeline attribute, never tab index
        // (extra pinned tabs / the "Sort by" menu break index math).
        const pinned = tab.getAttribute('data-pinned-timeline');
        if (pinned === 'for-you') TL.setManualForYouSelected(true);
        else if (pinned === 'following') TL.setManualForYouSelected(false);
      }
    }
  }, { capture: true, passive: true });

  function showToast(message) {
    if (!document.body) return;
    let toast = document.getElementById('bf-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'bf-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    requestAnimationFrame(() => toast.setAttribute('data-visible', 'true'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.setAttribute('data-visible', 'false'), 1800);
  }

  function matchesShortcut(event, sc) {
    if (!sc || !sc.enabled) return false;
    if (Boolean(event.altKey) !== Boolean(sc.alt)) return false;
    if (Boolean(event.metaKey) !== Boolean(sc.meta)) return false;
    if (Boolean(event.ctrlKey) !== Boolean(sc.ctrl)) return false;
    if (Boolean(event.shiftKey) !== Boolean(sc.shift)) return false;
    return event.code === sc.code || (event.key || '').toLowerCase() === (sc.key || '').toLowerCase();
  }

  // === SECTION: Image Zoom Bridge ===

  TL.init({ getSettings: () => previewSettings || settings });

  if (globalThis.BarefeedZoom) {
    globalThis.BarefeedZoom.init({
      getSettings: () => previewSettings || settings,
      getSelectors: () => SELECTORS
    });
    globalThis.BarefeedZoom.syncListeners(Boolean(settings.enabled && settings.imageZoom));
  }

  // Split-click Account Switcher: avatar or name opens Profile; ··· or Alt+Click opens Account Switcher.
  const isAccountSwitcherAvatarClick = (event) => {
    if (!settings.enabled || !settings.showAccountSwitcher || !settings.avatarOpensProfile) return null;
    if (event.button !== 0 || event.altKey) return null;
    if (!(event.target instanceof Element)) return null;

    const switcherBtn = event.target.closest(SELECTORS.accountSwitcher) ||
      (() => {
        const trigger = event.target.closest(SELECTORS.xdsMenuTrigger);
        if (!trigger || trigger.closest('main, aside')) return null;
        return trigger.querySelector('img[src*="profile_images"], [data-slot*="avatar" i]') ? trigger : null;
      })();
    if (!switcherBtn) return null;

    const dotsBtn = switcherBtn.querySelector('[data-bf-account-dots="true"]') || getAccountDotsTarget(switcherBtn);
    if (dotsBtn && dotsBtn.contains(event.target)) return null;

    return switcherBtn;
  };

  const blockSwitcherPointer = (event) => {
    if (!isAccountSwitcherAvatarClick(event)) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
  };

  document.addEventListener('pointerdown', blockSwitcherPointer, { capture: true });
  document.addEventListener('mousedown', blockSwitcherPointer, { capture: true });

  document.addEventListener('click', (event) => {
    const switcherBtn = isAccountSwitcherAvatarClick(event);
    if (!switcherBtn) return;

    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    const prevPath = location.pathname;
    const profileLink = document.querySelector(SELECTORS.profileLink);
    const handleMatch = switcherBtn.textContent?.match(/@([A-Za-z0-9_]{1,15})/);
    const targetPath = profileLink?.getAttribute('href') || (handleMatch ? `/${handleMatch[1]}` : '');

    if (profileLink instanceof HTMLElement) {
      profileLink.click();
    }
    if (targetPath && prevPath !== targetPath) {
      setTimeout(() => {
        if (location.pathname === prevPath) {
          history.pushState({}, '', targetPath);
          window.dispatchEvent(new PopStateEvent('popstate'));
        }
      }, 60);
    }
  }, { capture: true });

  document.addEventListener('keydown', (event) => {
    const active = document.activeElement;
    const isEditable = Boolean(
      active && (
        active.tagName === 'INPUT' ||
        active.tagName === 'TEXTAREA' ||
        active.isContentEditable ||
        active.closest?.('[contenteditable="true"]')
      )
    );

    // 0. Press Escape in Search Bar to collapse it back to 118px
    if (event.key === 'Escape' && active?.matches?.(SELECTORS.searchInput)) {
      active.blur();
      return;
    }

    // 1. Press '/' to expand & focus top-right Search when Search Bar is enabled (skip in Zen Mode)
    if (
      settings.enabled &&
      !settings.zenThreadMode &&
      settings.showSearchBar &&
      !isEditable &&
      !event.metaKey && !event.ctrlKey && !event.altKey &&
      event.key === '/'
    ) {
      const searchInput = document.querySelector(`${SELECTORS.sidebarCol} ${SELECTORS.searchInput}`) ||
                          document.querySelector(SELECTORS.searchInput);
      if (searchInput instanceof HTMLElement && searchInput.offsetParent !== null) {
        event.preventDefault();
        searchInput.focus();
        return;
      }
    }

    // 2. Alt+P / Option+P toggles Paper Mode
    if (
      settings.enabled &&
      !isEditable &&
      !event.repeat &&
      event.altKey && !event.metaKey && !event.ctrlKey && !event.shiftKey &&
      (event.code === 'KeyP' || (event.key || '').toLowerCase() === 'p')
    ) {
      event.preventDefault();
      togglePaperMode();
      return;
    }

    // 3. Alt+Shift+Z toggles Zen Mode
    if (
      settings.enabled &&
      !isEditable &&
      !event.repeat &&
      event.altKey && event.shiftKey && !event.metaKey && !event.ctrlKey &&
      (event.code === 'KeyZ' || (event.key || '').toLowerCase() === 'z')
    ) {
      event.preventDefault();
      const next = S.sanitizeSettings({ ...settings, zenThreadMode: !settings.zenThreadMode });
      applySettingsUpdate(next, { persist: true });
      showToast(next.zenThreadMode ? 'Zen Mode: On' : 'Zen Mode: Off');
      return;
    }

    // 4. Custom Pause or Resume Shortcut
    if (event.repeat || !matchesShortcut(event, settings.shortcut)) return;
    if (isEditable && !event.altKey && !event.ctrlKey) return;
    const sc = settings.shortcut;
    const isDefaultAltShiftX = Boolean(
      sc?.alt && sc?.shift && !sc?.meta && !sc?.ctrl &&
      (sc.code === 'KeyX' || (sc.key || '').toLowerCase() === 'x')
    );
    // Avoid double-toggling: background.js owns the manifest's Alt+Shift+X
    // command whenever api.commands is available; content.js owns custom keys.
    if (isDefaultAltShiftX) return;

    event.preventDefault();
    const next = S.sanitizeSettings({ ...settings, enabled: !settings.enabled });
    applySettingsUpdate(next, { persist: true });
    showToast(next.enabled ? 'Barefeed: Active' : 'Barefeed: Paused');
  }, false);

  function buildDiagnostics() {
    const root = document.documentElement;
    const dump = (el, depth = 0, maxDepth = 4) => {
      if (!el || depth > maxDepth) return '';
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const attrs = ['role', 'data-testid', 'aria-label']
        .map((a) => (el.getAttribute(a) ? `${a}="${el.getAttribute(a)}"` : ''))
        .filter(Boolean).join(' ');
      const info = `w:${Math.round(r.width)}x${Math.round(r.height)} @${Math.round(r.left)},${Math.round(r.top)} maxW:${cs.maxWidth} disp:${cs.display} flex:${cs.flex} pos:${cs.position} tf:${cs.transform}`;
      let out = `${'  '.repeat(depth)}<${el.tagName.toLowerCase()}${attrs ? ' ' + attrs : ''} [${info}]>\n`;
      if (el.tagName === 'MAIN') return out;
      for (const child of el.children) out += dump(child, depth + 1, maxDepth);
      return out;
    };

    const ver = S.extApi?.runtime?.getManifest?.()?.version || 'unknown';
    const bannerEl = document.querySelector(SELECTORS.banner);
    const primaryEl = document.querySelector(SELECTORS.primaryCol);
    const sidebarEl = document.querySelector(SELECTORS.sidebarCol);
    const rootEl = document.querySelector('[data-bf-shell="root"]') || document.querySelector('[data-bf-shell="columns"]') || bannerEl?.parentElement;
    const searchEl = sidebarEl?.querySelector(SELECTORS.searchForm)?.parentElement?.parentElement;
    const chatBtn = document.querySelector(SELECTORS.chatDrawer);
    const drawerEl = chatBtn?.closest('div.fixed, [class*="fixed"]') || chatBtn?.parentElement?.parentElement;

    const pRect = primaryEl?.getBoundingClientRect();
    const sRect = sidebarEl?.getBoundingClientRect();
    const bRect = bannerEl?.getBoundingClientRect();

    const bfAttrs = Array.from(root.attributes)
      .filter((a) => a.name.startsWith('data-bf-'))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((a) => `${a.name.replace('data-bf-', '')}=${a.value}`);

    const hiddenCounts = {};
    for (const el of document.querySelectorAll('[data-bf-hidden]')) {
      const reason = el.getAttribute('data-bf-hidden') || 'unknown';
      hiddenCounts[reason] = (hiddenCounts[reason] || 0) + 1;
    }

    const navKeys = Array.from(document.querySelectorAll('[data-bf-nav-item]')).map((el) => el.getAttribute('data-bf-nav-item'));
    const sbKeys = Array.from(document.querySelectorAll('[data-bf-sb-card]')).map((el) => el.getAttribute('data-bf-sb-card'));

    const docOverflowX = root.scrollWidth > window.innerWidth;
    const primaryClip = pRect ? (pRect.left < 0 || pRect.right > window.innerWidth + 1) : false;

    const customized = [];
    for (const [k, defVal] of Object.entries(S.DEFAULT_SETTINGS)) {
      if (JSON.stringify(settings[k]) !== JSON.stringify(defVal)) {
        customized.push(`${k}=${JSON.stringify(settings[k])}`);
      }
    }

    // Counts only: no handles, names, or post text ever leave the page here.
    const nav = L.getPrimaryNav();
    const healthChecks = [
      ['primaryNav', nav ? 1 : 0],
      ['main', document.querySelectorAll(SELECTORS.primaryCol).length],
      ['sidebar', document.querySelectorAll(SELECTORS.sidebarCol).length],
      ['searchInput', document.querySelectorAll(SELECTORS.searchInput).length],
      ['feedItems', document.querySelectorAll(SELECTORS.cell).length],
      ['articles', document.querySelectorAll(SELECTORS.tweet).length],
      ['engagementGroup', document.querySelectorAll(SELECTORS.engagementGroup).length],
      ['accountMenu', L.findAccountMenu(nav) ? 1 : 0],
      ['postButton', document.querySelectorAll(SELECTORS.postBtn).length],
      ['dockLaunchers', document.querySelectorAll(SELECTORS.dockLauncher).length],
      ['shellLandmarks', document.querySelectorAll('[data-bf-shell]').length]
    ];
    const healthLines = healthChecks.map(([name, count]) => `${name}: ${count > 0 ? `OK (${count})` : 'MISSING'}`);

    return [
      '=== SUMMARY ===',
      `Version=v${ver} | ${new Date().toISOString()}`,
      `Route=${getRouteName(location.pathname)} | Viewport=${window.innerWidth}x${window.innerHeight}@${window.devicePixelRatio || 1}x | ScrollW=${root.scrollWidth} | OverflowX=${docOverflowX}`,
      `Flags | primaryClip=${primaryClip} | xDark=${root.getAttribute('data-bf-x-dark')} | searchFits=${root.getAttribute('data-bf-search-fits')}`,
      `HiddenCounts=${Object.keys(hiddenCounts).length ? JSON.stringify(hiddenCounts) : 'none'}`,
      `DiscoveredNav (${navKeys.length})=${navKeys.join(', ') || 'none'}`,
      `DiscoveredSidebar (${sbKeys.length})=${sbKeys.join(', ') || 'none'}`,
      `CustomizedSettings (${customized.length})=${customized.join(' | ') || 'Default'}`,
      `Geometry | Banner=${bRect ? `${Math.round(bRect.width)}px` : 'none'} | Primary=${pRect ? `${Math.round(pRect.width)}px @${Math.round(pRect.left)}..${Math.round(pRect.right)}` : 'none'} | Sidebar=${sRect ? `${Math.round(sRect.width)}px disp=${getComputedStyle(sidebarEl).display}` : 'none'} | TimelineTarget=${settings.timelineWidth}px`,
      `RootAttrs=[${bfAttrs.join(', ')}]`,
      '=== SELECTOR HEALTH ===\n' + healthLines.join('\n'),
      '=== LAYOUT SHELL ===\n' + dump(rootEl, 0, 4),
      '=== LEFT RAIL ===\n' + dump(bannerEl, 0, 3),
      '=== RIGHT SIDEBAR ===\n' + dump(sidebarEl, 0, 3),
      '=== SEARCH BAR ===\n' + dump(searchEl, 0, 5),
      '=== FLOATING DRAWERS ===\n' + dump(drawerEl, 0, 4)
    ].join('\n');
  }

  if (S.extApi?.runtime?.onConnect) {
    S.extApi.runtime.onConnect.addListener((port) => {
      if (port?.name !== 'bf-mode-preview') return;
      if (port.sender?.id && S.extApi?.runtime?.id && port.sender.id !== S.extApi.runtime.id) return;

      port.onMessage.addListener((raw) => {
        const msg = S.parseMessage(raw);
        if (!msg) return;
        if (msg.type === 'BF_PREVIEW_MODE') {
          if (msg.mode === 'custom') {
            previewSettings = S.sanitizeSettings({
              ...settings,
              ...(msg.customSnapshot || {}),
              activeMode: 'custom'
            });
          } else if (S.PRESETS?.[msg.mode]) {
            previewSettings = S.sanitizeSettings({
              ...settings,
              ...S.PRESETS[msg.mode],
              activeMode: msg.mode
            });
          }
          applySettingsToRoot();
          if (previewSettings?.hidePostGrok || previewSettings?.autoExpandPosts) {
            document.querySelectorAll('[data-bf-checked]').forEach((el) => el.removeAttribute('data-bf-checked'));
          }
          // JS-hidden items need a classify tick; root attrs cover CSS rules only.
          markAllDirty(true);
          scheduleDomTick();
        } else if (msg.type === 'BF_CLEAR_PREVIEW') {
          if (previewSettings) {
            previewSettings = null;
            applySettingsToRoot();
            markAllDirty(true);
            scheduleDomTick();
          }
        }
      });

      port.onDisconnect.addListener(() => {
        if (previewSettings) {
          previewSettings = null;
          applySettingsToRoot();
          markAllDirty(true);
          scheduleDomTick();
        }
      });
    });
  }

  if (S.extApi?.runtime?.onMessage) {
    S.extApi.runtime.onMessage.addListener((raw, sender, sendResponse) => {
      if (sender?.id && S.extApi?.runtime?.id && sender.id !== S.extApi.runtime.id) return false;
      const msg = S.parseMessage(raw);
      if (!msg) return false;
      switch (msg.type) {
        case 'BF_GET_DIAGNOSTICS':
          sendResponse({ ok: true, diagnostics: buildDiagnostics() });
          return false;
        case 'BF_TOGGLE_TOAST':
          showToast(msg.enabled ? 'Barefeed: Active' : 'Barefeed: Paused');
          return false;
        case 'BF_THEME_HINT':
          return false;
      }
    });
  }

  window.addEventListener('popstate', () => {
    updateRouteAttribute();
    scheduleDomTick();
  }, { passive: true });
  window.addEventListener('hashchange', () => {
    updateRouteAttribute();
    scheduleDomTick();
  }, { passive: true });
  window.addEventListener('resize', () => {
    dirty.hug = true;
    scheduleDomTick();
  }, { passive: true });

  if (typeof window.matchMedia === 'function') {
    const osDarkMq = window.matchMedia('(prefers-color-scheme: dark)');
    const sendThemeHint = (force = false) => {
      const isDark = osDarkMq.matches;
      const nextVal = isDark ? '1' : '0';
      if (!force) {
        try {
          if (window.sessionStorage.getItem('bf_last_theme_hint_v1') === nextVal) return;
        } catch {}
      }
      try {
        window.sessionStorage.setItem('bf_last_theme_hint_v1', nextVal);
      } catch {}
      try {
        S.extApi?.runtime?.sendMessage?.({ type: 'BF_THEME_HINT', isDark })?.catch?.(() => {});
      } catch {}
    };
    sendThemeHint(false);
    osDarkMq.addEventListener?.('change', () => sendThemeHint(true));
  }

  const cached = readLocalCache();
  if (cached) settings = S.sanitizeSettings(cached);
  if (settings.enabled) armInitialScrollGuard();
  applySettingsToRoot();

  const startupSettingsSeq = settingsUpdateSeq;
  S.getSettings().then((loaded) => {
    // Never let a slow initial load overwrite settings updated by broadcast.
    if (settingsUpdateSeq !== startupSettingsSeq) return;
    const matchesCache = Boolean(cached) && sameSettingVal(settings, loaded);
    settings = loaded;
    if (matchesCache) return;
    writeLocalCache(settings);
    markAllDirty(true);
    applySettingsToRoot();
    scheduleDomTick();
  }).catch(() => {});
  S.getPrePaperMode?.().then((saved) => {
    if (saved && typeof saved === 'object') prePaperSnapshot = saved;
  }).catch(() => {});

  const POPUP_ONLY_KEYS = new Set(['theme', 'shortcut', 'quickToggles', 'schemaVersion']);
  const NAV_SYNC_KEYS = new Set(['hiddenNavKeys', 'navOrder', 'collapseHiddenToMore', 'fontFamily', 'navLabels', 'timelineWidth', 'showRightSidebar', 'zenThreadMode']);
  const SIDEBAR_SYNC_KEYS = new Set(['showRightSidebar', 'hiddenSidebarKeys', 'hidePromotedPosts']);
  const TIMELINE_SYNC_KEYS = new Set([
    'hidePromotedPosts', 'hideTopicsToFollow', 'hideDiscoverMore', 'hideHomeReposts',
    'hidePostGrok', 'autoExpandPosts', 'hideUpgradeNags', 'hideVerifiedNags',
    'hideAnalyticsUpsells', 'hideCreatorSubs', 'hideInlineComposer',
    'feedMode', 'autoShowSensitiveMedia', 'hideFollowerCounts'
  ]);

  function sameSettingVal(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
    return JSON.stringify(a) === JSON.stringify(b);
  }

  function applySettingsUpdate(next, { persist = false } = {}) {
    settingsUpdateSeq += 1;
    const prev = settings;
    const wasEnabled = prev.enabled;
    if (wasEnabled && !next.enabled) {
      TL.restoreAutoSwitchedTab();
    }
    previewSettings = null;
    settings = next;
    if (prev.feedMode !== next.feedMode) {
      // Leaving auto-switching undoes our tab click before the latch reset.
      if (next.feedMode === 'default' || !next.enabled) TL.restoreAutoSwitchedTab();
      TL.resetAutoSwitch();
      // Click the feed tab now instead of waiting for the next tick, so
      // the page reacts together with the popup pill instead of cutting
      // to the new feed after the pill has already settled. If the tabs
      // are not mounted yet, the tick retries as before.
      if (next.enabled && next.feedMode !== 'default') TL.maybeSwitchToFollowing();
    }
    // setSettings throws on a failed local write; this in-page persist is
    // best-effort (cache + root attrs already applied), so never surface an
    // unhandled rejection into the page tick.
    if (persist) S.setSettings(settings, true).catch(() => {});

    const changedKeys = Object.keys(next).filter((k) => !sameSettingVal(prev[k], next[k]));
    if (!changedKeys.length || changedKeys.every((k) => POPUP_ONLY_KEYS.has(k))) return;

    writeLocalCache(settings);
    applySettingsToRoot();
    if (!next.enabled) return;

    if (!wasEnabled && next.enabled) {
      markAllDirty(true);
      scheduleDomTick();
      return;
    }

    let needTick = false;
    if (changedKeys.some((k) => NAV_SYNC_KEYS.has(k))) {
      dirty.nav = true;
      dirty.hug = true;
      dirty.menu = true;
      needTick = true;
    }
    if (changedKeys.some((k) => SIDEBAR_SYNC_KEYS.has(k))) {
      dirty.sidebar = true;
      needTick = true;
    }
    if ((!prev.hidePostGrok && next.hidePostGrok) || (!prev.autoExpandPosts && next.autoExpandPosts)) {
      document.querySelectorAll('[data-bf-checked]').forEach((el) => el.removeAttribute('data-bf-checked'));
    }
    if (changedKeys.some((k) => TIMELINE_SYNC_KEYS.has(k))) {
      dirty.timeline = true;
      dirty.dm = true;
      dirty.fullTimeline = true;
      needTick = true;
    }
    // Zen exit button and title observer attach during the tick so static pages update live.
    if (changedKeys.includes('zenThreadMode') || changedKeys.includes('hideTitleNotifications')) {
      needTick = true;
    }
    if (next.unshortenTcoLinks && (!prev.unshortenTcoLinks || prev.stripTrackingParams !== next.stripTrackingParams)) {
      if (prev.unshortenTcoLinks && prev.stripTrackingParams !== next.stripTrackingParams) {
        restoreTcoLinks();
      }
      dirty.links = true;
      dirty.fullLinks = true;
      needTick = true;
    }

    if (needTick) scheduleDomTick();
  }

  S.onSettingsChanged((next) => applySettingsUpdate(next));

  if (settings.enabled) startObserver();
  else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startObserver, { once: true });
  }
  window.addEventListener('load', () => {
    if (settings.enabled && document.documentElement?.getAttribute('data-bf-enabled') !== 'true') {
      applySettingsToRoot();
      scheduleDomTick();
    }
  }, { once: true, passive: true });
})();
