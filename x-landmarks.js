/* ============================================================================
   Barefeed — x-landmarks.js
   Single source of truth for X.com's modern `xweb` UI: semantic selectors,
   route names, nav/sidebar identification, dark-mode detection, and the
   `data-bf-shell` layout landmarks stamped onto structural wrappers so
   styles.css never needs deep `:has(> div > div > ...)` layout chains.
   Loaded before content.js (see manifest.json).
   ============================================================================ */
(() => {
  'use strict';

  // === SECTION: Selectors (xweb only) ===

  const SELECTORS = Object.freeze({
    banner: '[data-bf-shell="nav-rail"], nav[data-bf-primary-nav="true"]',
    nav: 'nav[data-bf-primary-nav="true"], [data-bf-shell="nav-wrap"]',
    moreBtn: 'button[aria-haspopup="menu"][aria-controls], [data-bf-primary-nav="true"] button[aria-haspopup="menu"]',
    primaryCol: 'main',
    sidebarCol: 'main + aside, [data-bf-shell="sidebar"]',
    searchForm: 'form[role="search"]',
    searchInput: 'form[role="search"] input[type="search"], form[role="search"] input[role="combobox"], form[role="search"] input',
    cell: 'main ul > li[data-index], main [data-navigation-stop][data-href]',
    modalSurface: '[role="dialog"], [aria-modal="true"], [data-slot="xds-modal-surface"]',
    modalCell: 'ul > li[data-index], [data-navigation-stop][data-href]',
    tweet: 'article',
    engagementGroup: 'article [role="group"]',
    showMoreBtn: '[data-testid="tweet-text-show-more-link"]',
    socialContext: '[data-testid="socialContext"]',
    userCell: '[data-testid="UserCell"]',
    dropdownMenu: '#layers [role="menu"], [data-base-ui-portal] [role="menu"], [data-slot="xds-menu-content"], [role="menu"]',
    modal: '[aria-modal="true"], [role="dialog"][data-slot="xds-modal-surface"]',
    chatDrawer: '[data-bf-dock="chat"], button[data-slot="xds-dock-launcher"]:has([data-icon*="chat" i], [data-icon*="message" i], [data-icon*="dm" i], [data-icon*="mail" i], [data-icon*="envelope" i], use[href*="chat" i], use[href*="message" i], use[href*="dm" i], use[href*="mail" i])',
    // xweb post text body (Show More fallback & excluding real tweets)
    tweetText: 'div.letterforms-chirp, [data-testid="tweetText"]',
    // Left-rail account switcher & Post button (xweb dock triggers)
    accountSwitcher: '[data-bf-account-menu="true"]',
    xdsMenuTrigger: 'button[data-slot="xds-menu-trigger"]',
    accountMenuContent: 'img[src*="profile_images"], [data-slot*="avatar" i], [data-icon="icon-more-dots-hor"], use[href="#icon-more-dots-hor"]',
    dockLauncher: 'button[data-slot="xds-dock-launcher"]',
    postBtn: 'a[href="/compose/post"], a[href^="/compose/post?"]',
    profileLink: '[data-bf-nav-item="profile"]',
    // Timeline & explore ad/noise containers
    placementTracking: '[data-testid="placementTracking"]',
    trend: '[data-testid="trend"]',
    notification: '[data-testid="notification"]',
    inlineComposer: 'div[data-media-upload-dropzone], [data-testid="tweetTextarea_0"]',
    // External t.co redirect links
    tcoLink: 'a[href^="https://t.co/"], a[href^="http://t.co/"]'
  });

  // === SECTION: Routes ===

  const DESKTOP_SIDEBAR_MIN_WIDTH = 1024;
  const STATUS_ROUTE_RE = /^\/([^/]+\/status\/\d+|i\/articles\/)/i;
  const HOME_ROUTE_RE = /^\/(home)?$/i;
  const SEARCH_ROUTE_RE = /^\/search(\/|$)/i;
  const EXPLORE_ROUTE_RE = /^\/explore(\/|$)/i;

  // First path segments that belong to the app shell, never to a profile.
  const RESERVED_ROOTS = new Set([
    'home', 'explore', 'notifications', 'messages', 'search', 'compose',
    'settings', 'account', 'login', 'logout', 'signup', 'tos', 'privacy',
    'rules', 'about', 'help', 'follow', 'lists', 'communities', 'jobs',
    'articles', 'i', 'download_data', 'download_your_data', 'business',
    'ads', 'premium', 'bookmarks', 'history', 'calls', 'events', 'spaces',
    'topics', 'analytics', 'creator', 'monetization', 'verified-orgs',
    'inbox', 'grok'
  ]);

  function isProfilePath(path) {
    const m = /^\/([A-Za-z0-9_]{1,20})(?:\/|$)/.exec(path);
    if (!m) return false;
    if (RESERVED_ROOTS.has(m[1].toLowerCase())) return false;
    return true;
  }

  function getRouteName(path) {
    if (HOME_ROUTE_RE.test(path)) return 'home';
    if (SEARCH_ROUTE_RE.test(path)) return 'search';
    if (STATUS_ROUTE_RE.test(path)) return 'status';
    if (EXPLORE_ROUTE_RE.test(path)) return 'explore';
    if (isProfilePath(path)) return 'profile';
    return 'other';
  }

  // On desktop (>=1024px), regular Xweb pages mount <main> + <aside>; wide full
  // pages (Grok, Chat, Calls, Articles, etc.) mount <main> without <aside>.
  // Popovers/modals leave the underlying <main> + <aside> in the DOM, so they
  // never trigger this exemption.
  function isWideFullPage() {
    if (window.innerWidth < DESKTOP_SIDEBAR_MIN_WIDTH) return false;
    const main = document.querySelector('main');
    if (!main) return false;
    const aside = main.nextElementSibling?.tagName === 'ASIDE'
      ? main.nextElementSibling
      : document.querySelector('main + aside');
    return !aside;
  }

  // === SECTION: Dark-mode detection ===

  function parseColorLightness(bg) {
    if (!bg) return null;
    const s = String(bg).trim();
    const rgb = /^rgba?\(([^)]+)\)$/i.exec(s);
    if (rgb) {
      const parts = rgb[1].split(/[\s,/]+/).filter(Boolean);
      if (parts.length < 3) return null;
      if (parts[3] !== undefined && Number(parts[3]) === 0) return null;
      const nums = parts.slice(0, 3).map((p) => (p.endsWith('%') ? Number(p.slice(0, -1)) * 2.55 : Number(p)));
      if (nums.some((n) => Number.isNaN(n))) return null;
      return (0.2126 * nums[0] + 0.7152 * nums[1] + 0.0722 * nums[2]) / 255;
    }
    const oklch = /^oklch\(\s*([\d.]+)(%?)/i.exec(s);
    if (oklch) {
      const lightness = oklch[2] === '%' ? Number(oklch[1]) / 100 : Number(oklch[1]);
      return Number.isNaN(lightness) ? null : lightness;
    }
    return null;
  }

  function isDarkBackgroundColor(bg) {
    const lightness = parseColorLightness(bg);
    if (lightness === null) return null;
    return lightness < 0.5;
  }

  // True/false when X's theme signal is known, null when it cannot be told yet.
  function resolveXDark() {
    const root = document.documentElement;
    if (!root) return null;
    const theme = root.getAttribute('data-theme') || '';
    if (theme === 'dark') return true;
    if (theme === 'light') return false;
    const scheme = root.style.colorScheme || '';
    if (scheme === 'light') return false;
    if (/(^|\s)dark(\s|$)/.test(scheme) && !/(^|\s)light(\s|$)/.test(scheme)) return true;
    try {
      if (document.body) {
        const fromBody = isDarkBackgroundColor(getComputedStyle(document.body).backgroundColor);
        if (fromBody !== null) return fromBody;
      }
      return isDarkBackgroundColor(getComputedStyle(root).backgroundColor);
    } catch {
      return null;
    }
  }

  // === SECTION: Shared discovery helpers ===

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

  function getSvgIconName(el) {
    const svgIcon = el.querySelector('svg[data-icon]')?.getAttribute('data-icon') || '';
    if (svgIcon) return svgIcon.toLowerCase();
    const useHref = el.querySelector('svg use')?.getAttribute('href') || el.querySelector('svg use')?.getAttribute('xlink:href') || '';
    return useHref.toLowerCase();
  }

  function isPrimaryAppNav(nav) {
    if (!nav || isFooterNav(nav)) return false;
    return Boolean(
      nav.querySelector(
        'a[href="/home"], a[href="/explore"], a[href="/notifications"], a[href="/messages"], a[href="/i/chat"]'
      )
    );
  }

  function getPrimaryNav() {
    const stamped = document.querySelector('nav[data-bf-primary-nav="true"]');
    if (stamped) {
      if (isPrimaryAppNav(stamped)) return stamped;
      stamped.removeAttribute('data-bf-primary-nav');
    }
    const primary = document.querySelector('nav[aria-label="Primary"]');
    if (primary && isPrimaryAppNav(primary)) return primary;
    return Array.from(document.querySelectorAll('nav')).find(isPrimaryAppNav) || null;
  }

  // === SECTION: Left nav identification ===

  const NON_SIDEBAR_HREF_RE = /^\/(settings|download_data|download_your_data|about|tos|privacy|rules|help|logout|login|account|i\/flow)(\/|$)/i;
  const RESERVED_SINGLE_SEGMENT_RE = /^\/(home|explore|notifications|messages|follow|jobs|settings|search|compose|tos|privacy|rules|about|help|login|logout|account|articles|lists|communities|i)$/i;

  function identifyNavKey(el, displayLabel) {
    if (el.tagName === 'BUTTON' && (el.getAttribute('aria-haspopup') === 'menu' || el.dataset.slot === 'xds-menu-trigger')) return null;

    const href = (el.getAttribute('href') || '').toLowerCase();
    if (href) {
      if (href === '/compose/post' || href.startsWith('/compose/post?')) return null;
      if (/^https?:\/\//i.test(href) && !/^https?:\/\/((www|mobile)\.)?(x|twitter)\.com\//i.test(href)) return null;
      if (NON_SIDEBAR_HREF_RE.test(href)) return null;
    }

    const icon = getSvgIconName(el);
    if (icon.includes('more-circle') || icon.includes('more-dots')) return null;

    if (href === '/home' || icon.includes('home')) return 'home';
    if (href === '/explore' || icon.includes('search') || icon.includes('explore') || icon.includes('magnifying')) return 'explore';
    if (href === '/notifications' || icon.includes('bell') || icon.includes('notif')) return 'notifications';
    if (href === '/messages' || href.startsWith('/i/chat') || href.startsWith('/messages') || icon.includes('message') || icon.includes('chat') || icon.includes('mail') || icon.includes('dm')) return 'messages';
    if (href === '/articles' || href.startsWith('/i/articles') || icon.includes('article') || icon.includes('newspaper')) return 'articles';
    if (href.includes('/calls') || icon.includes('call') || icon.includes('phone')) return 'calls';
    if (href.includes('connect_people') || href.includes('follow_people') || href === '/follow' || icon.includes('follow')) return 'follow';
    if (href.startsWith('/i/grok') || icon.includes('grok')) return 'grok';
    if (href.endsWith('/lists') || href.startsWith('/i/lists') || icon.includes('list')) return 'lists';
    if (href.includes('/history') || href.includes('bookmarks') || icon.includes('bookmark') || icon.includes('history')) return 'history';
    if (href.endsWith('/communities') || href.startsWith('/i/communities') || icon.includes('communit')) return 'communities';
    if (href.includes('verified-orgs') || href.startsWith('/i/premium-business') || icon.includes('verified-org') || icon.includes('briefcase') || icon.includes('building')) return 'verifiedOrgs';
    if (href.includes('/i/premium') || icon.includes('premium')) return 'premium';
    if (href.startsWith('/jobs') || icon.includes('job')) return 'jobs';
    if (href.includes('creator') || href.includes('/i/jf/') || icon.includes('creator') || icon.includes('studio')) return 'creatorStudio';
    if (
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

  // === SECTION: Right sidebar identification ===
  // Structural destination links are checked first (language-proof), and only
  // then do we fall back to a heading label slug.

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
    if (el.querySelector('a[href^="/i/news"], a[href*="/i/news/"]')) {
      return { key: 'sb_news', label: displayLabel || 'News' };
    }
    if (el.querySelector('[data-testid="UserCell"], [data-who-to-follow]')) {
      return { key: 'sb_who_to_follow', label: displayLabel || 'Who to Follow' };
    }
    if (el.querySelector('[data-testid="trend"]')) {
      return { key: 'sb_whats_happening', label: displayLabel || "What's Happening" };
    }
    if (displayLabel) {
      return { key: slugifyKey('sb_', displayLabel), label: displayLabel };
    }
    return null;
  }

  // === SECTION: More menu ===

  function findMoreMenu() {
    const menus = Array.from(document.querySelectorAll(SELECTORS.dropdownMenu));
    if (!menus.length) return null;

    const moreBtn = document.querySelector(SELECTORS.moreBtn);
    const controlsId = (moreBtn?.getAttribute('aria-controls') || '').trim();
    const labelledBy = (moreBtn?.getAttribute('aria-labelledby') || '').trim();

    if (controlsId || labelledBy) {
      const labelledIds = new Set(labelledBy.split(/\s+/).filter(Boolean));
      for (const menu of menus) {
        if ((controlsId && menu.id === controlsId) || (menu.id && labelledIds.has(menu.id))) {
          menu.dataset.bfIsMoreMenu = '1';
          return menu;
        }
      }
    }

    for (const menu of menus) {
      if (menu.querySelector('a[href="/settings"], a[href^="/settings/"], a[href="/i/monetization"]')) {
        menu.dataset.bfIsMoreMenu = '1';
        return menu;
      }
    }
    return null;
  }

  // === SECTION: Layout landmarks (data-bf-shell) ===
  // Stamp structural wrappers once from semantic anchors. Roles are resolved
  // to elements first, then de-duplicated by priority (one shell value per
  // element), then applied; stale stamps from a previous render are removed.

  let stampedEls = new Set();

  function findAccountMenu(nav, rail = nav?.closest('header[role="banner"]') || nav?.parentElement?.parentElement) {
    if (!nav || !rail) return null;
    return Array.from(rail.querySelectorAll(SELECTORS.xdsMenuTrigger)).find((button) =>
      !nav.contains(button) && !button.closest('main, aside, [role="dialog"]') &&
      Boolean(button.querySelector(SELECTORS.accountMenuContent))
    ) || null;
  }

  function clearLayoutLandmarks() {
    stampedEls.clear();
    for (const el of document.querySelectorAll('[data-bf-shell]')) {
      el.removeAttribute('data-bf-shell');
    }
  }

  function tagLayoutLandmarks() {
    const main = document.querySelector('main');
    if (!main) return;

    const aside = main.nextElementSibling?.tagName === 'ASIDE'
      ? main.nextElementSibling
      : document.querySelector('main + aside');
    const mainGrid = main.parentElement || null;
    const nav = getPrimaryNav();

    let columns = mainGrid?.parentElement || null;
    if (nav) {
      let ancestor = columns;
      while (ancestor && ancestor !== document.body && ancestor !== document.documentElement && !ancestor.contains(nav)) {
        ancestor = ancestor.parentElement;
      }
      if (ancestor && ancestor.contains(nav)) columns = ancestor;
    }
    const root = columns && columns !== document.body ? columns.parentElement : null;

    let navWrap = null;
    let accountWrap = null;
    let logoWrap = null;
    let rail = null;
    let navCol = null;

    if (nav) {
      navWrap = nav.parentElement;

      const searchRoot = (columns && columns.contains(nav)) ? columns : document;
      const accountBtn = searchRoot.querySelector('[data-bf-account-menu="true"]')
        || Array.from(searchRoot.querySelectorAll(SELECTORS.xdsMenuTrigger)).find((btn) =>
          !main.contains(btn) &&
          !(aside && aside.contains(btn)) &&
          Boolean(btn.querySelector('img[src*="profile_images"], [data-slot*="avatar" i]'))
        )
        || null;
      const postLink = Array.from(searchRoot.querySelectorAll(SELECTORS.postBtn)).find((a) =>
        !main.contains(a) && !(aside && aside.contains(a))
      ) || null;
      const logoLink = Array.from(searchRoot.querySelectorAll('a[href="/home"]')).find((a) =>
        !nav.contains(a) && !main.contains(a) && !(aside && aside.contains(a))
      ) || null;

      if (accountBtn) accountWrap = accountBtn.parentElement;
      if (logoLink) logoWrap = logoLink.parentElement;

      const holdsAll = (el) =>
        (!postLink || el.contains(postLink)) &&
        (!accountBtn || el.contains(accountBtn)) &&
        (!logoLink || el.contains(logoLink));

      const banner = nav.closest('header[role="banner"]');
      if (banner && !banner.contains(main) && holdsAll(banner)) {
        rail = banner;
      } else {
        rail = navWrap;
        while (
          rail &&
          rail.parentElement &&
          rail.parentElement !== columns &&
          rail.parentElement !== document.body &&
          !rail.parentElement.contains(main) &&
          !holdsAll(rail)
        ) {
          rail = rail.parentElement;
        }
      }

      if (columns && columns.contains(nav)) {
        let col = rail || navWrap;
        while (col && col.parentElement && col.parentElement !== columns) {
          col = col.parentElement;
        }
        if (col && col !== rail && !col.contains(main)) navCol = col;
      }
    }

    const roles = [
      ['sidebar', aside],
      ['main-grid', mainGrid],
      ['columns', columns],
      ['root', root],
      ['nav-col', navCol],
      ['nav-rail', rail],
      ['nav-wrap', navWrap],
      ['account-wrap', accountWrap],
      ['logo-wrap', logoWrap]
    ];

    const claimed = new Set();
    const nextStamped = new Set();
    const assignments = [];
    for (const [name, el] of roles) {
      if (!el || claimed.has(el)) continue;
      claimed.add(el);
      nextStamped.add(el);
      assignments.push([name, el]);
    }

    for (const el of stampedEls) {
      if (!nextStamped.has(el) && el.getAttribute('data-bf-shell')) {
        el.removeAttribute('data-bf-shell');
      }
    }
    stampedEls = nextStamped;

    for (const [name, el] of assignments) {
      if (el.getAttribute('data-bf-shell') !== name) {
        el.setAttribute('data-bf-shell', name);
      }
    }
  }

  function getOutermostArticle(article, boundary = null) {
    let cur = article;
    while (cur && cur.parentElement) {
      const outer = cur.parentElement.closest('article');
      if (!outer || (boundary && !boundary.contains(outer))) break;
      cur = outer;
    }
    return cur;
  }

  function findCellAncestor(el, boundary = null) {
    if (!(el instanceof Element)) return null;
    const liRow = el.closest('li[data-index]');
    if (liRow && (!boundary || boundary.contains(liRow))) return liRow;
    const navRow = el.closest('[data-navigation-stop][data-href]');
    if (navRow && (!boundary || boundary.contains(navRow))) return navRow;
    const article = el.closest('article');
    if (
      article &&
      (!boundary || boundary.contains(article)) &&
      !article.closest('[data-slot="embedded-tweet-frame"]')
    ) {
      return getOutermostArticle(article, boundary);
    }
    return null;
  }

  function collectCellsInRoot(root, baseSelector = SELECTORS.modalCell) {
    if (!root || typeof root.querySelectorAll !== 'function') return [];
    const seen = new Set();
    const out = [];
    for (const el of root.querySelectorAll(baseSelector)) {
      const outerLi = el.matches('li[data-index]') ? el : el.closest('li[data-index]');
      const cell = (outerLi && root.contains(outerLi)) ? outerLi : el;
      if (!seen.has(cell)) {
        seen.add(cell);
        out.push(cell);
      }
    }
    for (const article of root.querySelectorAll('article')) {
      if (article.closest('li[data-index], [data-navigation-stop][data-href], [data-slot="embedded-tweet-frame"]')) continue;
      const top = getOutermostArticle(article, root);
      if (!seen.has(top)) {
        seen.add(top);
        out.push(top);
      }
    }
    return out;
  }

  globalThis.BarefeedLandmarks = Object.freeze({
    SELECTORS,
    findCellAncestor,
    collectCellsInRoot,
    getRouteName,
    isWideFullPage,
    isProfilePath,
    resolveXDark,
    isDarkBackgroundColor,
    parseColorLightness,
    hashString32,
    slugifyKey,
    isFooterNav,
    getSvgIconName,
    getPrimaryNav,
    findAccountMenu,
    identifyNavKey,
    identifySidebarCard,
    findMoreMenu,
    tagLayoutLandmarks,
    clearLayoutLandmarks
  });
})();

