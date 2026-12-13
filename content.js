/* ============================================================================
   Barefeed — content.js
   Zero-flash attribute sync, centralized X.com selector registry, dynamic
   nav & right-sidebar discovery, auto-expand posts, clean copied links,
   and press '/' to expand top-right Search.
   ============================================================================ */
(() => {
  'use strict';

  const S = globalThis.BarefeedSchema;
  if (!S) return;

  // === SECTION: Selectors & State ===

  const SELECTORS = Object.freeze({
    reactRoot: '#react-root',
    banner: 'header[role="banner"], [data-bf-primary-nav="true"], nav:has(a[href="/home"], a[href="/explore"])',
    nav: 'header[role="banner"] nav[role="navigation"], [data-bf-primary-nav="true"], nav:has(a[href="/home"], a[href="/explore"])',
    moreBtn: '[data-testid="AppTabBar_More_Menu"], nav[role="navigation"] button[aria-haspopup="menu"], [data-bf-primary-nav="true"] button[aria-haspopup="menu"]',
    primaryCol: '[data-testid="primaryColumn"], main',
    sidebarCol: '[data-testid="sidebarColumn"], main + aside',
    searchForm: 'form[role="search"]',
    searchInput: '[data-testid="SearchBox_Search_Input"]',
    cell: '[data-testid="cellInnerDiv"], main section ul > li[data-index], main [data-navigation-stop][data-href]',
    tweet: 'article[data-testid="tweet"], main section ul > li[data-index] article, main [data-navigation-stop][data-href] > article',
    showMoreBtn: '[data-testid="tweet-text-show-more-link"]',
    socialContext: '[data-testid="socialContext"]',
    userCell: '[data-testid="UserCell"]',
    dropdownMenu: '#layers [data-testid="Dropdown"], #layers [role="menu"], [data-base-ui-portal] [role="menu"], [data-slot="xds-menu-content"], [role="menu"]',
    layerMask: '#layers [data-testid="mask"]',
    modal: '[aria-modal="true"], [role="dialog"][data-slot="xds-modal-surface"]',
    chatDrawer: '[data-testid="chat-drawer-root"], [data-testid="DMDrawer"], [data-bf-dock="chat"], button[data-slot="xds-dock-launcher"]:has([data-icon*="chat" i], [data-icon*="message" i], [data-icon*="dm" i], [data-icon*="mail" i], [data-icon*="envelope" i], use[href*="chat" i], use[href*="message" i], use[href*="dm" i], use[href*="mail" i])',
    // Classic RNW + xweb post text body (used for Show More fallback & excluding real tweets)
    tweetText: 'div.letterforms-chirp, [data-testid="tweetText"]',
    // Sidebar account switcher & post button (supports both classic RNW and xweb dock triggers)
    accountSwitcher: '[data-testid="SideNav_AccountSwitcher_Button"], [data-bf-account-menu="true"]',
    xdsMenuTrigger: 'button[data-slot="xds-menu-trigger"]',
    postBtn: '[data-testid="SideNav_NewTweet_Button"], a[href="/compose/post"]',
    profileLink: 'a[data-testid="AppTabBar_Profile_Link"], [data-bf-nav-item="profile"]',
    // Timeline & explore ad/noise containers
    placementTracking: '[data-testid="placementTracking"]',
    trend: '[data-testid="trend"]',
    notification: '[data-testid="notification"]',
    inlineComposer: '[data-testid="tweetTextarea_0"]',
    // Profile gate & empty-state containers
    userName: '[data-testid="UserName"]',
    emptyState: '[data-testid="emptyState"]',
    emptyStateBtnText: '[data-testid="empty_state_button_text"]',
    emptyStateBodyText: '[data-testid="empty_state_body_text"]',
    // External t.co redirect links
    tcoLink: 'a[href^="https://t.co/"], a[href^="http://t.co/"]'
  });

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
    profile: 'data-bf-hide-nav-profile'
  });

  const FONT_STACKS = Object.freeze({
    default: 'TwitterChirp, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    system: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    serif: 'ui-serif, Georgia, "Times New Roman", Times, serif',
    mono: 'ui-monospace, "SF Mono", Consolas, Menlo, Monaco, monospace'
  });

  const SAFE_SVG_TAGS = new Set(['path', 'circle', 'rect', 'polygon', 'polyline', 'line', 'ellipse']);
  const SAFE_SVG_ATTRS = ['d', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'width', 'height', 'points', 'x1', 'y1', 'x2', 'y2', 'fill-rule', 'clip-rule'];

  const EXEMPT_ROUTE_RE = /^\/(i\/grok|messages|i\/chat|compose|settings)(\/|$)/i;
  const STATUS_ROUTE_RE = /^\/([^/]+\/status\/\d+|i\/articles\/)/i;
  const HOME_ROUTE_RE = /^\/(home)?$/i;
  const SEARCH_ROUTE_RE = /^\/search(\/|$)/i;
  const EXPLORE_ROUTE_RE = /^\/explore(\/|$)/i;
  const UNREAD_TITLE_RE = /^\(\d+\+?\)\s*/;

  const DM_ROUTE_RE = /^\/(messages|i\/chat)(\/|$)/i;
  const AD_LABEL_RE = /^(ad|promoted|sponsored|paid partnership|ad from\s+\S+|promoted by\s+.+|paid partnership with\s+.+|anuncio|promocionado|patrocinado|colaboraci[oó]n pagada|anuncio de\s+.+|promocionado por\s+.+|publicit[eé]|sponsoris[eé]|contenu sponsoris[eé]|partenariat r[eé]mun[eé]r[eé]|sponsoris[eé] par\s+.+|publicit[eé] de\s+.+|anzeige|werbung|gesponsert|bezahlte partnerschaft|gesponsert von\s+.+|anzeige von\s+.+|an[uú]ncio|promovido|parceria paga|promovido por\s+.+|an[uú]ncio de\s+.+|annuncio|sponsorizzato|contenuto sponsorizzato|partnership retribuita|sponsorizzato da\s+.+|promosso da\s+.+|advertentie|gesponsord|betaald partnerschap|gesponsord door\s+.+|プロモーション|広告|スポンサー|.+によるプロモーション|.+の広告|프로모션|광고|스폰서|.+ 프로모션|广告|推广|赞助|由.+推广|廣告|推廣|贊助|由.+推廣|विज्ञापन|प्रायोजित|प्रमोटेड|إعلان|مُروَّج|ممول|إعلان من\s+.+|reklam|tan[ıi]t[ıi]lan|sponsorlu|.+ taraf[ıi]ndan tan[ıi]t[ıi]ld[ıi]|iklan|dipromosikan|bersponsor|dipromosikan oleh\s+.+|реклама|продвигается|спонсорский|реклама от\s+.+|reklama|promowane|sponsorowane|promowane przez\s+.+)$/i;
  const NON_SUGGESTION_ROUTE_RE = /^\/search(\/|$)|\/(followers|following|verified_followers|members|moderators|likes|retweets|reposts)(\/|$)/i;

  const PROMOTED_SVG_PREFIX = 'M19.498 3h-15';
  const NOTIF_AD_SVG_PREFIX = 'M18.766 2H7.323l-4.8 12h5.324l';
  const PINNED_SVG_PREFIX = 'M13 21l-1 2-1-2v-5H4.5v-2.287l';
  const COMMUNITY_SVG_PREFIX = 'M7.471 21H.472l.029-1.027c.184';
  const REPOST_SVG_PREFIXES = ['M4.75 3.79', 'M4.5 3.88'];

  const PRE_PAPER_STORAGE_KEY = 'bf_pre_paper_mode_v1';

  let settings = S.sanitizeSettings(null);
  let previewSettings = null;
  let firstToastChecked = false;
  let firstToastScheduled = false;
  let lastPathname = location.pathname;
  let manualForYouSelected = false;
  let autoSwitchedThisVisit = false;
  let lastMoreClickAt = 0;
  let lastSkippedProfilePath = '';
  let lastSavedNavSignature = '';
  let lastSavedSidebarSignature = '';

  let rawTitle = document.title || '';
  let isUpdatingTitle = false;
  let titleObserver = null;
  let observedTitleEl = null;
  let domObserver = null;
  let observedRoot = null;
  let rafScheduled = false;
  let rafId = 0;
  let toastTimer = null;

  const dirty = {
    nav: true,
    sidebar: true,
    menu: true,
    timeline: true,
    dm: true,
    links: true,
    stylesheet: true,
    fullTimeline: true,
    fullLinks: true
  };
  const dirtyCells = new Set();
  const pendingLinkRoots = new Set();

  function markAllDirty(full = true) {
    dirty.nav = dirty.sidebar = dirty.menu = dirty.timeline = dirty.dm = dirty.links = dirty.stylesheet = true;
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
  let lastCheckedColorScheme = null;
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
    const active = previewSettings || settings;
    if (active.exemptWideRoutes && EXEMPT_ROUTE_RE.test(path)) return 'exempt';
    if (HOME_ROUTE_RE.test(path)) return 'home';
    if (SEARCH_ROUTE_RE.test(path)) return 'search';
    if (STATUS_ROUTE_RE.test(path)) return 'status';
    if (EXPLORE_ROUTE_RE.test(path)) return 'explore';
    return 'profile';
  }

  let detectedUiVersion = '';

  function detectUiVersion() {
    if (detectedUiVersion) return detectedUiVersion;
    for (const s of document.querySelectorAll('script[src]')) {
      const src = s.getAttribute('src') || '';
      if (/\/x-web\/x-web\/entry-client[^/]*\.js/i.test(src)) {
        detectedUiVersion = 'xweb';
        return detectedUiVersion;
      }
      if (/\/responsive-web\/client-web(?:-legacy)?\/main\.[^/]+\.js/i.test(src)) {
        detectedUiVersion = 'legacy';
        return detectedUiVersion;
      }
    }
    const root = document.documentElement;
    if (document.getElementById('react-root')) {
      detectedUiVersion = 'legacy';
      return detectedUiVersion;
    }
    if (
      root.hasAttribute('data-app-version') ||
      root.hasAttribute('data-theme') ||
      document.querySelector('[data-bf-primary-nav="true"], header[data-page-header]') ||
      document.querySelector('nav:has(a[href="/home"], a[href="/explore"])')
    ) {
      detectedUiVersion = 'xweb';
      return detectedUiVersion;
    }
    return '';
  }

  function updateUiAttribute() {
    const root = document.documentElement;
    if (!root) return;
    const ui = detectUiVersion();
    if (ui && root.getAttribute('data-bf-ui') !== ui) {
      root.setAttribute('data-bf-ui', ui);
    }
  }

  function runSafe(fn) {
    try {
      fn();
    } catch {}
  }

  function updateRouteAttribute() {
    const root = document.documentElement;
    const route = getRouteName(location.pathname);
    if (root.getAttribute('data-bf-route') !== route) {
      root.setAttribute('data-bf-route', route);
    }
  }

  function syncDynamicRootAttrs(forceCheck = false) {
    const root = document.documentElement;
    if (!root) return;

    const active = previewSettings || settings;
    const winW = window.innerWidth;
    const tlW = active.timelineWidth;
    if (forceCheck || winW !== lastSearchFitsWidth || tlW !== lastSearchFitsTimeline || lastViewportSearchFits === null) {
      lastSearchFitsWidth = winW;
      lastSearchFitsTimeline = tlW;
      const searchFits = String(winW - tlW >= 260);
      lastViewportSearchFits = searchFits;
      if (root.getAttribute('data-bf-search-fits') !== searchFits) {
        root.setAttribute('data-bf-search-fits', searchFits);
      }
    }

    const scheme = root.style.colorScheme || '';
    const xTheme = root.getAttribute('data-theme') || '';
    const hasBody = Boolean(document.body);
    const inlineBg = document.body?.style?.backgroundColor || '';
    const shouldCheckBody =
      forceCheck ||
      scheme !== lastCheckedColorScheme ||
      (bodyWasMissingForDarkCheck && hasBody) ||
      lastCachedXDark === null;

    let isXDark = lastCachedXDark === true;
    if (xTheme === 'dark' || scheme === 'dark' || inlineBg === 'rgb(0, 0, 0)' || inlineBg === 'rgb(5, 5, 5)') {
      isXDark = true;
      lastCheckedColorScheme = scheme;
      bodyWasMissingForDarkCheck = false;
    } else if (xTheme === 'light' || inlineBg === 'rgb(255, 255, 255)') {
      isXDark = false;
      lastCheckedColorScheme = scheme;
      bodyWasMissingForDarkCheck = false;
    } else if (shouldCheckBody) {
      lastCheckedColorScheme = scheme;
      if (hasBody) {
        bodyWasMissingForDarkCheck = false;
        try {
          const bg = getComputedStyle(document.body).backgroundColor;
          if (bg === 'rgb(0, 0, 0)' || bg === 'rgb(5, 5, 5)') isXDark = true;
          else if (bg === 'rgb(255, 255, 255)') isXDark = false;
        } catch {}
      } else {
        bodyWasMissingForDarkCheck = true;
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
      'data-bf-dim-theme': active.restoreDimTheme,
      'data-bf-font-family': active.fontFamily,
      'data-bf-custom-font-size': active.fontSize !== 15,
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
    syncDynamicRootAttrs(true);
    if (!active.enabled || !active.imageZoom) globalThis.BarefeedZoom?.resetAll(true);
    globalThis.BarefeedZoom?.syncListeners(Boolean(active.enabled && active.imageZoom));
    if (!active.enabled || !active.unshortenTcoLinks) restoreTcoLinks();
    cleanupFeatureArtifacts(active);
    root.style.setProperty('--bf-font-family', FONT_STACKS[active.fontFamily] || FONT_STACKS.default);
    root.style.setProperty('--bf-font-size', `${active.fontSize}px`);

    updateUiAttribute();
    updateRouteAttribute();
    applyNavOrder(active);
    syncDocumentTitle();
    scanRnwStylesheet();
    syncDynamicRnwStyle();

    if (!active.enabled) {
      stopObserver();
    } else if (document.readyState !== 'loading') {
      startObserver();
    }
  }

  // === SECTION: Right Sidebar Discovery ===
  /* --------------------------------------------------------------------------
     Right Sidebar Module Classification & Dynamic Box Discovery
     -------------------------------------------------------------------------- */

  function hashString32(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }

  function slugifyKey(prefix, label) {
    const ascii = String(label || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 32);
    if (ascii.length >= 2) return `${prefix}${ascii}`;
    return `${prefix}x_${hashString32(String(label || ''))}`;
  }

  function isFooterNav(el) {
    return Boolean(
      el &&
      el.tagName === 'NAV' &&
      el.querySelector('a[href*="tos"], a[href*="privacy"], a[href*="rules"]')
    );
  }

  function identifySidebarCard(el) {
    if (el.querySelector(SELECTORS.searchForm) || el.getAttribute('role') === 'listbox') return null;
    if (isFooterNav(el)) {
      return { key: 'sb_footer', label: 'Footer Links' };
    }
    const navFooter = Array.from(el.querySelectorAll('nav')).find(isFooterNav);
    if (navFooter && !el.querySelector('h2, h3, [role="heading"], aside, section')) {
      return { key: 'sb_footer', label: 'Footer Links' };
    }
    const labeled = el.matches('aside, section, [role="region"]')
      ? el
      : el.querySelector('aside[aria-label], section[aria-label], [role="region"][aria-label]');
    const aria = labeled?.getAttribute('aria-label')?.trim() || '';
    const heading = el.querySelector('h2 span, h2, h3 span, h3, [role="heading"]');
    const hText = heading?.textContent?.trim() || '';
    let fallbackSpanText = '';
    if (!aria && !hText) {
      for (const sp of el.querySelectorAll('div[dir="ltr"] > span, span')) {
        if (sp.closest('a, button, [role="button"]')) continue;
        const txt = (sp.textContent || '').trim();
        if (txt.length >= 2 && txt.length <= 48) {
          fallbackSpanText = txt;
          break;
        }
      }
    }
    const displayLabel = aria || hText || fallbackSpanText;

    if (el.querySelector('a[href*="/i/premium"], a[href*="/i/verified"], [data-testid="super-upsell-UpsellCardRenderProperties"]')) {
      return { key: 'sb_subscribe_to_premium', label: displayLabel || 'Subscribe to Premium' };
    }
    if (el.querySelector('[data-testid="grokBotMark"], a[href^="/i/grok"], svg[data-icon*="grok" i], use[href*="grok" i]')) {
      return { key: 'sb_grok', label: displayLabel || 'Grok' };
    }
    if (displayLabel) {
      return { key: slugifyKey('sb_', displayLabel), label: displayLabel };
    }
    return null;
  }

  function classifySidebarModules() {
    const sidebar = document.querySelector(SELECTORS.sidebarCol);
    if (!sidebar) return;

    const searchForm = sidebar.querySelector(SELECTORS.searchForm);
    const hasSearch = String(Boolean(searchForm));
    if (sidebar.dataset.bfHasSearch !== hasSearch) sidebar.dataset.bfHasSearch = hasSearch;

    if (settings.enabled && !settings.showRightSidebar && searchForm) {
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

      const info = identifySidebarCard(el);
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

      cardRoot.dataset.bfSbCard = info.key;
      const shouldHide = Boolean(settings.hiddenSidebarKeys[info.key]);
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

    const markPromo = settings.enabled && settings.hidePromotedPosts;
    for (const row of sidebar.querySelectorAll('[data-navigation-stop][data-href]')) {
      const isPromo = markPromo && Boolean(row.querySelector(`svg path[d^="${PROMOTED_SVG_PREFIX}"], svg[data-icon="icon-rocket"], a[href*="twclid="]`));
      if (isPromo) {
        if (row.dataset.bfHidden !== 'promoted') row.dataset.bfHidden = 'promoted';
      } else if (row.dataset.bfHidden === 'promoted') {
        delete row.dataset.bfHidden;
      }
    }
  }

  // === SECTION: Left Navigation Sync ===
  /* --------------------------------------------------------------------------
     Left Navigation Auto-Discovery & Live Icon Sync
     -------------------------------------------------------------------------- */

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

  const NON_SIDEBAR_HREF_RE = /^\/(settings|download_data|download_your_data|about|tos|privacy|rules|help|logout|login|account|i\/flow)(\/|$)/i;
  const RESERVED_SINGLE_SEGMENT_RE = /^\/(home|explore|notifications|messages|follow|jobs|settings|search|compose|tos|privacy|rules|about|help|login|logout|account)$/i;

  function getSvgIconName(el) {
    const svgIcon = el.querySelector('svg[data-icon]')?.getAttribute('data-icon') || '';
    if (svgIcon) return svgIcon.toLowerCase();
    const useHref = el.querySelector('svg use')?.getAttribute('href') || el.querySelector('svg use')?.getAttribute('xlink:href') || '';
    return useHref.toLowerCase();
  }

  function getPrimaryNav() {
    return document.querySelector('header[role="banner"] nav[role="navigation"]')
      || document.querySelector('[data-bf-primary-nav="true"]')
      || Array.from(document.querySelectorAll('nav')).find((n) =>
        !isFooterNav(n) &&
        Boolean(n.querySelector('[data-testid="AppTabBar_Home_Link"], [data-testid="AppTabBar_Explore_Link"], [data-testid="AppTabBar_More_Menu"], a[href="/home"], a[href="/explore"]'))
      )
      || null;
  }

  function tagPrimaryChrome() {
    const nav = getPrimaryNav();
    if (nav) {
      if (nav.dataset.bfPrimaryNav !== 'true') nav.dataset.bfPrimaryNav = 'true';
      const railRoot = nav.closest('header[role="banner"]') || nav.parentElement?.parentElement;
      if (railRoot) {
        const acctBtn =
          railRoot.querySelector('[data-testid="SideNav_AccountSwitcher_Button"]') ||
          Array.from(railRoot.querySelectorAll(SELECTORS.xdsMenuTrigger)).find((btn) =>
            !nav.contains(btn) &&
            Boolean(btn.querySelector('img[src*="profile_images"], [data-slot*="avatar" i], [data-icon="icon-more-dots-hor"], use[href="#icon-more-dots-hor"]'))
          );
        if (acctBtn && acctBtn.dataset.bfAccountMenu !== 'true') {
          acctBtn.dataset.bfAccountMenu = 'true';
        }
        const postBtn = railRoot.querySelector(SELECTORS.postBtn);
        const postInner = postBtn?.querySelector(':scope > div');
        if (postBtn && postInner) {
          const postLabel = (postBtn.getAttribute('aria-label') || postBtn.textContent || '').trim();
          if (postLabel && postInner.dataset.bfPostLabel !== postLabel) {
            postInner.dataset.bfPostLabel = postLabel;
          }
        }
      }
    }

    const sidebar = document.querySelector(SELECTORS.sidebarCol);
    if (sidebar) {
      for (const n of sidebar.querySelectorAll('nav')) {
        if (isFooterNav(n) && n.dataset.bfSidebarFooter !== 'true') {
          n.dataset.bfSidebarFooter = 'true';
        }
      }
    }

    for (const dock of document.querySelectorAll('button[data-slot="xds-dock-launcher"]')) {
      const icon = getSvgIconName(dock);
      let kind = '';
      if (icon.includes('grok')) kind = 'grok';
      else if (/(chat|message|dm|mail|envelope)/.test(icon)) kind = 'chat';
      if (kind && dock.dataset.bfDock !== kind) dock.dataset.bfDock = kind;
    }
  }

  function identifyNavKey(el, displayLabel) {
    const testId = el.getAttribute('data-testid') || '';
    if (testId === 'AppTabBar_More_Menu' || testId === 'SideNav_NewTweet_Button' || testId === 'SideNav_AccountSwitcher_Button') return null;
    if (el.tagName === 'BUTTON' && (el.getAttribute('aria-haspopup') === 'menu' || el.dataset.slot === 'xds-menu-trigger')) return null;

    const href = (el.getAttribute('href') || '').toLowerCase();
    if (href) {
      if (href === '/compose/post' || href.startsWith('/compose/post?')) return null;
      if (/^https?:\/\//i.test(href) && !/^https?:\/\/((www|mobile)\.)?(x|twitter)\.com\//i.test(href)) return null;
      if (NON_SIDEBAR_HREF_RE.test(href)) return null;
    }

    const icon = getSvgIconName(el);
    if (icon.includes('more-circle') || icon.includes('more-dots')) return null;

    if (testId === 'AppTabBar_Home_Link' || href === '/home' || icon.includes('home')) return 'home';
    if (testId === 'AppTabBar_Explore_Link' || href === '/explore' || icon.includes('search') || icon.includes('explore') || icon.includes('magnifying')) return 'explore';
    if (testId === 'AppTabBar_Notifications_Link' || href === '/notifications' || icon.includes('bell') || icon.includes('notif')) return 'notifications';
    if (testId === 'AppTabBar_DirectMessage_Link' || href === '/messages' || href === '/i/chat' || icon.includes('message') || icon.includes('chat') || icon.includes('mail') || icon.includes('dm')) return 'messages';
    if (href.includes('/calls') || icon.includes('call') || icon.includes('phone')) return 'calls';
    if (href.includes('connect_people') || href.includes('follow_people') || href === '/follow' || icon.includes('follow')) return 'follow';
    if (href.startsWith('/i/grok') || icon.includes('grok')) return 'grok';
    if (href.endsWith('/lists') || href.startsWith('/i/lists') || icon.includes('list')) return 'lists';
    if (href.includes('/history') || href.includes('bookmarks') || icon.includes('bookmark') || icon.includes('history')) return 'history';
    if (href.endsWith('/communities') || href.startsWith('/i/communities') || icon.includes('communit')) return 'communities';
    if (href.includes('verified-orgs') || href.startsWith('/i/premium-business') || icon.includes('verified-org') || icon.includes('briefcase') || icon.includes('building')) return 'verifiedOrgs';
    if (testId === 'premium-signup-tab' || href.includes('/i/premium') || icon.includes('premium')) return 'premium';
    if (href.startsWith('/jobs') || icon.includes('job')) return 'jobs';
    if (href.includes('creator') || href.includes('/i/jf/') || icon.includes('creator') || icon.includes('studio')) return 'creatorStudio';
    if (
      testId === 'AppTabBar_Profile_Link' ||
      icon.includes('person') ||
      icon.includes('profile') ||
      icon.includes('user') ||
      (/^\/[a-z0-9_]{1,15}$/i.test(href) && !RESERVED_SINGLE_SEGMENT_RE.test(href))
    ) {
      return 'profile';
    }

    const label = (displayLabel || '').trim();
    if (label) {
      return slugifyKey('custom_', label);
    }
    return null;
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

  function scanAndSyncNavItems() {
    const nav = getPrimaryNav();
    if (!nav) return;

    const discovered = [];
    const seen = new Set();

    for (const el of nav.querySelectorAll('a, button, [role="link"], [role="button"]')) {
      if (el.closest('#layers, [role="menu"], [data-testid="Dropdown"], [role="dialog"], footer')) continue;
      if (el.parentElement?.closest('nav :is(a, button, [role="link"], [role="button"])')) continue;
      const tid = el.getAttribute('data-testid') || '';
      if (tid === 'AppTabBar_More_Menu' || tid === 'SideNav_NewTweet_Button' || tid === 'SideNav_AccountSwitcher_Button') continue;

      const rawLabel = cleanNavLabel(el);
      const key = identifyNavKey(el, rawLabel);
      if (!key) continue;

      const finalLabel = rawLabel || key.charAt(0).toUpperCase() + key.slice(1);
      el.dataset.bfNavItem = key;
      el.dataset.bfNavLabel = finalLabel;

      const hiddenAttr = settings.hiddenNavKeys[key] ? 'true' : 'false';
      if (el.dataset.bfNavHidden !== hiddenAttr) el.dataset.bfNavHidden = hiddenAttr;

      if (!seen.has(key)) {
        seen.add(key);
        discovered.push({
          key,
          label: finalLabel,
          href: (el.getAttribute('href') || '').toLowerCase(),
          order: discovered.length,
          icon: extractSafeSvg(el)
        });
      }
    }

    if (discovered.length) {
      const sig = discovered.map((d) => `${d.order}:${d.key}:${d.label}`).join('|');
      if (sig !== lastSavedNavSignature) {
        lastSavedNavSignature = sig;
        S.setDetectedNav({ items: discovered, updatedAt: Date.now() });
        checkNewNavItems(discovered);
      }
    }
    applyNavOrder(settings);
  }

  function applyNavOrder(activeSettings) {
    const nav = getPrimaryNav();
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
    const moreBtn = nav.querySelector('[data-testid="AppTabBar_More_Menu"], button[aria-haspopup="menu"]');
    if (moreBtn) {
      if (enabled) {
        if (moreBtn.style.order !== tailOrder) moreBtn.style.order = tailOrder;
      } else if (moreBtn.style.order) {
        moreBtn.style.removeProperty('order');
      }
    }
  }

  // === SECTION: More Menu Collapse ===
  /* --------------------------------------------------------------------------
     Collapse Hidden Nav Items Into X.com's "More" Menu
     -------------------------------------------------------------------------- */

  function findMoreMenu() {
    const recentlyClicked = Date.now() - lastMoreClickAt < 1800;
    for (const menu of document.querySelectorAll(SELECTORS.dropdownMenu)) {
      if (menu.dataset.bfIsMoreMenu === '1') return menu;
      if (recentlyClicked || menu.querySelector('a[href="/settings"], a[href^="/settings/"], a[href="/i/monetization"]')) {
        menu.dataset.bfIsMoreMenu = '1';
        return menu;
      }
    }
    return null;
  }

  function extractNativeMenuFont(menu) {
    for (const item of menu.querySelectorAll('[role="menuitem"]:not([data-bf-injected="true"])')) {
      const node = item.querySelector('[dir="ltr"] span, [dir="ltr"], span') || item;
      const font = getComputedStyle(node).fontFamily;
      if (font && !/times/i.test(font)) return font;
    }
    return FONT_STACKS.default;
  }

  function syncMoreMenu() {
    const menu = findMoreMenu();
    if (!menu) return;

    const shouldCollapse = settings.enabled && settings.collapseHiddenToMore;
    const nav = shouldCollapse ? getPrimaryNav() : null;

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
        if (!key || added.has(key) || !settings.hiddenNavKeys[key]) continue;
        const label = origEl.dataset.bfNavLabel || key;
        const href = (origEl.getAttribute('href') || '').toLowerCase();
        if ((href && existingHrefs.has(href)) || existingLabels.has(label.toLowerCase())) continue;
        added.add(key);
        toInject.push({ key, label, origEl });
      }
    }

    const sig = shouldCollapse ? toInject.map((x) => x.key).join(',') : 'OFF';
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
      link.style.fontFamily = settings.fontFamily === 'default' ? nativeFont : (FONT_STACKS[settings.fontFamily] || nativeFont);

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
        const mask = document.querySelector(SELECTORS.layerMask);
        if (mask instanceof HTMLElement) mask.click();
        else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
        requestAnimationFrame(() => origEl.click());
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
  /* --------------------------------------------------------------------------
     Document Title Unread Count Management
     -------------------------------------------------------------------------- */

  function syncDocumentTitle() {
    if (isUpdatingTitle) return;
    const current = document.title;
    if (!current) return;

    if (UNREAD_TITLE_RE.test(current) || !rawTitle || current !== rawTitle.replace(UNREAD_TITLE_RE, '')) {
      rawTitle = current;
    }
    const target = (settings.enabled && settings.hideTitleNotifications)
      ? rawTitle.replace(UNREAD_TITLE_RE, '')
      : rawTitle;

    if (document.title !== target) {
      isUpdatingTitle = true;
      document.title = target;
      isUpdatingTitle = false;
    }
  }

  function detachTitleObserver() {
    if (titleObserver) {
      titleObserver.disconnect();
      titleObserver = null;
    }
    observedTitleEl = null;
  }

  function attachTitleObserver() {
    if (!settings.enabled || !settings.hideTitleNotifications) {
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
      if (!isUpdatingTitle) {
        rawTitle = document.title;
        syncDocumentTitle();
      }
    });
    titleObserver.observe(titleEl, { childList: true, characterData: true, subtree: true });
  }

  // === SECTION: Stylesheet Scan ===
  /* --------------------------------------------------------------------------
     React Native Web Stylesheet Scan (Full-Cascade Fonts & Zero-Flash Unblur)
     -------------------------------------------------------------------------- */

  let rnwStyleEl = null;
  let rnwScannedCount = 0;
  const rnwFontSelectors = new Set();
  const rnwBlurSelectors = new Set();
  let lastDynamicRnwCss = '';
  let dynamicRnwStyleEl = null;

  function expandSelectorList(selectorText, prefix) {
    return selectorText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => `${prefix} ${s}`);
  }

  function syncDynamicRnwStyle() {
    const needFonts = settings.enabled && settings.fontFamily !== 'default' && rnwFontSelectors.size > 0;
    const needUnblur = settings.enabled && settings.autoShowSensitiveMedia && rnwBlurSelectors.size > 0;

    if (!needFonts && !needUnblur) {
      const stale = dynamicRnwStyleEl || document.getElementById('bf-dynamic-rnw');
      if (stale) stale.remove();
      dynamicRnwStyleEl = null;
      lastDynamicRnwCss = '';
      return;
    }

    const parts = [];
    if (needFonts) {
      const fontPrefix = 'html[data-bf-enabled="true"]:is([data-bf-font-family="system"], [data-bf-font-family="serif"], [data-bf-font-family="mono"])';
      const sels = Array.from(rnwFontSelectors).flatMap((s) => expandSelectorList(s, fontPrefix));
      if (sels.length) {
        parts.push(`${sels.join(',\n')} {\n  font-family: var(--bf-font-family) !important;\n}`);
      }
    }
    if (needUnblur) {
      const blurPrefix = 'html[data-bf-enabled="true"][data-bf-auto-show-sensitive="true"]';
      const unblurSels = Array.from(rnwBlurSelectors).flatMap((s) => expandSelectorList(s, blurPrefix));
      const overlaySels = unblurSels.map((s) => `${s} + div`);
      if (unblurSels.length) {
        parts.push(`${unblurSels.join(',\n')} {\n  filter: none !important;\n}\n${overlaySels.join(',\n')} {\n  display: none !important;\n}`);
      }
    }

    const css = parts.join('\n');
    if (css === lastDynamicRnwCss && dynamicRnwStyleEl?.isConnected) return;
    lastDynamicRnwCss = css;

    if (!dynamicRnwStyleEl || !dynamicRnwStyleEl.isConnected) {
      dynamicRnwStyleEl = document.getElementById('bf-dynamic-rnw');
      if (!dynamicRnwStyleEl) {
        dynamicRnwStyleEl = document.createElement('style');
        dynamicRnwStyleEl.id = 'bf-dynamic-rnw';
        (document.head || document.documentElement).appendChild(dynamicRnwStyleEl);
      }
    }
    dynamicRnwStyleEl.textContent = css;
  }

  function scanRnwStylesheet() {
    if (!settings.enabled) return;
    if (settings.fontFamily === 'default' && !settings.autoShowSensitiveMedia) return;

    const styleEl = document.querySelector('style#react-native-stylesheet');
    if (!(styleEl instanceof HTMLStyleElement)) return;

    let rules;
    try {
      rules = styleEl.sheet?.cssRules;
    } catch {
      return;
    }
    if (!rules) return;

    if (styleEl !== rnwStyleEl || rules.length < rnwScannedCount) {
      rnwStyleEl = styleEl;
      rnwScannedCount = 0;
      rnwFontSelectors.clear();
      rnwBlurSelectors.clear();
    }

    if (rnwScannedCount >= rules.length) return;

    let added = false;
    for (let i = rnwScannedCount; i < rules.length; i++) {
      const rule = rules[i];
      if (!(rule instanceof CSSStyleRule) || !rule.selectorText) continue;
      try {
        const ff = rule.style.fontFamily;
        if (ff && ff.includes('TwitterChirp') && !ff.includes('TwitterChirpExtendedHeavy')) {
          if (!rnwFontSelectors.has(rule.selectorText)) {
            rnwFontSelectors.add(rule.selectorText);
            added = true;
          }
        }
        const flt = rule.style.filter;
        if (flt && flt.includes('blur(30px)')) {
          if (!rnwBlurSelectors.has(rule.selectorText)) {
            rnwBlurSelectors.add(rule.selectorText);
            added = true;
          }
        }
      } catch {}
    }
    rnwScannedCount = rules.length;
    if (added) syncDynamicRnwStyle();
  }

  // === SECTION: Timeline & Feed Classification ===
  /* --------------------------------------------------------------------------
     Auto-Switch to Following, Sensitive Profile Gate & Timeline Classification
     -------------------------------------------------------------------------- */

  function maybeSwitchToFollowing() {
    if (!settings.enabled || !HOME_ROUTE_RE.test(location.pathname)) return;

    const primary = document.querySelector(SELECTORS.primaryCol);
    if (!primary) return;

    const primaryTablist = primary.querySelector('[role="tablist"]');
    const tabs = primaryTablist ? Array.from(primaryTablist.querySelectorAll('[role="tab"]')) : [];
    const forYouTab = tabs.find((t) => t.getAttribute('data-pinned-timeline') === 'for-you')
      || (tabs.length >= 2 ? tabs[0] : null);
    const followingTab = tabs.find((t) => t.getAttribute('data-pinned-timeline') === 'following')
      || (tabs.length >= 2 ? tabs[1] : null);

    const isFollowingOnly = settings.feedMode === 'following-only';
    if (forYouTab) {
      if (isFollowingOnly && forYouTab.dataset.bfForYouTab !== 'true') {
        forYouTab.dataset.bfForYouTab = 'true';
      } else if (!isFollowingOnly && forYouTab.dataset.bfForYouTab) {
        delete forYouTab.dataset.bfForYouTab;
      }
    }

    if (isFollowingOnly || settings.feedMode === 'auto-following') {
      const canAutoSwitch = isFollowingOnly || (!manualForYouSelected && !autoSwitchedThisVisit);
      if (canAutoSwitch && followingTab) {
        autoSwitchedThisVisit = true;
        if (followingTab.getAttribute('aria-selected') !== 'true') {
          followingTab.click();
        }
      }
    }
  }

  function tagCellGrokAndExpand(cell, needPostGrok, needAutoExpand) {
    if (needPostGrok) {
      for (const el of cell.querySelectorAll('button:has(svg[data-icon*="grok" i], use[href*="grok" i]), [data-testid*="grok" i]')) {
        if (el.dataset.bfPostGrok !== 'true') el.dataset.bfPostGrok = 'true';
      }
    }
    if (needAutoExpand) {
      let showMore = cell.querySelector(SELECTORS.showMoreBtn);
      if (!showMore) {
        const tweet = cell.querySelector(SELECTORS.tweet);
        const textBox = tweet?.querySelector(SELECTORS.tweetText);
        if (textBox) {
          showMore = Array.from(textBox.querySelectorAll('button')).find((btn) =>
            !btn.hasAttribute('aria-haspopup') &&
            !btn.querySelector('svg') &&
            !btn.closest('a, [role="group"], [data-slot="embedded-tweet-frame"], [data-testid="card.wrapper"]')
          ) || null;
        }
      }
      if (showMore && !showMore.dataset.bfAutoExpanded) {
        showMore.dataset.bfAutoExpanded = '1';
        showMore.click();
      }
    }
  }

  const promotedCellCache = new WeakMap();
  const repostTweetCache = new WeakMap();
  const PROMOTED_SIGNAL_SEL = `svg path[d^="${PROMOTED_SVG_PREFIX}"], svg[data-icon="icon-rocket"], a[href*="twclid="], a[href*="/paid-partnerships-policy"], a[href*="business.x.com"], a[href*="ads.x.com"]`;
  const UPGRADE_CELL_SEL = 'a[href*="/i/premium"], a[href*="/i/verified"]';
  const ANALYTICS_CELL_SEL = 'a[href*="/quick_promote"], a[href*="/i/account_analytics"]';
  const CREATOR_SUB_SEL = '[data-testid="superFollowsUpsell"], [data-testid$="-subscribe"], a[href*="/creator-subscriptions"]';
  const ANALYTICS_BOX_EXCLUDE_SEL = '[role="group"], [data-testid="tweetText"], a[href*="/analytics"], [data-testid="User-Name"]';

  function clearAttrs(selector, attrs) {
    for (const el of document.querySelectorAll(selector)) {
      for (const attr of attrs) el.removeAttribute(attr);
    }
  }

  function clearHiddenByType(types) {
    const set = types instanceof Set ? types : new Set(types);
    for (const el of document.querySelectorAll('[data-bf-hidden]')) {
      if (set.has(el.dataset.bfHidden)) {
        delete el.dataset.bfHidden;
        if (el.dataset.bfSugEnd) delete el.dataset.bfSugEnd;
        if (el.dataset.bfRepostOpen) delete el.dataset.bfRepostOpen;
        if (el.dataset.bfDiscoverMode) delete el.dataset.bfDiscoverMode;
      }
    }
  }

  function cleanupFeatureArtifacts(active) {
    const onHome = HOME_ROUTE_RE.test(location.pathname);
    const hiddenToClear = [];
    if (!active.enabled || !active.hidePromotedPosts) hiddenToClear.push('promoted');
    if (!active.enabled || !active.hideTopicsToFollow) hiddenToClear.push('suggestion');
    if (!active.enabled || !active.hideDiscoverMore || !STATUS_ROUTE_RE.test(location.pathname)) hiddenToClear.push('discover');
    if (!active.enabled || !active.hideHomeReposts || !onHome) hiddenToClear.push('repost');
    if (!active.enabled || (!active.hideUpgradeNags && !active.hideVerifiedNags)) hiddenToClear.push('upgrade');
    if (!active.enabled || (!active.hideUpgradeNags && !active.hideAnalyticsUpsells)) hiddenToClear.push('analytics-upsell');
    if (!active.enabled || (!active.hideUpgradeNags && !active.hideCreatorSubs)) hiddenToClear.push('creator-sub');
    if (!active.enabled || !active.hideInlineComposer || !onHome) hiddenToClear.push('inline-composer');
    if (hiddenToClear.length > 0) clearHiddenByType(hiddenToClear);

    if (!active.enabled || !active.hidePostGrok) {
      clearAttrs('[data-bf-post-grok]', ['data-bf-post-grok']);
    }
    if (!active.enabled || active.feedMode !== 'following-only' || !onHome) {
      clearAttrs('[data-bf-for-you-tab]', ['data-bf-for-you-tab']);
    }
    if (!active.enabled || active.showRightSidebar) {
      clearAttrs('[data-bf-search-keep], [data-bf-sidebar-drop]', ['data-bf-search-keep', 'data-bf-sidebar-drop']);
    }
    if (!active.enabled || !active.zenThreadMode) {
      document.getElementById('bf-exit-zen')?.remove();
    }
    if (!active.enabled || !active.hideTitleNotifications) {
      detachTitleObserver();
    }
    if (!active.enabled) {
      clearAttrs(
        '[data-bf-has-search], [data-bf-sb-card], [data-bf-sb-hidden]',
        ['data-bf-has-search', 'data-bf-sb-card', 'data-bf-sb-hidden']
      );
      clearAttrs(
        '[data-bf-nav-item], [data-bf-nav-label], [data-bf-nav-hidden], [data-bf-primary-nav], [data-bf-account-menu], [data-bf-sidebar-footer], [data-bf-post-label], [data-bf-dock]',
        ['data-bf-nav-item', 'data-bf-nav-label', 'data-bf-nav-hidden', 'data-bf-primary-nav', 'data-bf-account-menu', 'data-bf-sidebar-footer', 'data-bf-post-label', 'data-bf-dock']
      );
      clearAttrs(
        '[data-bf-checked], [data-bf-cell-sig], [data-bf-checked-repost]',
        ['data-bf-checked', 'data-bf-cell-sig', 'data-bf-checked-repost']
      );
      for (const el of document.querySelectorAll('[data-bf-injected="true"]')) el.remove();
      for (const menu of document.querySelectorAll('[data-bf-is-more-menu]')) {
        menu.removeAttribute('data-bf-is-more-menu');
        menu.removeAttribute('data-bf-signature');
        menu.style.removeProperty('--bf-native-menu-font');
      }
      document.getElementById('bf-first-toast-host')?.remove();
    }
  }

  function hasAdLabelText(root, selector, excludeSel, requireLinkOrSvg) {
    for (const el of root.querySelectorAll(selector)) {
      if (el.children.length > 0 && el.tagName !== 'A') continue;
      if (excludeSel && el.closest(excludeSel)) continue;
      const txt = (el.textContent || '').trim();
      if (txt.length > 0 && txt.length <= 48 && AD_LABEL_RE.test(txt)) {
        if (!requireLinkOrSvg || el.tagName === 'A' || el.parentElement?.querySelector('svg')) return true;
      }
    }
    return false;
  }

  function syncPromotedHidden(target, isPromoted) {
    if (target.dataset.bfHidden && target.dataset.bfHidden !== 'promoted') return;
    if (isPromoted) {
      if (target.dataset.bfHidden !== 'promoted') target.dataset.bfHidden = 'promoted';
    } else if (target.dataset.bfHidden === 'promoted') {
      delete target.dataset.bfHidden;
    }
  }

  function tagTweetAnalyticsUpsells(tweet, needAnalyticsUpsell) {
    if (!needAnalyticsUpsell || !tweet) return;
    for (const link of tweet.querySelectorAll('a[href*="/i/account_analytics"], a[href*="/quick_promote"], a[href*="/i/premium"]')) {
      if (link.closest('article') !== tweet) continue;
      if (link.closest('[data-testid="tweetText"], [data-testid="card.wrapper"], [data-testid="User-Name"], [data-slot="embedded-tweet-frame"]')) continue;
      const isPremiumLink = (link.getAttribute('href') || '').includes('/i/premium');
      const isStyledButtonSibling = Boolean(link.closest('div[style] > button ~ div'));
      if (isPremiumLink && !isStyledButtonSibling) {
        const directWrap = link.closest('div');
        if (!directWrap || directWrap.querySelector(ANALYTICS_BOX_EXCLUDE_SEL)) continue;
      }
      let box = null;
      let cur = link.parentElement;
      while (cur && cur !== tweet) {
        if (cur.matches('[data-testid="tweetText"], [data-testid="card.wrapper"]')) {
          box = null;
          break;
        }
        if (cur.querySelector(ANALYTICS_BOX_EXCLUDE_SEL)) break;
        if (cur.tagName === 'DIV' || cur.tagName === 'SECTION') box = cur;
        cur = cur.parentElement;
      }
      if (isStyledButtonSibling && cur && cur !== tweet && cur.matches('div') && cur.querySelector(':scope > div[style] > button ~ div')) {
        box = cur;
      }
      if (box && box.dataset.bfHidden !== 'analytics-upsell') {
        box.dataset.bfHidden = 'analytics-upsell';
      }
    }
  }

  function isPromotedCell(cell, sig = '') {
    const promoSig = `${sig}|${cell.getElementsByTagName('a').length}|${cell.getElementsByTagName('svg').length}|${cell.getElementsByTagName('span').length}`;
    const cached = promotedCellCache.get(cell);
    if (cached && cached.sig === promoSig) return cached.result;

    const result = computeIsPromotedCell(cell);
    promotedCellCache.set(cell, { sig: promoSig, result });
    return result;
  }

  function isPromotedConversation(conv) {
    const promoSig = `conv|${conv.getElementsByTagName('a').length}|${conv.getElementsByTagName('svg').length}`;
    const cached = promotedCellCache.get(conv);
    if (cached && cached.sig === promoSig) return cached.result;

    // Strict structural ad signals only — never run text regex on DM preview text or sender names
    const result = Boolean(conv.querySelector(`[data-testid="placementTracking"], [data-testid*="promoted" i], ${PROMOTED_SIGNAL_SEL}`));
    promotedCellCache.set(conv, { sig: promoSig, result });
    return result;
  }

  function computeIsPromotedCell(cell) {
    if (cell.querySelector(`${SELECTORS.placementTracking} article[data-testid="tweet"]`)) return true;
    if (cell.querySelector(`${SELECTORS.trend} path[d^="${PROMOTED_SVG_PREFIX}"]`)) return true;
    if (cell.querySelector(`${SELECTORS.notification} svg path[d^="${NOTIF_AD_SVG_PREFIX}"]`)) return true;

    const tweet = cell.querySelector(SELECTORS.tweet) || (cell.matches('article') ? cell : null);
    const trend = !tweet ? cell.querySelector(SELECTORS.trend) : null;
    const userCell = !tweet && !trend ? cell.querySelector(SELECTORS.userCell) : null;
    const notif = !tweet && !trend && !userCell ? cell.querySelector(SELECTORS.notification) : null;
    const scope = tweet || trend || userCell || notif;

    // Explore Spotlight/Takeover or xweb notification cell without tweet/trend/userCell
    if (!scope) {
      if (!EXPLORE_ROUTE_RE.test(location.pathname) && !location.pathname.startsWith('/notifications')) return false;
      if (cell.querySelector(`svg path[d^="${NOTIF_AD_SVG_PREFIX}"], ${PROMOTED_SIGNAL_SEL}`)) return true;
      const pt = cell.querySelector(SELECTORS.placementTracking);
      if (pt && !pt.querySelector('video, [data-testid="videoPlayer"]')) return true;
      return hasAdLabelText(cell, 'a, span', 'h1, h2, h3, [role="heading"], [data-testid="tweetText"], [data-testid="User-Name"], [dir="auto"]', true);
    }

    // Strict UserCell detection: require an explicit promoted/ad indicator so normal accounts are never hidden
    if (userCell && !tweet && !trend) {
      if (userCell.querySelector(`${SELECTORS.placementTracking}, ${PROMOTED_SIGNAL_SEL}`)) return true;
      return hasAdLabelText(userCell, 'span', '[data-testid="User-Name"], a[href], [dir="auto"]', true);
    }

    // Fast targeted checks for tweet / trend / notification ad disclosures before scanning leaf text nodes
    if (scope.querySelector(PROMOTED_SIGNAL_SEL)) return true;
    if (notif) {
      const pt = notif.querySelector(SELECTORS.placementTracking);
      if (pt && !pt.querySelector('video, [data-testid="videoPlayer"]')) return true;
    }
    const adDisclosure = scope.querySelector('a[href]:has(+ button :is(use[href="#icon-more-dots-hor"], svg[data-icon="icon-more-dots-hor"]))');
    if (adDisclosure && /^\/[a-zA-Z\d_]{1,20}$/.test(adDisclosure.getAttribute('href') || '')) return true;

    const excludeSel = `[data-testid="tweetText"], [data-testid="User-Name"], [role="group"], [data-testid="card.wrapper"], [data-slot="embedded-tweet-frame"], video, [data-testid="videoPlayer"]${notif ? ', [dir="auto"]' : ''}`;
    return hasAdLabelText(scope, 'a, span', excludeSel, false);
  }

  function isRepostTweet(tweet) {
    const sig = `${tweet.getElementsByTagName('svg').length}|${tweet.firstElementChild?.textContent?.length || 0}`;
    const cached = repostTweetCache.get(tweet);
    if (cached && cached.sig === sig) return cached.result;

    const result = computeIsRepostTweet(tweet);
    repostTweetCache.set(tweet, { sig, result });
    return result;
  }

  function computeIsRepostTweet(tweet) {
    const topIconEl = tweet.querySelector('svg:not([role="group"] *):not([data-engagement-action] *):not([data-slot="embedded-tweet-frame"] *):not([data-testid="card.wrapper"] *)');
    const firstIcon = topIconEl?.getAttribute('data-icon') || topIconEl?.querySelector('use')?.getAttribute('href') || '';
    if (firstIcon === 'icon-pin-fill' || firstIcon === '#icon-pin-fill' || firstIcon === 'icon-communities-fill' || firstIcon === '#icon-communities-fill') {
      return false;
    }
    if (firstIcon === 'icon-repost-fill' || firstIcon === '#icon-repost-fill') return true;

    const svgPath = topIconEl?.querySelector('path')?.getAttribute('d') || '';
    if (svgPath.startsWith(PINNED_SVG_PREFIX) || svgPath.startsWith(COMMUNITY_SVG_PREFIX)) return false;
    return REPOST_SVG_PREFIXES.some((prefix) => svgPath.startsWith(prefix));
  }

  function isReplyToPreviousTweet(tweet) {
    const line = tweet.firstElementChild?.firstElementChild?.firstElementChild?.firstElementChild?.firstElementChild?.firstElementChild;
    if (!line) return false;
    if (line.style?.width === '2px' || line.classList?.contains('w-0.5') || line.classList?.contains('w-[2px]')) {
      return true;
    }
    // Zero-layout-thrash structural check: empty leaf line div above the avatar wrapper
    return (
      line.childElementCount === 0 &&
      !line.textContent?.trim() &&
      Boolean(line.parentElement?.nextElementSibling?.querySelector('[data-testid*="UserAvatar"], img[src*="profile_images"]'))
    );
  }

  function getCellTranslateY(cell) {
    const tf = cell.style?.transform || '';
    const m = /translateY\(([-\d.]+)px\)/.exec(tf);
    return m ? Number(m[1]) : null;
  }

  function maybeSkipSensitiveProfileGate() {
    if (!settings.enabled || !settings.autoShowSensitiveMedia) return;
    if (getRouteName(location.pathname) !== 'profile' || location.pathname.startsWith('/notifications')) return;
    if (lastSkippedProfilePath === location.pathname) return;

    const primary = document.querySelector(SELECTORS.primaryCol);
    if (!primary || primary.querySelector(SELECTORS.tweet)) return;
    if (primary.querySelector('[data-testid$="-unblock"]')) return;

    // xweb sensitive profile gate: require valid profile stats + sensitive warning icon + non-header/non-follow button
    if (detectUiVersion() === 'xweb') {
      const hasProfileStats = Boolean(primary.querySelector('a[href$="/followers"], a[href$="/following"], a[href$="/verified_followers"]'));
      if (!hasProfileStats) return;
      for (const box of primary.querySelectorAll('section, div')) {
        if (box.closest('header, [role="tablist"]') || box.querySelector('a[href$="/followers"], a[href$="/following"], a[href*="rules"], a[href*="suspended"]')) continue;
        if (!box.querySelector('svg[data-icon*="eye" i], svg[data-icon*="warning" i], use[href*="eye" i], use[href*="warning" i]')) continue;
        const btns = Array.from(box.querySelectorAll('button')).filter((b) =>
          !b.querySelector('svg') &&
          !b.closest('a, [role="tablist"]') &&
          !/-(follow|unfollow|unblock)$/.test(b.getAttribute('data-testid') || '')
        );
        if (btns.length !== 1 || btns[0].dataset.bfAutoSkipped === '1') continue;
        btns[0].dataset.bfAutoSkipped = '1';
        lastSkippedProfilePath = location.pathname;
        btns[0].click();
        return;
      }
    }

    if (!primary.querySelector(SELECTORS.userName)) return;

    for (const container of primary.querySelectorAll(SELECTORS.emptyState)) {
      if (container.querySelector('a[href*="rules"], a[href*="suspended"]')) continue;
      const btnText = container.querySelector(SELECTORS.emptyStateBtnText);
      if (!btnText || btnText.dataset.bfAutoSkipped === '1') continue;

      const clickable = btnText.closest('button, [role="button"]') || btnText;
      if (clickable.dataset.bfAutoSkipped === '1') continue;
      if (clickable.querySelector('svg')) continue;
      if (clickable.closest('[data-testid$="-follow"], [data-testid$="-unblock"], [data-testid$="-unfollow"]')) continue;

      const hasBodyText = Boolean(container.querySelector(SELECTORS.emptyStateBodyText));
      if (!hasBodyText) continue;

      clickable.dataset.bfAutoSkipped = '1';
      btnText.dataset.bfAutoSkipped = '1';
      lastSkippedProfilePath = location.pathname;
      clickable.click();
      return;
    }
  }

  function classifyNonTweetCell(cell, flags) {
    if (flags.needInlineComposer && cell.querySelector(SELECTORS.inlineComposer)) {
      cell.dataset.bfHidden = 'inline-composer';
      return true;
    }
    if ((flags.needUpgrade || flags.needAnalyticsUpsell || flags.needCreatorSub) && !cell.querySelector(SELECTORS.tweetText)) {
      if (flags.needUpgrade && cell.querySelector(UPGRADE_CELL_SEL)) {
        cell.dataset.bfHidden = 'upgrade';
        return true;
      }
      if (flags.needAnalyticsUpsell && cell.querySelector(ANALYTICS_CELL_SEL)) {
        cell.dataset.bfHidden = 'analytics-upsell';
        return true;
      }
      if (flags.needCreatorSub && cell.querySelector(CREATOR_SUB_SEL)) {
        cell.dataset.bfHidden = 'creator-sub';
        return true;
      }
    }
    const h = cell.dataset.bfHidden;
    if (h === 'upgrade' || h === 'analytics-upsell' || h === 'creator-sub' || h === 'inline-composer') {
      delete cell.dataset.bfHidden;
    }
    return false;
  }

  function classifyTimelineCells(changedCells = null, checkDm = true) {
    if (!settings.enabled) return;

    const needPromoted = settings.hidePromotedPosts;
    const needSuggestions = settings.hideTopicsToFollow;
    const needDiscover = settings.hideDiscoverMore && STATUS_ROUTE_RE.test(location.pathname);
    const needPostGrok = settings.hidePostGrok;
    const needReposts = settings.hideHomeReposts && HOME_ROUTE_RE.test(location.pathname);
    const needAutoExpand = settings.autoExpandPosts;
    const needUpgrade = settings.hideUpgradeNags || settings.hideVerifiedNags;
    const needAnalyticsUpsell = settings.hideUpgradeNags || settings.hideAnalyticsUpsells;
    const needCreatorSub = settings.hideUpgradeNags || settings.hideCreatorSubs;
    const needInlineComposer = settings.hideInlineComposer && HOME_ROUTE_RE.test(location.pathname);

    if (
      !needPromoted && !needSuggestions && !needDiscover && !needPostGrok &&
      !needReposts && !needAutoExpand && !needUpgrade && !needAnalyticsUpsell &&
      !needCreatorSub && !needInlineComposer
    ) return;

    const primary = document.querySelector(SELECTORS.primaryCol);
    const incremental = Array.isArray(changedCells);
    const nonTweetFlags = { needUpgrade, needAnalyticsUpsell, needCreatorSub, needInlineComposer };

    if (primary) {
      const hasSequential = needReposts || needDiscover || needSuggestions;
      let cells;
      let dirtySet = null;

      if (incremental && !hasSequential) {
        cells = changedCells.filter((c) => c.isConnected && primary.contains(c));
      } else {
        cells = Array.from(primary.querySelectorAll(SELECTORS.cell));
        if (incremental) {
          const baseDirty = new Set(changedCells);
          dirtySet = new Set(changedCells);
          for (let i = 0; i < cells.length; i++) {
            if (baseDirty.has(cells[i])) {
              if (i > 0) dirtySet.add(cells[i - 1]);
              if (i > 1 && !cells[i - 1].textContent?.trim()) dirtySet.add(cells[i - 2]);
              if (i + 1 < cells.length) dirtySet.add(cells[i + 1]);
            }
          }
        }
      }

      const allowStructuralSuggestions = !NON_SUGGESTION_ROUTE_RE.test(location.pathname);
      let hidPrevRepost = false;
      let inSuggestion = false;
      let inDiscover = false;
      let discoverStartY = null;
      let inAuthorMore = false;

      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        const isDirty = !dirtySet || dirtySet.has(cell);
        const alreadyChecked = cell.dataset.bfChecked === '1';

        // Fast path: carry forward sequential state on unchanged cells without querying DOM
        if (!isDirty && alreadyChecked && !inDiscover && !inAuthorMore && !inSuggestion && !hidPrevRepost) {
          const prevHidden = cell.dataset.bfHidden;
          if (prevHidden === 'suggestion' && cell.dataset.bfSugEnd !== '1') inSuggestion = true;
          else if (prevHidden === 'discover') {
            if (cell.dataset.bfDiscoverMode === 'discover') {
              inDiscover = true;
              discoverStartY = getCellTranslateY(cell);
            } else if (cell.dataset.bfDiscoverMode === 'author-start') {
              inAuthorMore = true;
            }
          } else if (prevHidden === 'repost') {
            hidPrevRepost = cell.dataset.bfRepostOpen === '1';
          }
          continue;
        }

        if (!isDirty && alreadyChecked) {
          const prevHidden = cell.dataset.bfHidden;
          if (inDiscover) {
            if (prevHidden !== 'discover') cell.dataset.bfHidden = 'discover';
            continue;
          }
          if (inSuggestion && prevHidden === 'suggestion') {
            if (cell.dataset.bfSugEnd === '1') inSuggestion = false;
            continue;
          }
          if (inAuthorMore && prevHidden === 'discover') {
            if (cell.dataset.bfDiscoverMode === 'author-end') inAuthorMore = false;
            continue;
          }
          if (hidPrevRepost && prevHidden === 'repost') {
            hidPrevRepost = cell.dataset.bfRepostOpen === '1';
            continue;
          }
        }

        const statusHref = cell.querySelector('a[href*="/status/"]')?.getAttribute('href') || '';
        let hasTweet;
        let tweetEl;
        let txt = null;
        const getTweet = () => (tweetEl === undefined ? (tweetEl = cell.querySelector(SELECTORS.tweet)) : tweetEl);
        const getHasTweet = () => (hasTweet === undefined ? (hasTweet = Boolean(getTweet())) : hasTweet);
        const getTxt = () => (txt === null ? (txt = (cell.textContent || '').trim()) : txt);

        let sig = statusHref;
        if (!sig) {
          const t = getTxt();
          if (!getHasTweet() && !t) continue;
          sig = `${t.slice(0, 40)}|${t.length}`;
        }

        if (cell.dataset.bfCellSig !== sig) {
          cell.dataset.bfCellSig = sig;
          delete cell.dataset.bfChecked;
          delete cell.dataset.bfHidden;
          delete cell.dataset.bfCheckedRepost;
          delete cell.dataset.bfPostGrok;
          delete cell.dataset.bfSugEnd;
          delete cell.dataset.bfRepostOpen;
          delete cell.dataset.bfDiscoverMode;
        }

        if (cell.dataset.bfChecked !== '1') {
          cell.dataset.bfChecked = '1';
          tagCellGrokAndExpand(cell, needPostGrok, needAutoExpand);
        }
        if (needAnalyticsUpsell && getHasTweet()) {
          tagTweetAnalyticsUpsells(getTweet(), true);
        }

        if (needReposts) {
          const tweet = getTweet();
          if (tweet) {
            if (isRepostTweet(tweet)) {
              cell.dataset.bfCheckedRepost = '1';
              cell.dataset.bfHidden = 'repost';
              cell.dataset.bfRepostOpen = '1';
              hidPrevRepost = true;
              continue;
            }
            if (hidPrevRepost && isReplyToPreviousTweet(tweet)) {
              cell.dataset.bfCheckedRepost = '1';
              cell.dataset.bfHidden = 'repost';
              cell.dataset.bfRepostOpen = '1';
              continue;
            }
            hidPrevRepost = false;
            delete cell.dataset.bfRepostOpen;
            if (cell.dataset.bfHidden === 'repost') delete cell.dataset.bfHidden;
          } else if (hidPrevRepost) {
            const isThreadLink = Boolean(cell.querySelector('a[href*="/status/"]'));
            const isSeparatorOnly = Boolean(cell.querySelector('[role="separator"]')) && !getTxt();
            if (isThreadLink || isSeparatorOnly) {
              cell.dataset.bfHidden = 'repost';
              if (isThreadLink) {
                hidPrevRepost = false;
                delete cell.dataset.bfRepostOpen;
              } else {
                cell.dataset.bfRepostOpen = '1';
              }
              continue;
            }
            hidPrevRepost = false;
            delete cell.dataset.bfRepostOpen;
          } else if (cell.dataset.bfHidden === 'repost') {
            delete cell.dataset.bfHidden;
            delete cell.dataset.bfRepostOpen;
          }
        } else if (cell.dataset.bfHidden === 'repost') {
          delete cell.dataset.bfHidden;
          delete cell.dataset.bfRepostOpen;
        }

        if (needDiscover) {
          if (inDiscover) {
            cell.dataset.bfHidden = 'discover';
            cell.dataset.bfDiscoverMode = 'discover';
            continue;
          }

          if (!getHasTweet() && cell.querySelector('a[href^="/i/user/"]')) {
            let foundHeadingOffset = 0;
            for (let offset = 2; offset <= 4; offset++) {
              const prev = cells[i - offset];
              if (!prev || prev.querySelector(SELECTORS.tweet)) continue;
              const prevH = prev.querySelector('h2[role="heading"]');
              if (prevH && !(prevH.nextElementSibling?.tagName === 'DIV' && prevH.nextElementSibling.hasAttribute('dir'))) {
                foundHeadingOffset = offset;
                break;
              }
            }
            if (foundHeadingOffset > 0) {
              for (let k = i - foundHeadingOffset; k <= i; k++) {
                cells[k].dataset.bfHidden = 'discover';
                cells[k].dataset.bfDiscoverMode = k === i ? 'author-end' : 'author-start';
              }
              inAuthorMore = false;
              continue;
            }
          }

          if (inAuthorMore) {
            if (getHasTweet()) {
              cell.dataset.bfHidden = 'discover';
              cell.dataset.bfDiscoverMode = 'author-start';
              continue;
            }
            if (cell.querySelector('a[href^="/i/user/"]')) {
              cell.dataset.bfHidden = 'discover';
              cell.dataset.bfDiscoverMode = 'author-end';
              inAuthorMore = false;
              continue;
            }
            inAuthorMore = false;
          }

          const heading = !getHasTweet() ? cell.querySelector('h2[role="heading"]') : null;
          if (heading) {
            const isDiscoverStruct =
              heading.nextElementSibling?.tagName === 'DIV' &&
              heading.nextElementSibling.hasAttribute('dir');
            if (isDiscoverStruct) {
              inDiscover = true;
              discoverStartY = getCellTranslateY(cell);
              cell.dataset.bfHidden = 'discover';
              cell.dataset.bfDiscoverMode = 'discover';
              if (discoverStartY !== null && discoverStartY > 0) {
                for (let k = 0; k < i; k++) {
                  const prevY = getCellTranslateY(cells[k]);
                  if (prevY !== null && prevY >= discoverStartY && !cells[k].dataset.bfHidden) {
                    cells[k].dataset.bfHidden = 'discover';
                    cells[k].dataset.bfDiscoverMode = 'discover';
                  }
                }
              }
              continue;
            }
            let hasAuthorMoreFooter = false;
            for (let offset = 2; offset <= 5 && i + offset < cells.length; offset++) {
              const ahead = cells[i + offset];
              if (!ahead.querySelector(SELECTORS.tweet) && ahead.querySelector('a[href^="/i/user/"]')) {
                hasAuthorMoreFooter = true;
                break;
              }
            }
            if (hasAuthorMoreFooter) {
              inAuthorMore = true;
              cell.dataset.bfHidden = 'discover';
              cell.dataset.bfDiscoverMode = 'author-start';
              continue;
            }
          }

          if (discoverStartY !== null && discoverStartY > 0) {
            const cellY = getCellTranslateY(cell);
            if (cellY !== null && cellY >= discoverStartY) {
              cell.dataset.bfHidden = 'discover';
              cell.dataset.bfDiscoverMode = 'discover';
              continue;
            }
          }

          if (cell.dataset.bfHidden === 'discover') {
            delete cell.dataset.bfHidden;
            delete cell.dataset.bfDiscoverMode;
          }
        } else if (cell.dataset.bfHidden === 'discover') {
          delete cell.dataset.bfHidden;
          delete cell.dataset.bfDiscoverMode;
        }

        if (needSuggestions) {
          const h = !getHasTweet() ? cell.querySelector('h2, h3, [role="heading"]') : null;
          const rawNext = cells[i + 1];
          const nextCell = (rawNext && !rawNext.textContent?.trim() && !rawNext.querySelector('a, button, article, svg'))
            ? cells[i + 2]
            : rawNext;
          const nextIsSuggestionItem = Boolean(
            allowStructuralSuggestions &&
            nextCell &&
            !nextCell.querySelector(SELECTORS.tweet) &&
            nextCell.querySelector(`${SELECTORS.userCell}, [data-testid="TopicCard"], [data-who-to-follow], a[href^="/i/topics/"]`)
          );
          if (!getHasTweet() && cell.querySelector('[data-who-to-follow]')) {
            cell.dataset.bfHidden = 'suggestion';
            delete cell.dataset.bfSugEnd;
            continue;
          }
          if (h && nextIsSuggestionItem) {
            inSuggestion = true;
            cell.dataset.bfHidden = 'suggestion';
            delete cell.dataset.bfSugEnd;
            continue;
          }
          if (inSuggestion) {
            const isItem = !getHasTweet() && Boolean(cell.querySelector(`${SELECTORS.userCell}, [data-testid="TopicCard"], [data-who-to-follow], a[href^="/i/topics/"]`));
            const isMore = !getHasTweet() && !isItem && Boolean(
              cell.querySelector('a[href*="/i/connect_people"], a[href*="/i/lists/suggested"], a[href*="/i/topics"], a[href*="/i/flow"], a[href^="/i/"]')
            );
            if (isItem || isMore) {
              cell.dataset.bfHidden = 'suggestion';
              if (isMore) {
                inSuggestion = false;
                cell.dataset.bfSugEnd = '1';
              } else {
                delete cell.dataset.bfSugEnd;
              }
              continue;
            }
            inSuggestion = false;
          }
          if (cell.dataset.bfHidden === 'suggestion') {
            delete cell.dataset.bfHidden;
            delete cell.dataset.bfSugEnd;
          }
        } else if (cell.dataset.bfHidden === 'suggestion') {
          delete cell.dataset.bfHidden;
          delete cell.dataset.bfSugEnd;
        }

        if (!getHasTweet() && classifyNonTweetCell(cell, nonTweetFlags)) continue;

        if (needPromoted) {
          syncPromotedHidden(cell, isPromotedCell(cell, sig));
        } else if (cell.dataset.bfHidden === 'promoted') {
          delete cell.dataset.bfHidden;
        }
      }
    }

    if (needPromoted) {
      if (incremental) {
        for (const cell of changedCells) {
          if (cell.isConnected && cell.closest('[role="dialog"], [aria-modal="true"]')) {
            syncPromotedHidden(cell, isPromotedCell(cell));
          }
        }
      } else {
        for (const modal of document.querySelectorAll('[role="dialog"], [aria-modal="true"]')) {
          for (const cell of modal.querySelectorAll(SELECTORS.cell)) {
            syncPromotedHidden(cell, isPromotedCell(cell));
          }
        }
      }

      if (!incremental || checkDm) {
        const dmDrawer = document.querySelector('[data-testid="DMDrawer"]');
        if (DM_ROUTE_RE.test(location.pathname) || dmDrawer) {
          const dmRoots = [];
          if (DM_ROUTE_RE.test(location.pathname) && primary) dmRoots.push(primary);
          if (dmDrawer && (!primary || !primary.contains(dmDrawer))) dmRoots.push(dmDrawer);
          for (const rootEl of dmRoots) {
            for (const conv of rootEl.querySelectorAll('[data-testid="conversation"]')) {
              syncPromotedHidden(conv.closest(SELECTORS.cell) || conv, isPromotedConversation(conv));
            }
          }
        }
      }
    }
  }

  // === SECTION: DOM Observer & Tick Pipeline ===
  /* --------------------------------------------------------------------------
     Scoped MutationObserver
     -------------------------------------------------------------------------- */

  function extractPresetSlice(src) {
    const out = {};
    if (S.PRESET_BASE && src) {
      for (const k of Object.keys(S.PRESET_BASE)) out[k] = src[k];
    }
    return out;
  }

  function enterPaperMode() {
    if (!S.PRESETS?.paper) return;
    if (settings.activeMode !== 'paper') {
      try {
        window.localStorage.setItem(PRE_PAPER_STORAGE_KEY, JSON.stringify({
          activeMode: settings.activeMode || 'bare',
          slice: extractPresetSlice(settings)
        }));
      } catch {}
    }
    previewSettings = null;
    applySettingsUpdate(S.sanitizeSettings({ ...settings, ...S.PRESETS.paper, activeMode: 'paper' }), { persist: true });
    showToast('Paper Mode: On');
  }

  function exitPaperMode() {
    let prev = null;
    try {
      const raw = window.localStorage.getItem(PRE_PAPER_STORAGE_KEY);
      if (raw) prev = JSON.parse(raw);
      window.localStorage.removeItem(PRE_PAPER_STORAGE_KEY);
    } catch {}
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

  function mountFirstLoadToast() {
    if (!document.body || !settings.enabled || document.getElementById('bf-first-toast-host')) return;

    const host = document.createElement('div');
    host.id = 'bf-first-toast-host';
    host.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:2147483647;pointer-events:none;';

    const shadow = host.attachShadow({ mode: 'open' });
    const root = document.documentElement;
    const isDark = root.getAttribute('data-bf-x-dark') === 'true';
    const isDim = isDark && root.getAttribute('data-bf-dim-theme') === 'true';

    const bg = isDim ? '#15202b' : (isDark ? '#16181c' : '#ffffff');
    const ink = isDark ? '#f5f5f7' : '#1d1d1f';
    const muted = isDark ? 'rgba(245,245,247,0.72)' : 'rgba(29,29,31,0.68)';
    const border = isDim ? 'rgba(255,255,255,0.16)' : (isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)');
    const btnBg = isDark ? '#f5f5f7' : '#1d1d1f';
    const btnInk = isDark ? '#111113' : '#ffffff';
    const hoverBg = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)';

    const style = document.createElement('style');
    style.textContent = `
      :host { all: initial; }
      .toast {
        pointer-events: auto;
        display: flex;
        align-items: center;
        gap: 10px;
        padding-block: 9px;
        padding-inline: 14px 10px;
        border-radius: 14px;
        background: ${bg};
        color: ${ink};
        border: 1px solid ${border};
        box-shadow: 0 10px 30px rgba(0, 0, 0, ${isDark ? '0.48' : '0.14'});
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 13px;
        line-height: 1.3;
        max-width: calc(100vw - 32px);
        opacity: 0;
        transform: translate3d(0, 14px, 0) scale(0.98);
        transition: opacity 240ms cubic-bezier(0.22, 1, 0.36, 1), transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
      }
      .toast[data-visible="true"] {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
      }
      .msg { font-weight: 500; letter-spacing: -0.01em; white-space: normal; min-width: 0; }
      .cta {
        border: 0;
        border-radius: 9999px;
        padding: 5px 11px;
        background: ${btnBg};
        color: ${btnInk};
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: opacity 140ms cubic-bezier(0.22, 1, 0.36, 1), transform 120ms cubic-bezier(0.22, 1, 0.36, 1);
      }
      .cta:hover { opacity: 0.88; }
      .cta:active { transform: scale(0.96); }
      .close {
        border: 0;
        width: 24px;
        height: 24px;
        border-radius: 9999px;
        background: transparent;
        color: ${muted};
        font: inherit;
        font-size: 16px;
        line-height: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: background-color 140ms cubic-bezier(0.22, 1, 0.36, 1), color 140ms cubic-bezier(0.22, 1, 0.36, 1);
      }
      .close:hover { background: ${hoverBg}; color: ${ink}; }
      @media (prefers-reduced-motion: reduce) {
        .toast {
          transform: none;
          transition: opacity 150ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .toast[data-visible="true"] {
          transform: none;
        }
        .cta {
          transition: opacity 150ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .cta:active {
          transform: none;
        }
      }
    `;

    const card = document.createElement('div');
    card.className = 'toast';
    card.setAttribute('role', 'status');
    card.setAttribute('aria-live', 'polite');

    const msgSpan = document.createElement('span');
    msgSpan.className = 'msg';
    msgSpan.textContent = 'Barefeed is active \u2014 ads and sidebar noise are hidden.';

    const ctaBtn = document.createElement('button');
    ctaBtn.className = 'cta';
    ctaBtn.type = 'button';
    ctaBtn.textContent = 'Try Paper';

    const closeBtn = document.createElement('button');
    closeBtn.className = 'close';
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Dismiss');
    closeBtn.textContent = '\u00d7';

    const dismiss = () => {
      S.setFirstToastSeen(true);
      card.removeAttribute('data-visible');
      setTimeout(() => host.remove(), 230);
    };

    ctaBtn.addEventListener('click', () => {
      dismiss();
      enterPaperMode();
    });
    closeBtn.addEventListener('click', dismiss);

    card.append(msgSpan, ctaBtn, closeBtn);
    shadow.append(style, card);
    document.body.appendChild(host);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => card.setAttribute('data-visible', 'true'));
    });
  }

  function maybeScheduleFirstLoadToast() {
    if (firstToastChecked || firstToastScheduled || !settings.enabled) return;
    const feedRendered = Boolean(document.querySelector(
      '[data-testid="primaryColumn"] article[data-testid="tweet"], [data-testid="primaryColumn"] [data-testid="cellInnerDiv"], main section ul > li[data-index] article'
    ));
    if (!feedRendered) return;
    firstToastScheduled = true;
    S.getFirstToastSeen().then((seen) => {
      firstToastChecked = true;
      if (seen || !settings.enabled) return;
      setTimeout(() => {
        if (!settings.enabled) return;
        mountFirstLoadToast();
      }, 1500);
    });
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

  function onDomTick() {
    rafScheduled = false;
    rafId = 0;
    if (!settings.enabled) return;
    attachTitleObserver();

    if (location.pathname !== lastPathname) {
      const wasHome = HOME_ROUTE_RE.test(lastPathname);
      lastPathname = location.pathname;
      lastSkippedProfilePath = '';
      if (!wasHome && HOME_ROUTE_RE.test(lastPathname)) {
        autoSwitchedThisVisit = false;
      }
      updateRouteAttribute();
      cleanupFeatureArtifacts(previewSettings || settings);
      markAllDirty(true);
    }

    const needNav = dirty.nav;
    const needSidebar = dirty.sidebar;
    const needMenu = dirty.menu || (Date.now() - lastMoreClickAt < 1800);
    const needTimeline = dirty.timeline;
    const needDm = dirty.dm;
    const needLinks = dirty.links;
    const needStylesheet = dirty.stylesheet || needTimeline || needNav || needSidebar || needMenu;
    const fullTimeline = dirty.fullTimeline;
    const fullLinks = dirty.fullLinks;
    const changedCells = fullTimeline ? null : Array.from(dirtyCells);
    const linkRoots = fullLinks ? null : Array.from(pendingLinkRoots);

    dirty.nav = dirty.sidebar = dirty.menu = dirty.timeline = dirty.dm = dirty.links = dirty.stylesheet = false;
    dirty.fullTimeline = dirty.fullLinks = false;
    dirtyCells.clear();
    pendingLinkRoots.clear();

    updateUiAttribute();
    syncDynamicRootAttrs();
    if (needStylesheet) runSafe(scanRnwStylesheet);
    runSafe(ensureExitZenButton);
    runSafe(maybeScheduleFirstLoadToast);

    const reactRoot = document.querySelector(SELECTORS.reactRoot);
    if (reactRoot && observedRoot !== reactRoot && domObserver) {
      domObserver.disconnect();
      domObserver.observe(reactRoot, { childList: true, subtree: true });
      observedRoot = reactRoot;
    }

    globalThis.BarefeedZoom?.pruneDisconnected();

    if (needNav || needSidebar) runSafe(tagPrimaryChrome);
    if (needNav) runSafe(scanAndSyncNavItems);
    if (needSidebar) runSafe(classifySidebarModules);
    if (needMenu) runSafe(syncMoreMenu);
    if (needTimeline || needMenu) runSafe(maybeSwitchToFollowing);
    if (needTimeline) runSafe(maybeSkipSensitiveProfileGate);
    if (needTimeline || needDm) runSafe(() => classifyTimelineCells(changedCells, needDm));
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
    observedRoot = null;
    dirtyCells.clear();
    pendingLinkRoots.clear();
    if (rafScheduled && rafId) {
      cancelAnimationFrame(rafId);
    }
    rafScheduled = false;
    rafId = 0;
  }

  function isBarefeedNode(node) {
    if (!(node instanceof Element)) return false;
    if (node.id && node.id.startsWith('bf-')) return true;
    return node.classList.contains('bf-zoom-badge') || node.dataset.bfInjected === 'true';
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
            t.closest('#bf-toast, #bf-first-toast-host, #bf-session-curtain, video, [data-testid="videoPlayer"]')
          ) {
            continue;
          }
        }

        if (m.addedNodes.length === 1 && m.removedNodes.length === 0 && isBarefeedNode(m.addedNodes[0])) {
          continue;
        }

        hasWork = true;

        if (!(t instanceof Element)) {
          markAllDirty(true);
          continue;
        }

        if (t.id === 'react-native-stylesheet' || t.closest('head')) {
          dirty.stylesheet = true;
          continue;
        }

        if (
          t.closest(SELECTORS.nav) ||
          t.closest(SELECTORS.banner) ||
          t.closest('[data-bf-account-menu="true"], [data-testid="SideNav_AccountSwitcher_Button"], [data-testid="SideNav_NewTweet_Button"], button[data-slot="xds-dock-launcher"]')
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

        const inModal = Boolean(t.closest('[role="dialog"], [aria-modal="true"]'));
        if (!inModal && t.closest('#layers, [data-base-ui-portal], [role="menu"], [data-slot="xds-menu-content"]')) {
          dirty.menu = true;
          for (const n of m.addedNodes) {
            if (!(n instanceof Element) || isBarefeedNode(n)) continue;
            if (n.matches('[role="dialog"], [aria-modal="true"]') || n.querySelector('[role="dialog"], [aria-modal="true"]')) {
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

        if (t.closest('[data-testid="DMDrawer"], [data-testid="conversation"]')) {
          dirty.timeline = true;
          dirty.dm = true;
          continue;
        }

        const primaryHost = inModal || t.closest(SELECTORS.primaryCol);
        if (primaryHost) {
          dirty.timeline = true;
          if (trackLinks && !dirty.fullLinks) dirty.links = true;

          const cell = t.closest(SELECTORS.cell);
          if (cell) {
            dirtyCells.add(cell);
            if (trackLinks && !dirty.fullLinks) pendingLinkRoots.add(cell);
          } else {
            for (const n of m.addedNodes) {
              if (!(n instanceof Element) || isBarefeedNode(n)) continue;
              if (n.matches(SELECTORS.cell)) {
                dirtyCells.add(n);
              } else {
                const subCells = n.querySelectorAll(SELECTORS.cell);
                if (subCells.length > 0) {
                  for (const sc of subCells) dirtyCells.add(sc);
                } else if (!n.closest('section')) {
                  dirty.fullTimeline = true;
                }
              }
              if (trackLinks && !dirty.fullLinks) pendingLinkRoots.add(n);
            }
            if (m.addedNodes.length === 0 && !t.closest('section')) {
              dirty.fullTimeline = true;
            }
          }
          continue;
        }

        // Broad container mutation (#react-root / body / shell wrapper): inspect added subtrees
        let matchedShellChild = false;
        for (const n of m.addedNodes) {
          if (!(n instanceof Element) || isBarefeedNode(n)) continue;
          if (n.tagName === 'STYLE' || n.querySelector('style#react-native-stylesheet')) {
            dirty.stylesheet = true;
          }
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
            n.matches(`${SELECTORS.primaryCol}, [role="dialog"], [aria-modal="true"], [data-testid="DMDrawer"]`) ||
            n.querySelector(`${SELECTORS.primaryCol}, [role="dialog"], [aria-modal="true"], [data-testid="DMDrawer"]`)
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
          markAllDirty(true);
        }
      }

      if (hasWork) scheduleDomTick();
    });
    const target = document.querySelector(SELECTORS.reactRoot) || document.body || document.documentElement || document;
    observedRoot = target;
    domObserver.observe(target, { childList: true, subtree: true });
    syncDynamicRootAttrs(true);
    scheduleDomTick();
  }

  // === SECTION: Link Cleaning & Unshortening ===
  /* --------------------------------------------------------------------------
     Clean Copied Links (?s= & ?t= tracking parameter stripper)
     -------------------------------------------------------------------------- */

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

  function getTcoSignature(anchor) {
    const href = anchor.getAttribute('href') || '';
    const title = anchor.getAttribute('title') || '';
    const text = (anchor.textContent || '').trim();
    return `${href}|${title}|${text}`;
  }

  function unshortenAnchor(anchor) {
    const sig = getTcoSignature(anchor);
    if (tcoFailedSignatures.get(anchor) === sig) return;
    const resolved = resolveRealTcoUrl(anchor);
    if (resolved) {
      anchor.dataset.bfOrigHref = anchor.getAttribute('href') || anchor.href;
      anchor.href = resolved;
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
  /* --------------------------------------------------------------------------
     Click Tracking, Custom Shortcut, Press '/' to Expand Search & Diagnostics
     -------------------------------------------------------------------------- */

  document.addEventListener('click', (e) => {
    if (!(e.target instanceof Element)) return;
    if (e.target.closest(SELECTORS.moreBtn)) {
      lastMoreClickAt = Date.now();
      scheduleDomTick();
    }
    const tab = e.target.closest('[role="tab"]');
    if (tab && HOME_ROUTE_RE.test(location.pathname)) {
      const primaryTablist = document.querySelector(`${SELECTORS.primaryCol} [role="tablist"]`);
      if (primaryTablist && primaryTablist.contains(tab)) {
        const tabs = Array.from(primaryTablist.querySelectorAll('[role="tab"]'));
        const idx = tabs.indexOf(tab);
        if (idx === 0) manualForYouSelected = true;
        else if (idx === 1) manualForYouSelected = false;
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
    return event.code === sc.code || event.key.toLowerCase() === (sc.key || '').toLowerCase();
  }

  // === SECTION: Image Zoom Bridge ===
  /* --------------------------------------------------------------------------
     60/120Hz Cross-Platform Image Zoom & Pan Engine (see zoom.js)
     -------------------------------------------------------------------------- */

  if (globalThis.BarefeedZoom) {
    globalThis.BarefeedZoom.init({
      getSettings: () => settings,
      getSelectors: () => SELECTORS
    });
    globalThis.BarefeedZoom.syncListeners(Boolean(settings.enabled && settings.imageZoom));
  }

  // Split-click Account Switcher: avatar/name -> Profile, ··· (or Alt+Click) -> Account Switcher
  const isAccountSwitcherAvatarClick = (event) => {
    if (!settings.enabled || !settings.showAccountSwitcher || !settings.avatarOpensProfile) return null;
    if (event.button !== 0 || event.altKey) return null;
    if (!(event.target instanceof Element)) return null;

    const switcherBtn = event.target.closest(SELECTORS.accountSwitcher) ||
      (() => {
        const trigger = event.target.closest(SELECTORS.xdsMenuTrigger);
        if (!trigger || trigger.closest('main, [data-testid="primaryColumn"], aside, [data-testid="sidebarColumn"]')) return null;
        return trigger.querySelector('img[src*="profile_images"], [data-slot*="avatar" i]') ? trigger : null;
      })();
    if (!switcherBtn) return null;

    const dotsBtn = switcherBtn.querySelector(':scope > div:nth-child(3)') ||
      switcherBtn.querySelector('svg:has(use[href="#icon-more-dots-hor"])')?.parentElement;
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
      (event.code === 'KeyP' || event.key.toLowerCase() === 'p')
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
      (event.code === 'KeyZ' || event.key.toLowerCase() === 'z')
    ) {
      event.preventDefault();
      const next = S.sanitizeSettings({ ...settings, zenThreadMode: !settings.zenThreadMode });
      applySettingsUpdate(next, { persist: true });
      showToast(next.zenThreadMode ? 'Zen Mode: On' : 'Zen Mode: Off');
      return;
    }

    // 3. Custom Pause/Resume Shortcut
    if (event.repeat || !matchesShortcut(event, settings.shortcut)) return;
    if (isEditable && !event.altKey && !event.ctrlKey) return;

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
      if (el.getAttribute('data-testid') === 'primaryColumn' || el.tagName === 'MAIN') return out;
      for (const child of el.children) out += dump(child, depth + 1, maxDepth);
      return out;
    };

    const ver = S.extApi?.runtime?.getManifest?.()?.version || 'unknown';
    const bannerEl = document.querySelector(SELECTORS.banner);
    const primaryEl = document.querySelector(SELECTORS.primaryCol);
    const sidebarEl = document.querySelector(SELECTORS.sidebarCol);
    const rootEl = document.querySelector('div:has(> main + aside)')?.parentElement || bannerEl?.parentElement;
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

    return [
      '=== SUMMARY ===',
      `Version=v${ver} | ${new Date().toISOString()}`,
      `Route=${getRouteName(location.pathname)} | Viewport=${window.innerWidth}x${window.innerHeight}@${window.devicePixelRatio || 1}x | ScrollW=${root.scrollWidth} | OverflowX=${docOverflowX}`,
      `Flags | primaryClip=${primaryClip} | xDark=${root.getAttribute('data-bf-x-dark')} | dimTheme=${settings.restoreDimTheme} | searchFits=${root.getAttribute('data-bf-search-fits')}`,
      `HiddenCounts=${Object.keys(hiddenCounts).length ? JSON.stringify(hiddenCounts) : 'none'}`,
      `DiscoveredNav (${navKeys.length})=${navKeys.join(', ') || 'none'}`,
      `DiscoveredSidebar (${sbKeys.length})=${sbKeys.join(', ') || 'none'}`,
      `CustomizedSettings (${customized.length})=${customized.join(' | ') || 'Default'}`,
      `Geometry | Banner=${bRect ? `${Math.round(bRect.width)}px` : 'none'} | Primary=${pRect ? `${Math.round(pRect.width)}px @${Math.round(pRect.left)}..${Math.round(pRect.right)}` : 'none'} | Sidebar=${sRect ? `${Math.round(sRect.width)}px disp=${getComputedStyle(sidebarEl).display}` : 'none'} | TimelineTarget=${settings.timelineWidth}px`,
      `RootAttrs=[${bfAttrs.join(', ')}]`,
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
        } else if (msg.type === 'BF_CLEAR_PREVIEW') {
          if (previewSettings) {
            previewSettings = null;
            applySettingsToRoot();
          }
        }
      });

      port.onDisconnect.addListener(() => {
        if (previewSettings) {
          previewSettings = null;
          applySettingsToRoot();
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
  window.addEventListener('resize', scheduleDomTick, { passive: true });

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
  applySettingsToRoot();

  S.getSettings().then((loaded) => {
    settings = loaded;
    writeLocalCache(settings);
    markAllDirty(true);
    applySettingsToRoot();
    scheduleDomTick();
  });

  const POPUP_ONLY_KEYS = new Set(['theme', 'shortcut', 'quickToggles', 'sessionMode', 'schemaVersion']);
  const NAV_SYNC_KEYS = new Set(['hiddenNavKeys', 'navOrder', 'collapseHiddenToMore', 'fontFamily']);
  const SIDEBAR_SYNC_KEYS = new Set(['showRightSidebar', 'hiddenSidebarKeys', 'hidePromotedPosts']);
  const TIMELINE_SYNC_KEYS = new Set([
    'hidePromotedPosts', 'hideTopicsToFollow', 'hideDiscoverMore', 'hideHomeReposts',
    'hidePostGrok', 'autoExpandPosts', 'hideUpgradeNags', 'hideVerifiedNags',
    'hideAnalyticsUpsells', 'hideCreatorSubs', 'hideInlineComposer',
    'feedMode', 'autoShowSensitiveMedia'
  ]);

  function sameSettingVal(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
    return JSON.stringify(a) === JSON.stringify(b);
  }

  function applySettingsUpdate(next, { persist = false } = {}) {
    const prev = settings;
    const wasEnabled = prev.enabled;
    if (wasEnabled && !next.enabled) {
      flushDailySeconds();
      dismissSessionCurtain();
    }
    settings = next;
    if (!wasEnabled && next.enabled && document.visibilityState === 'visible') {
      activeTickStartedAt = Date.now();
    }
    if (prev.feedMode !== next.feedMode) {
      autoSwitchedThisVisit = false;
    }
    writeLocalCache(settings);
    if (persist) S.setSettings(settings, true);

    const changedKeys = Object.keys(next).filter((k) => !sameSettingVal(prev[k], next[k]));
    if (!changedKeys.length || changedKeys.every((k) => POPUP_ONLY_KEYS.has(k))) return;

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
      dirty.menu = true;
      needTick = true;
    }
    if (changedKeys.some((k) => SIDEBAR_SYNC_KEYS.has(k))) {
      dirty.sidebar = true;
      needTick = true;
    }
    if (prev.fontFamily !== next.fontFamily || prev.autoShowSensitiveMedia !== next.autoShowSensitiveMedia) {
      dirty.stylesheet = true;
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

  // === SECTION: Session Tracker & Gentle Curtain ===
  /* --------------------------------------------------------------------------
     Foreground Daily Time Tracker + Session End Gentle Curtain
     -------------------------------------------------------------------------- */

  let activeTickStartedAt = (document.visibilityState === 'visible' && settings.enabled) ? Date.now() : 0;
  let sessionStateCache = null;
  let sessionEndTimer = 0;
  let deferredCurtain = false;
  let activeCurtainDuration = 0;
  let flushInFlight = false;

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
      if (document.visibilityState !== 'visible' || !settings.enabled) {
        activeTickStartedAt = 0;
      }
      return sessionStateCache;
    }
    activeTickStartedAt = (document.visibilityState === 'visible' && settings.enabled) ? now : 0;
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
    if (!document.body || !settings.enabled) return;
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
    if (!settings.enabled) return;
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
    if (!settings.enabled || nextState.sessionEndedByUser) {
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

  setInterval(() => {
    if (document.visibilityState === 'visible' && settings.enabled) {
      flushDailySeconds();
    }
  }, 30_000);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      if (settings.enabled && !activeTickStartedAt) {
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
      if (!deferredCurtain || !settings.enabled || isComposerFocused()) return;
      deferredCurtain = false;
      const st = (await flushDailySeconds()) || (await S.getSessionState());
      const today = S.getLocalDateString();
      const todaySecs = st?.todayDate === today ? (st.todaySeconds || 0) : 0;
      showSessionCurtain(activeCurtainDuration, todaySecs);
    }, 120);
  });

  S.getSessionState().then(syncSessionWatcher);
  S.onSessionStateChanged(syncSessionWatcher);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startObserver, { once: true });
  } else {
    startObserver();
  }
})();
