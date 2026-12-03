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

  const SELECTORS = Object.freeze({
    reactRoot: '#react-root',
    layers: '#layers',
    banner: 'header[role="banner"]',
    nav: 'header[role="banner"] nav[role="navigation"]',
    moreBtn: '[data-testid="AppTabBar_More_Menu"]',
    primaryCol: '[data-testid="primaryColumn"]',
    sidebarCol: '[data-testid="sidebarColumn"]',
    searchForm: 'form[role="search"]',
    searchInput: '[data-testid="SearchBox_Search_Input"]',
    cell: '[data-testid="cellInnerDiv"]',
    tweet: 'article[data-testid="tweet"]',
    showMoreBtn: '[data-testid="tweet-text-show-more-link"]',
    socialContext: '[data-testid="socialContext"]',
    userCell: '[data-testid="UserCell"]',
    dropdownMenu: '#layers [data-testid="Dropdown"], #layers [role="menu"]',
    layerMask: '#layers [data-testid="mask"]',
    chatDrawer: '[data-testid="chat-drawer-root"], [data-testid="DMDrawer"], button[aria-label="Chat" i]'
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

  const EXEMPT_ROUTE_RE = /^\/(i\/grok|messages|i\/chat|i\/bookmarks|i\/history|settings|compose)(\/|$)/i;
  const STATUS_ROUTE_RE = /^\/([^/]+\/status\/\d+|i\/articles\/)/i;
  const HOME_ROUTE_RE = /^\/(home)?$/i;
  const SEARCH_ROUTE_RE = /^\/search(\/|$)/i;
  const EXPLORE_ROUTE_RE = /^\/explore(\/|$)/i;
  const UNREAD_TITLE_RE = /^\(\d+\+?\)\s*/;

  const UPGRADE_PROMPT_RE = /you aren['’]t verified yet|get verified with premium|get verified like @|stand out and get boosted reach|unlock more with premium/i;
  const AD_LABEL_RE = /^(ad|promoted|sponsored|ad from\s+\S+|promoted by\s+.+)$/i;
  const PROFILE_LANDMARK_SEL = 'article[data-testid="tweet"], [role="tablist"], [data-testid="UserName"], [data-testid="UserDescription"], [data-testid="UserProfileHeader_Items"], a[href$="/header_photo"], a[href$="/followers"], a[href$="/following"], section[role="region"]';

  const SUGGESTION_HEADINGS = new Set([
    'who to follow', 'topics to follow', 'creators for you',
    'subscribe to', 'relevant people', 'suggested for you'
  ]);
  const DISCOVER_HEADINGS = new Set(['discover more', 'more replies']);

  let settings = S.sanitizeSettings(null);
  let lastPathname = location.pathname;
  let manualForYouSelected = false;
  let autoSwitchedThisVisit = false;
  let lastMoreClickAt = 0;
  let lastSavedNavSignature = '';
  let lastSavedSidebarSignature = '';

  let rawTitle = document.title || '';
  let isUpdatingTitle = false;
  let titleObserver = null;
  let domObserver = null;
  let observedRoot = null;
  let rafScheduled = false;
  let toastTimer = null;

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
    if (settings.exemptWideRoutes && EXEMPT_ROUTE_RE.test(path)) return 'exempt';
    if (HOME_ROUTE_RE.test(path)) return 'home';
    if (SEARCH_ROUTE_RE.test(path)) return 'search';
    if (STATUS_ROUTE_RE.test(path)) return 'status';
    if (EXPLORE_ROUTE_RE.test(path)) return 'explore';
    return 'profile';
  }

  function updateRouteAttribute() {
    const root = document.documentElement;
    const route = getRouteName(location.pathname);
    if (root.getAttribute('data-bf-route') !== route) {
      root.setAttribute('data-bf-route', route);
    }
  }

  function applySettingsToRoot() {
    const root = document.documentElement;
    if (!root) return;

    const attrs = {
      'data-bf-enabled': settings.enabled,
      'data-bf-header-tabs': settings.headerTabs,
      'data-bf-hide-right-sidebar': settings.hideRightSidebar,
      'data-bf-zen-thread': settings.zenThreadMode,
      'data-bf-hide-timeline-borders': settings.hideTimelineBorders,
      'data-bf-hide-tweet-borders': settings.hideTweetBorders,
      'data-bf-font-family': settings.fontFamily,
      'data-bf-custom-font-size': settings.fontSize !== 15,
      'data-bf-hide-engagements': settings.hideEngagements,
      'data-bf-hide-reply-count': settings.hideReplyCount,
      'data-bf-hide-retweet-count': settings.hideRetweetCount,
      'data-bf-hide-like-count': settings.hideLikeCount,
      'data-bf-hide-view-counts': settings.hideViewCounts,
      'data-bf-hide-follower-counts': settings.hideFollowerCounts,
      'data-bf-hide-verified-badges': settings.hideVerifiedBadges,
      'data-bf-hide-promoted': settings.hidePromotedPosts,
      'data-bf-hide-upgrade-nags': settings.hideUpgradeNags,
      'data-bf-hide-creator-subs': settings.hideCreatorSubs,
      'data-bf-hide-suggestions': settings.hideTopicsToFollow,
      'data-bf-hide-discover-more': settings.hideDiscoverMore,
      'data-bf-hide-live-spaces': settings.hideLiveSpaces,
      'data-bf-hide-inline-composer': settings.hideInlineComposer,
      'data-bf-hide-post-grok': settings.hidePostGrok,
      'data-bf-hide-new-posts-pill': settings.hideNewPostsPill,
      'data-bf-hide-home-reposts': settings.hideHomeReposts,
      'data-bf-hover-post-actions': settings.hoverPostActions,
      'data-bf-hide-unread-badges': settings.hideUnreadBadges,
      'data-bf-nav-labels': settings.navLabels,
      'data-bf-nav-spacing': settings.navSpacing,
      'data-bf-center-nav': settings.centerNavVertically,
      'data-bf-show-post-button': settings.showPostButton,
      'data-bf-show-x-logo': settings.showXLogo,
      'data-bf-show-account-switcher': settings.showAccountSwitcher,
      'data-bf-show-search-bar': settings.showSearchBar,
      'data-bf-transparent-search': settings.transparentSearchBar,
      'data-bf-show-grok-drawer': settings.showGrokDrawer,
      'data-bf-show-chat-drawer': settings.showChatDrawer
    };

    for (const [navKey, attrName] of Object.entries(ZERO_FLASH_NAV_ATTRS)) {
      attrs[attrName] = Boolean(settings.hiddenNavKeys[navKey]);
    }

    for (const [k, v] of Object.entries(attrs)) {
      const str = String(v);
      if (root.getAttribute(k) !== str) root.setAttribute(k, str);
    }

    root.style.setProperty('--bf-timeline-width', `${settings.timelineWidth}px`);
    root.style.setProperty('--bf-font-family', FONT_STACKS[settings.fontFamily] || FONT_STACKS.default);
    root.style.setProperty('--bf-font-size', `${settings.fontSize}px`);

    updateRouteAttribute();
    syncDocumentTitle();
  }

  /* --------------------------------------------------------------------------
     Right Sidebar Module Classification & Dynamic Box Discovery
     -------------------------------------------------------------------------- */

  function slugifySidebarKey(label) {
    return 'sb_' + label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 32);
  }

  function identifySidebarCard(el) {
    if (el.querySelector(SELECTORS.searchForm) || el.getAttribute('role') === 'listbox') return null;
    if (el.tagName === 'NAV' && el.getAttribute('aria-label') === 'Footer') {
      return { key: 'sb_footer', label: 'Footer Links' };
    }
    const navFooter = el.querySelector('nav[aria-label="Footer"]');
    if (navFooter && !el.querySelector('h2, aside, section')) {
      return { key: 'sb_footer', label: 'Footer Links' };
    }
    const aside = el.matches('aside') ? el : el.querySelector('aside');
    const aria = aside?.getAttribute('aria-label')?.trim();
    if (aria) {
      if (/subscribe to premium|get grok bot/i.test(aria)) return null;
      return { key: slugifySidebarKey(aria), label: aria };
    }
    const heading = el.querySelector('h2 span, h2');
    const hText = heading?.textContent?.trim();
    if (hText) {
      if (/subscribe to premium|get grok bot/i.test(hText)) return null;
      return { key: slugifySidebarKey(hText), label: hText };
    }
    return null;
  }

  function classifySidebarModules() {
    const sidebar = document.querySelector(SELECTORS.sidebarCol);
    if (!sidebar) return;

    const searchForm = sidebar.querySelector(SELECTORS.searchForm);
    const hasSearch = String(Boolean(searchForm));
    if (sidebar.dataset.bfHasSearch !== hasSearch) sidebar.dataset.bfHasSearch = hasSearch;

    if (settings.enabled && settings.hideRightSidebar && searchForm) {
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
    const candidates = sidebar.querySelectorAll('section, aside, nav[aria-label="Footer"], div > div > div > div');

    for (const el of candidates) {
      if (el.querySelector(SELECTORS.searchForm)) continue;
      if (el.parentElement?.closest('[data-bf-sb-card]')) continue;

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
  }

  /* --------------------------------------------------------------------------
     Left Navigation Auto-Discovery & Live Icon Sync
     -------------------------------------------------------------------------- */

  function cleanNavLabel(el) {
    const labelSpan = el.querySelector('div > div:nth-child(2) span');
    if (labelSpan && labelSpan.textContent.trim()) return labelSpan.textContent.trim();

    const aria = (el.getAttribute('aria-label') || '').trim();
    if (aria) {
      if (aria.toLowerCase() === 'search and explore') return 'Explore';
      if (aria.toLowerCase().startsWith('direct messages')) return 'Chat';
      return aria.replace(/\s*\(\d+\+?\s*unread[^)]*\)\s*/gi, '').trim();
    }

    for (const s of el.querySelectorAll('span')) {
      const txt = s.textContent.trim();
      if (txt && !/^\d+\+?$/.test(txt)) return txt;
    }
    return '';
  }

  function identifyNavKey(el, displayLabel) {
    const testId = el.getAttribute('data-testid') || '';
    if (testId === 'AppTabBar_More_Menu' || testId === 'SideNav_NewTweet_Button') return null;

    const href = (el.getAttribute('href') || '').toLowerCase();
    const aria = (el.getAttribute('aria-label') || '').trim().toLowerCase();
    const label = (displayLabel || '').trim().toLowerCase();

    if (testId === 'AppTabBar_Home_Link' || href === '/home' || label === 'home') return 'home';
    if (testId === 'AppTabBar_Explore_Link' || href === '/explore' || label === 'explore') return 'explore';
    if (testId === 'AppTabBar_Notifications_Link' || href === '/notifications' || label === 'notifications') return 'notifications';
    if (testId === 'AppTabBar_DirectMessage_Link' || href === '/messages' || href === '/i/chat' || label === 'messages' || label === 'chat') return 'messages';
    if (href.includes('/calls') || label === 'calls') return 'calls';
    if (href.includes('connect_people') || href === '/follow' || label === 'follow') return 'follow';
    if (href.startsWith('/i/grok') || label === 'grok') return 'grok';
    if (href.endsWith('/lists') || href.startsWith('/i/lists') || label === 'lists') return 'lists';
    if (label === 'history' || href.includes('/history') || href.includes('bookmarks') || label === 'bookmarks') return 'history';
    if (href.endsWith('/communities') || href.startsWith('/i/communities') || label === 'communities') return 'communities';
    if (testId === 'premium-signup-tab' || href.includes('/i/premium') || label === 'premium') return 'premium';
    if (href.includes('verified-orgs') || aria.includes('verified org') || label === 'business') return 'verifiedOrgs';
    if (href.startsWith('/jobs') || label === 'jobs') return 'jobs';
    if (href.includes('creator') || label === 'creator studio') return 'creatorStudio';
    if (testId === 'AppTabBar_Profile_Link' || label === 'profile') return 'profile';
    if (label && label !== 'more' && label !== 'post') {
      return 'custom_' + label.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 32);
    }
    return null;
  }

  function extractSafeSvg(el) {
    const svg = el.querySelector('svg');
    if (!svg) return null;
    const viewBox = svg.getAttribute('viewBox') || '0 0 24 24';
    const shapes = [];
    for (const node of svg.querySelectorAll('path, circle, rect, polygon, polyline, line, ellipse')) {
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
    return shapes.length ? { viewBox, shapes } : null;
  }

  function scanAndSyncNavItems() {
    const nav = document.querySelector(SELECTORS.nav);
    if (!nav) return;

    const discovered = [];
    const seen = new Set();

    for (const el of nav.querySelectorAll('a, button, [role="link"], [role="button"]')) {
      if (el.parentElement?.closest('nav[role="navigation"] :is(a, button, [role="link"], [role="button"])')) continue;
      const tid = el.getAttribute('data-testid') || '';
      if (tid === 'AppTabBar_More_Menu' || tid === 'SideNav_NewTweet_Button') continue;

      const rawLabel = cleanNavLabel(el);
      const key = identifyNavKey(el, rawLabel);
      if (!key) continue;

      const finalLabel = key === 'history' ? 'History' : (rawLabel || key.charAt(0).toUpperCase() + key.slice(1));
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
      }
    }
  }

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
    const nav = document.querySelector(SELECTORS.nav);
    const firstNative = menu.querySelector('[role="menuitem"]:not([data-bf-injected="true"])');
    const nativeFont = extractNativeMenuFont(menu);
    menu.style.setProperty('--bf-native-menu-font', nativeFont);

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

  function attachTitleObserver() {
    if (titleObserver) return;
    const titleEl = document.querySelector('title');
    if (!titleEl) return;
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

  /* --------------------------------------------------------------------------
     Auto-Switch to Following, Profile Upgrade Banners & Timeline Classification
     -------------------------------------------------------------------------- */

  function maybeSwitchToFollowing() {
    if (!settings.enabled || !settings.autoFollowing || !HOME_ROUTE_RE.test(location.pathname)) return;
    if (manualForYouSelected || autoSwitchedThisVisit) return;

    const primary = document.querySelector(SELECTORS.primaryCol);
    if (!primary) return;

    const tabs = primary.querySelectorAll('[role="tablist"] [role="tab"]');
    const followingTab = Array.from(tabs).find((t) => (t.textContent || '').trim().toLowerCase() === 'following');
    if (!followingTab) return;

    autoSwitchedThisVisit = true;
    if (followingTab.getAttribute('aria-selected') !== 'true') followingTab.click();
  }

  function hideProfileUpgradeBanners(primary) {
    const route = getRouteName(location.pathname);
    if (route !== 'profile' && !location.pathname.startsWith('/notifications')) return;

    for (const el of primary.querySelectorAll('div[dir="ltr"], span')) {
      if (el.closest('[data-bf-hidden="upgrade"], article[data-testid="tweet"], [role="tablist"]')) continue;
      if (el.querySelector(PROFILE_LANDMARK_SEL)) continue;
      const txt = (el.textContent || '').trim();
      if (!txt || txt.length > 260 || !UPGRADE_PROMPT_RE.test(txt)) continue;

      let card = el;
      while (
        card.parentElement &&
        card.parentElement !== primary &&
        !card.parentElement.querySelector(PROFILE_LANDMARK_SEL)
      ) {
        card = card.parentElement;
      }
      if (card !== primary && !card.querySelector(PROFILE_LANDMARK_SEL)) {
        if (card.dataset.bfHidden !== 'upgrade') card.dataset.bfHidden = 'upgrade';
      }
    }
  }

  function classifyTimelineCells() {
    if (!settings.enabled) return;

    const needPromoted = settings.hidePromotedPosts;
    const needSuggestions = settings.hideTopicsToFollow;
    const needDiscover = settings.hideDiscoverMore && STATUS_ROUTE_RE.test(location.pathname);
    const needPostGrok = settings.hidePostGrok;
    const needReposts = settings.hideHomeReposts && HOME_ROUTE_RE.test(location.pathname);
    const needUpgradeNags = settings.hideUpgradeNags;
    const needCreatorSubs = settings.hideCreatorSubs;
    const needAutoExpand = settings.autoExpandPosts;

    if (
      !needPromoted && !needSuggestions && !needDiscover && !needPostGrok &&
      !needReposts && !needUpgradeNags && !needCreatorSubs && !needAutoExpand
    ) return;

    const primary = document.querySelector(SELECTORS.primaryCol);
    if (!primary) return;

    if (needUpgradeNags) {
      hideProfileUpgradeBanners(primary);
    }

    let inSuggestion = false;
    let inDiscover = false;

    for (const cell of primary.querySelectorAll(SELECTORS.cell)) {
      if (needPostGrok) {
        for (const el of cell.querySelectorAll('button[aria-label*="Grok" i], [data-testid*="grok" i]')) {
          if (el.dataset.bfPostGrok !== 'true') el.dataset.bfPostGrok = 'true';
        }
      }

      if (needAutoExpand) {
        const showMore = cell.querySelector(SELECTORS.showMoreBtn);
        if (showMore && !showMore.dataset.bfAutoExpanded) {
          showMore.dataset.bfAutoExpanded = '1';
          showMore.click();
        }
      }

      if (needReposts && !cell.dataset.bfCheckedRepost) {
        const sc = cell.querySelector(SELECTORS.socialContext);
        if (sc) {
          cell.dataset.bfCheckedRepost = '1';
          if (/\breposted\b/i.test(sc.textContent || '')) {
            cell.dataset.bfHidden = 'repost';
            continue;
          }
        }
      }

      if (needUpgradeNags && !cell.querySelector(SELECTORS.tweet) && !cell.dataset.bfHidden) {
        const txt = (cell.textContent || '').trim();
        if (
          UPGRADE_PROMPT_RE.test(txt) &&
          (cell.querySelector('a[href*="/i/premium"], a[href*="/i/verified"]') || /\bget verified\b/i.test(txt))
        ) {
          cell.dataset.bfHidden = 'upgrade';
          continue;
        }
      }

      if (needCreatorSubs && !cell.querySelector(SELECTORS.tweet) && !cell.dataset.bfHidden) {
        const txt = (cell.textContent || '').trim();
        if (/subscribe to @|subscriber-only posts/i.test(txt)) {
          cell.dataset.bfHidden = 'creator-sub';
          continue;
        }
      }

      if (needDiscover) {
        if (inDiscover) {
          if (cell.dataset.bfHidden !== 'discover') cell.dataset.bfHidden = 'discover';
          continue;
        }
        const h = cell.querySelector('h2, [dir="ltr"] > span');
        if (h && DISCOVER_HEADINGS.has(h.textContent.trim().toLowerCase()) && !cell.querySelector(SELECTORS.tweet)) {
          inDiscover = true;
          cell.dataset.bfHidden = 'discover';
          continue;
        }
      }

      if (needSuggestions) {
        const h = cell.querySelector('h2');
        if (h && SUGGESTION_HEADINGS.has(h.textContent.trim().toLowerCase())) {
          inSuggestion = true;
          cell.dataset.bfHidden = 'suggestion';
          continue;
        }
        if (inSuggestion) {
          const isUser = Boolean(cell.querySelector(SELECTORS.userCell));
          const isMore = !cell.querySelector(SELECTORS.tweet) && /show more|see more/i.test((cell.textContent || '').trim());
          if (isUser || isMore) {
            cell.dataset.bfHidden = 'suggestion';
            if (isMore) inSuggestion = false;
            continue;
          }
          inSuggestion = false;
        }
      }

      // Explicit Ad / Promoted / "Ad from <domain>" check (never touches clicked video players)
      if (needPromoted && cell.dataset.bfHidden !== 'promoted') {
        const article = cell.querySelector(SELECTORS.tweet);
        if (article) {
          for (const el of article.querySelectorAll('span, a')) {
            if (el.children.length > 0 && el.tagName !== 'A') continue;
            if (el.closest('[data-testid="tweetText"], [data-testid="User-Name"], [role="group"]')) continue;
            const txt = (el.textContent || '').trim();
            if (txt.length > 0 && txt.length <= 48 && AD_LABEL_RE.test(txt)) {
              cell.dataset.bfHidden = 'promoted';
              break;
            }
          }
        }
      }
    }
  }

  /* --------------------------------------------------------------------------
     Scoped MutationObserver
     -------------------------------------------------------------------------- */

  function onDomTick() {
    rafScheduled = false;
    if (!titleObserver) attachTitleObserver();

    if (location.pathname !== lastPathname) {
      const wasHome = HOME_ROUTE_RE.test(lastPathname);
      lastPathname = location.pathname;
      if (!wasHome && HOME_ROUTE_RE.test(lastPathname)) autoSwitchedThisVisit = false;
      updateRouteAttribute();
    }

    const reactRoot = document.querySelector(SELECTORS.reactRoot);
    if (reactRoot && observedRoot !== reactRoot && domObserver) {
      domObserver.disconnect();
      domObserver.observe(reactRoot, { childList: true, subtree: true });
      observedRoot = reactRoot;
    }

    scanAndSyncNavItems();
    classifySidebarModules();
    syncMoreMenu();
    maybeSwitchToFollowing();
    classifyTimelineCells();
  }

  function scheduleDomTick() {
    if (rafScheduled) return;
    rafScheduled = true;
    requestAnimationFrame(onDomTick);
  }

  function startObserver() {
    if (domObserver) return;
    domObserver = new MutationObserver((mutations) => {
      for (const m of mutations) {
        const t = m.target;
        if (t instanceof Element && (t.id === 'bf-toast' || t.closest('video, [data-testid="videoPlayer"]'))) {
          continue;
        }
        scheduleDomTick();
        return;
      }
    });
    const target = document.querySelector(SELECTORS.reactRoot) || document.documentElement || document;
    observedRoot = target;
    domObserver.observe(target, { childList: true, subtree: true });
    scheduleDomTick();
  }

  /* --------------------------------------------------------------------------
     Clean Copied Links (?s= & ?t= tracking parameter stripper)
     -------------------------------------------------------------------------- */

  function cleanXUrl(text) {
    if (!text || !/^https?:\/\/(x|twitter)\.com\//i.test(text.trim())) return text;
    try {
      const u = new URL(text.trim());
      u.searchParams.delete('s');
      u.searchParams.delete('t');
      return u.toString();
    } catch {
      return text;
    }
  }

  document.addEventListener('copy', (e) => {
    if (!settings.enabled || !settings.stripTrackingParams) return;
    const sel = window.getSelection()?.toString() || '';
    if (/^https?:\/\/(x|twitter)\.com\//i.test(sel.trim())) {
      const cleaned = cleanXUrl(sel);
      if (cleaned !== sel && e.clipboardData) {
        e.clipboardData.setData('text/plain', cleaned);
        e.preventDefault();
      }
    }
  }, true);

  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    const origWriteText = navigator.clipboard.writeText.bind(navigator.clipboard);
    navigator.clipboard.writeText = (text) => {
      const finalText = (settings.enabled && settings.stripTrackingParams && typeof text === 'string')
        ? cleanXUrl(text)
        : text;
      return origWriteText(finalText);
    };
  }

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
    if (tab) {
      const label = (tab.textContent || '').trim().toLowerCase();
      if (label === 'for you') manualForYouSelected = true;
      else if (label === 'following') manualForYouSelected = false;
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

  document.addEventListener('keydown', (event) => {
    const active = document.activeElement;
    const isEditable = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable);

    // 1. Press '/' to expand & focus top-right Search when Search Bar is enabled
    if (
      settings.enabled &&
      settings.showSearchBar &&
      !isEditable &&
      !event.metaKey && !event.ctrlKey && !event.altKey &&
      event.key === '/'
    ) {
      const searchInput = document.querySelector(`${SELECTORS.sidebarCol} ${SELECTORS.searchInput}`) ||
                          document.querySelector(SELECTORS.searchInput);
      if (searchInput instanceof HTMLElement) {
        event.preventDefault();
        searchInput.focus();
        return;
      }
    }

    // 2. Custom Pause/Resume Shortcut
    if (event.repeat || !matchesShortcut(event, settings.shortcut)) return;
    if (isEditable && !event.altKey && !event.ctrlKey) return;

    event.preventDefault();
    settings = { ...settings, enabled: !settings.enabled };
    writeLocalCache(settings);
    applySettingsToRoot();
    S.setSettings(settings);
    showToast(settings.enabled ? 'Barefeed: Active' : 'Barefeed: Paused');
  }, false);

  function buildDiagnostics() {
    const dump = (el, depth = 0, maxDepth = 4) => {
      if (!el || depth > maxDepth) return '';
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const attrs = ['role', 'data-testid', 'aria-label']
        .map((a) => (el.getAttribute(a) ? `${a}="${el.getAttribute(a)}"` : ''))
        .filter(Boolean).join(' ');
      const info = `w:${Math.round(r.width)} maxW:${cs.maxWidth} disp:${cs.display} flex:${cs.flex} pos:${cs.position} tf:${cs.transform}`;
      let out = `${'  '.repeat(depth)}<${el.tagName.toLowerCase()}${attrs ? ' ' + attrs : ''} [${info}]>\n`;
      if (el.getAttribute('data-testid') === 'primaryColumn') return out;
      for (const child of el.children) out += dump(child, depth + 1, maxDepth);
      return out;
    };
    const rootEl = document.querySelector(SELECTORS.banner)?.parentElement;
    const searchEl = document.querySelector(`${SELECTORS.sidebarCol} ${SELECTORS.searchForm}`)?.parentElement?.parentElement;
    const drawerEl = document.querySelector(SELECTORS.chatDrawer)?.parentElement?.parentElement?.parentElement;
    return [
      `Barefeed Diagnostics | route=${getRouteName(location.pathname)} | vw=${window.innerWidth} | width=${settings.timelineWidth} | hideSidebar=${settings.hideRightSidebar}`,
      '=== LAYOUT SHELL ===\n' + dump(rootEl, 0, 4),
      '=== SEARCH BAR ===\n' + dump(searchEl, 0, 5),
      '=== FLOATING DRAWERS ===\n' + dump(drawerEl, 0, 4)
    ].join('\n');
  }

  if (S.extApi?.runtime?.onMessage) {
    S.extApi.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg?.type === 'BF_GET_DIAGNOSTICS') {
        sendResponse({ ok: true, diagnostics: buildDiagnostics() });
        return true;
      }
      if (msg?.type === 'BF_TOGGLE_TOAST') {
        showToast(msg.enabled ? 'Barefeed: Active' : 'Barefeed: Paused');
      }
      return false;
    });
  }

  window.addEventListener('popstate', scheduleDomTick, { passive: true });
  window.addEventListener('hashchange', scheduleDomTick, { passive: true });
  window.addEventListener('resize', scheduleDomTick, { passive: true });

  const cached = readLocalCache();
  if (cached) settings = S.sanitizeSettings(cached);
  applySettingsToRoot();

  S.getSettings().then((loaded) => {
    settings = loaded;
    writeLocalCache(settings);
    applySettingsToRoot();
    scheduleDomTick();
  });

  S.onSettingsChanged((next) => {
    settings = next;
    writeLocalCache(settings);
    applySettingsToRoot();
    scheduleDomTick();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startObserver, { once: true });
  } else {
    startObserver();
  }
})();
