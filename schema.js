/* ============================================================================
   Barefeed — schema.js
   Single source of truth for defaults, migrations, storage (sync + local),
   shortcut formatting, and declarative popup metadata.
   Loaded by background.js, content.js, and popup.html.
   ============================================================================ */
(() => {
  'use strict';

  const extApi = globalThis.browser ?? globalThis.chrome;

  const SCHEMA_VERSION = 1;
  const STORAGE_KEY = 'barefeedSettings';
  const DETECTED_NAV_KEY = 'barefeedDetectedNav';
  const DETECTED_SIDEBAR_KEY = 'barefeedDetectedSidebar';
  const CACHE_KEY = 'bf_settings_cache_v1';
  const THEME_CACHE_KEY = 'bf_popup_theme_v1';
  const ACTIVE_TAB_KEY = 'bf_popup_tab_v1';

  const DEFAULT_SHORTCUT = Object.freeze({
    enabled: true,
    key: 'x',
    code: 'KeyX',
    alt: true,
    meta: false,
    ctrl: false,
    shift: true
  });

  const DEFAULT_QUICK_TOGGLES = Object.freeze([
    'zenThreadMode',
    'autoExpandPosts',
    'hideEngagements',
    'hideRightSidebar'
  ]);

  const DEFAULT_HIDDEN_NAV = Object.freeze({
    calls: true,
    follow: true,
    grok: true,
    lists: true,
    communities: true,
    premium: true,
    verifiedOrgs: true,
    jobs: true,
    creatorStudio: true
  });

  const DEFAULT_HIDDEN_SIDEBAR = Object.freeze({});

  const DEFAULT_SETTINGS = Object.freeze({
    schemaVersion: SCHEMA_VERSION,
    enabled: true,
    theme: 'auto',             // 'auto' | 'light' | 'dark'
    shortcut: { ...DEFAULT_SHORTCUT },
    quickToggles: [...DEFAULT_QUICK_TOGGLES],

    // Timeline
    timelineWidth: 700,        // 500 - 800 px (stock X = 600px)
    headerTabs: 'sticky',      // 'sticky' | 'unpinned' | 'hidden'
    hideRightSidebar: true,    // Parent switch (when OFF, individual sidebar cards can be hidden)
    autoFollowing: false,
    zenThreadMode: false,
    stripTrackingParams: true,
    exemptWideRoutes: true,    // Always ON under the hood
    fontFamily: 'default',     // 'default' | 'system' | 'serif' | 'mono'
    fontSize: 15,              // 13 - 20 px, 0.5 step (default = 15px)
    hideTimelineBorders: false,
    hideTweetBorders: false,

    // Focus
    hideEngagements: false,
    hideReplyCount: false,
    hideRetweetCount: false,
    hideLikeCount: false,
    hideViewCounts: false,
    hideFollowerCounts: false,
    hideVerifiedBadges: false,
    hidePromotedPosts: true,
    hideTopicsToFollow: true,
    hideDiscoverMore: true,
    hideInlineComposer: true,
    hidePostGrok: false,
    hideNewPostsPill: false,
    hideHomeReposts: false,
    hideLiveSpaces: false,
    hideUpgradeNags: true,
    hideCreatorSubs: true,
    autoExpandPosts: false,
    hoverPostActions: false,
    hideUnreadBadges: false,
    hideTitleNotifications: true,

    // Navigation (ON = visible)
    navLabels: 'on-hover',     // 'never' | 'on-hover' | 'always'
    navSpacing: 'standard',    // 'compact' | 'standard' | 'relaxed'
    centerNavVertically: false,
    showPostButton: true,
    showXLogo: true,
    showAccountSwitcher: true,
    collapseHiddenToMore: true,
    showSearchBar: true,
    transparentSearchBar: true,
    showGrokDrawer: true,
    showChatDrawer: true,

    hiddenNavKeys: { ...DEFAULT_HIDDEN_NAV },
    hiddenSidebarKeys: { ...DEFAULT_HIDDEN_SIDEBAR }
  });

  const SETTINGS_META = [
    // ======================= TIMELINE =======================
    {
      tab: 'timeline',
      group: 'Page Layout',
      items: [
        {
          type: 'slider',
          key: 'timelineWidth',
          label: 'Timeline Width',
          icon: 'width',
          min: 500,
          max: 800,
          step: 10,
          defaultVal: 700,
          unit: 'px',
          keywords: 'timeline width column size pixels reading 500 600 700 800'
        },
        {
          type: 'sidebar-group',
          key: 'hideRightSidebar',
          label: 'Hide Right Sidebar',
          quickLabel: 'Hide Sidebar',
          icon: 'sidebar',
          desc: 'Turn off to pick individual boxes',
          keywords: 'hide right sidebar trends news who to follow footer boxes center timeline'
        },
        {
          type: 'segmented',
          key: 'headerTabs',
          label: 'Header Tabs',
          icon: 'tabs',
          options: [
            { value: 'sticky', label: 'Sticky' },
            { value: 'unpinned', label: 'Unpinned' },
            { value: 'hidden', label: 'Hidden' }
          ],
          keywords: 'sticky unpinned scrolls header timeline tabs for you following pinned top bar'
        },
        {
          type: 'switch',
          key: 'zenThreadMode',
          label: 'Zen Mode',
          quickLabel: 'Zen Mode',
          icon: 'zen',
          desc: 'Hides both sidebars',
          keywords: 'zen mode reading article status timeline hide left right sidebar'
        }
      ]
    },
    {
      tab: 'timeline',
      group: 'Typography & Borders',
      items: [
        {
          type: 'segmented',
          key: 'fontFamily',
          label: 'Typography',
          icon: 'font',
          options: [
            { value: 'default', label: 'Default', fontPreview: 'TwitterChirp, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' },
            { value: 'system', label: 'System', fontPreview: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' },
            { value: 'serif', label: 'Serif', fontPreview: 'ui-serif, Georgia, "Times New Roman", serif' },
            { value: 'mono', label: 'Mono', fontPreview: 'ui-monospace, Consolas, Menlo, monospace' }
          ],
          keywords: 'font family typography system serif georgia mono monospace'
        },
        {
          type: 'slider',
          key: 'fontSize',
          label: 'Post Font Size',
          icon: 'fontSize',
          min: 13,
          max: 20,
          step: 0.5,
          defaultVal: 15,
          unit: 'px',
          keywords: 'font size text scale reading px 15 default tweet post'
        },
        {
          type: 'switch',
          key: 'hideTweetBorders',
          label: 'Hide Post Borders',
          quickLabel: 'No Post Lines',
          icon: 'postBorders',
          keywords: 'hide remove tweet post borders dividers separators spacing'
        },
        {
          type: 'switch',
          key: 'hideTimelineBorders',
          label: 'Hide Timeline Borders',
          quickLabel: 'No Rail Lines',
          icon: 'railBorders',
          keywords: 'hide remove timeline borders outer column lines'
        }
      ]
    },
    {
      tab: 'timeline',
      group: 'Feed Behavior',
      items: [
        {
          type: 'switch',
          key: 'autoFollowing',
          label: 'Auto-Switch to Following',
          quickLabel: 'Following Tab',
          icon: 'following',
          keywords: 'auto switch following feed for you default tab'
        },
        {
          type: 'switch',
          key: 'stripTrackingParams',
          label: 'Clean Copied Links',
          quickLabel: 'Clean Links',
          icon: 'link',
          desc: 'Removes tracking tags from shared links',
          keywords: 'strip clean tracking params url share copy link privacy'
        }
      ]
    },

    // ======================= FOCUS =======================
    {
      tab: 'focus',
      group: 'Hide Ads & Upsells',
      items: [
        {
          type: 'switch',
          key: 'hidePromotedPosts',
          label: 'Ads',
          quickLabel: 'Hide Ads',
          icon: 'ads',
          keywords: 'hide ads promoted posts sponsored premium grok bot upsell subscribe'
        },
        {
          type: 'switch',
          key: 'hideUpgradeNags',
          label: '"Get Verified" & Upgrade Nags',
          quickLabel: 'No Upgrades',
          icon: 'upgrade',
          keywords: 'hide get verified upgrade nags premium profile notifications'
        },
        {
          type: 'switch',
          key: 'hideCreatorSubs',
          label: 'Creator Subscription Upsells',
          quickLabel: 'No Sub Nags',
          icon: 'creatorSub',
          keywords: 'hide creator subscription subscribe upsells locked posts'
        }
      ]
    },
    {
      tab: 'focus',
      group: 'Hide Metrics',
      items: [
        {
          type: 'switch-group',
          key: 'hideEngagements',
          label: 'Engagement Counts',
          quickLabel: 'Hide Metrics',
          icon: 'metrics',
          keywords: 'hide remove engagements metrics under posts tweets replies reposts retweets likes views impressions',
          children: [
            { key: 'hideReplyCount', label: 'Replies', keywords: 'reply count replies tweets posts' },
            { key: 'hideRetweetCount', label: 'Reposts', keywords: 'repost retweet count retweets tweets posts' },
            { key: 'hideLikeCount', label: 'Likes', keywords: 'like count likes hearts tweets posts' },
            { key: 'hideViewCounts', label: 'Views', keywords: 'hide view count views impressions analytics tweets posts' }
          ]
        },
        {
          type: 'switch',
          key: 'hideFollowerCounts',
          label: 'Follower & Following Counts',
          quickLabel: 'Hide Followers',
          icon: 'followers',
          keywords: 'hide follower following counts profile'
        },
        {
          type: 'switch',
          key: 'hideVerifiedBadges',
          label: 'Verified Badges',
          quickLabel: 'Hide Badges',
          icon: 'verifiedBadge',
          keywords: 'hide verified checkmarks badges blue tick affiliate'
        }
      ]
    },
    {
      tab: 'focus',
      group: 'Hide Feed Clutter',
      items: [
        {
          type: 'switch',
          key: 'hideTopicsToFollow',
          label: 'Topics to Follow',
          quickLabel: 'No Topics',
          icon: 'topics',
          keywords: 'hide topics who to follow suggestions recommendations'
        },
        {
          type: 'switch',
          key: 'hideDiscoverMore',
          label: '"Discover More" Threads',
          quickLabel: 'No Discover',
          icon: 'discover',
          desc: 'Extra threads below replies',
          keywords: 'hide discover more replies threads spam'
        },
        {
          type: 'switch',
          key: 'hideHomeReposts',
          label: 'Reposts on Home',
          quickLabel: 'No Reposts',
          icon: 'repost',
          keywords: 'hide reposts retweets home timeline original'
        },
        {
          type: 'switch',
          key: 'hideInlineComposer',
          label: 'Inline Post Composer',
          quickLabel: 'No Composer',
          icon: 'composer',
          desc: 'Top-of-feed compose box',
          keywords: 'hide inline timeline composer tweet post box'
        },
        {
          type: 'switch',
          key: 'hideNewPostsPill',
          label: '"See New Posts" Pill',
          quickLabel: 'No New Pill',
          icon: 'newPill',
          keywords: 'hide see new posts pill banner floating top'
        },
        {
          type: 'switch',
          key: 'hidePostGrok',
          label: 'Grok Actions',
          quickLabel: 'No Post Grok',
          icon: 'grokSpark',
          desc: 'Buttons inside posts',
          keywords: 'hide grok actions button post ask grok'
        },
        {
          type: 'switch',
          key: 'hideLiveSpaces',
          label: 'Live & Spaces Rings',
          quickLabel: 'No Spaces',
          icon: 'spaces',
          keywords: 'hide live spaces rings banners purple audio'
        }
      ]
    },
    {
      tab: 'focus',
      group: 'Post Reading',
      items: [
        {
          type: 'switch',
          key: 'autoExpandPosts',
          label: 'Auto-Expand "Show More"',
          quickLabel: 'Auto-Expand',
          icon: 'expand',
          keywords: 'auto expand show more long posts read inline'
        },
        {
          type: 'switch',
          key: 'hoverPostActions',
          label: 'Reveal Post Actions on Hover',
          quickLabel: 'Hover Actions',
          icon: 'hoverActions',
          keywords: 'hover post actions fade minimal clean reading bar'
        }
      ]
    },
    {
      tab: 'focus',
      group: 'Hide Notifications',
      items: [
        {
          type: 'switch',
          key: 'hideUnreadBadges',
          label: 'Unread Nav Badges',
          quickLabel: 'No Nav Dots',
          icon: 'badgeDot',
          keywords: 'hide unread count badge dots notifications nav'
        },
        {
          type: 'switch',
          key: 'hideTitleNotifications',
          label: 'Unread Count in Tab Title',
          quickLabel: 'Clean Title',
          icon: 'tabTitle',
          keywords: 'hide notifications document tab title unread count'
        }
      ]
    },

    // ======================= NAVIGATION =======================
    {
      tab: 'navigation',
      group: 'Left Rail Style',
      items: [
        {
          type: 'segmented',
          key: 'navLabels',
          label: 'Show Labels',
          icon: 'labels',
          options: [
            { value: 'never', label: 'Never' },
            { value: 'on-hover', label: 'On hover' },
            { value: 'always', label: 'Always' }
          ],
          keywords: 'show labels never on hover always left navigation rail'
        },
        {
          type: 'segmented',
          key: 'navSpacing',
          label: 'Icon Spacing',
          icon: 'spacing',
          options: [
            { value: 'compact', label: 'Compact' },
            { value: 'standard', label: 'Standard' },
            { value: 'relaxed', label: 'Relaxed' }
          ],
          keywords: 'icon spacing gap density compact standard relaxed left navigation rail'
        },
        {
          type: 'switch',
          key: 'centerNavVertically',
          label: 'Center Vertically',
          quickLabel: 'Center Rail',
          icon: 'centerVert',
          keywords: 'center vertically left navigation rail'
        }
      ]
    },
    {
      tab: 'navigation',
      group: 'Left Rail Items',
      items: [
        {
          type: 'drilldown',
          id: 'navItemsDrilldown',
          label: 'Navigation Items',
          icon: 'navList',
          keywords: 'hide show navigation items sidebar tabs history bookmarks chat messages grok lists'
        },
        {
          type: 'switch',
          key: 'collapseHiddenToMore',
          label: 'Move Hidden Items to "More"',
          quickLabel: 'Hidden in More',
          icon: 'moreMenu',
          keywords: 'move collapse hidden items more menu dropdown'
        },
        {
          type: 'switch',
          key: 'showXLogo',
          label: 'Logo',
          quickLabel: 'X Logo',
          icon: 'xLogo',
          keywords: 'x logo brand icon top left show hide'
        },
        {
          type: 'switch',
          key: 'showPostButton',
          label: 'Post Button',
          quickLabel: 'Post Button',
          icon: 'postBtn',
          keywords: 'post tweet compose button left rail show hide'
        },
        {
          type: 'switch',
          key: 'showAccountSwitcher',
          label: 'Account Switcher',
          quickLabel: 'Account Pill',
          icon: 'account',
          desc: 'Bottom-left profile menu',
          keywords: 'account switcher bottom left avatar profile pill menu'
        }
      ]
    },
    {
      tab: 'navigation',
      group: 'Search & Drawers',
      items: [
        {
          type: 'switch',
          key: 'showSearchBar',
          label: 'Search Bar',
          quickLabel: 'Search Bar',
          icon: 'search',
          desc: 'Press / on X to search',
          keywords: 'search bar visibility input top right shortcut slash'
        },
        {
          type: 'switch',
          key: 'transparentSearchBar',
          label: 'Transparent at Rest',
          dependsOn: 'showSearchBar',
          indent: true,
          keywords: 'transparent search bar borderless rest'
        },
        {
          type: 'switch',
          key: 'showGrokDrawer',
          label: 'Grok Drawer',
          quickLabel: 'Grok Drawer',
          icon: 'grokDrawer',
          keywords: 'grok drawer floating button bottom right show hide'
        },
        {
          type: 'switch',
          key: 'showChatDrawer',
          label: 'Chat Drawer',
          quickLabel: 'Chat Drawer',
          icon: 'chatDrawer',
          keywords: 'chat messages dm drawer floating button bottom right show hide'
        }
      ]
    }
  ];

  const QUICK_TOGGLE_OPTIONS = Object.freeze(
    SETTINGS_META.flatMap((group) =>
      group.items
        .filter((item) =>
          (item.type === 'switch' || item.type === 'switch-group' || item.type === 'sidebar-group') &&
          !item.dependsOn
        )
        .map((item) => Object.freeze({
          key: item.key,
          tab: group.tab,
          group: group.group,
          label: item.label,
          quickLabel: item.quickLabel || item.label,
          icon: item.icon || 'toggle'
        }))
    )
  );

  const VALID_QUICK_KEYS = new Set(QUICK_TOGGLE_OPTIONS.map((o) => o.key));

  function sanitizeQuickToggles(raw) {
    if (!Array.isArray(raw)) return [...DEFAULT_QUICK_TOGGLES];
    const seen = new Set();
    const clean = [];
    for (const k of raw) {
      if (typeof k === 'string' && VALID_QUICK_KEYS.has(k) && !seen.has(k)) {
        seen.add(k);
        clean.push(k);
        if (clean.length === 4) break;
      }
    }
    return clean.length ? clean : [...DEFAULT_QUICK_TOGGLES];
  }

  function sanitizeBoolMap(obj, fallback) {
    const clean = {};
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
      for (const [k, v] of Object.entries(obj)) {
        if (typeof k === 'string' && k.length > 0 && k.length <= 64) {
          clean[k] = Boolean(v);
        }
      }
      return clean;
    }
    return { ...fallback };
  }

  function sanitizeShortcut(raw) {
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_SHORTCUT };
    const key = typeof raw.key === 'string' && raw.key.length ? raw.key.slice(0, 16) : DEFAULT_SHORTCUT.key;
    const code = typeof raw.code === 'string' && raw.code.length ? raw.code.slice(0, 24) : DEFAULT_SHORTCUT.code;
    return {
      enabled: 'enabled' in raw ? Boolean(raw.enabled) : true,
      key,
      code,
      alt: Boolean(raw.alt),
      meta: Boolean(raw.meta),
      ctrl: Boolean(raw.ctrl),
      shift: Boolean(raw.shift)
    };
  }

  function sanitizeSettings(input) {
    const out = {
      ...DEFAULT_SETTINGS,
      shortcut: { ...DEFAULT_SHORTCUT },
      quickToggles: [...DEFAULT_QUICK_TOGGLES],
      hiddenNavKeys: { ...DEFAULT_HIDDEN_NAV },
      hiddenSidebarKeys: { ...DEFAULT_HIDDEN_SIDEBAR }
    };

    if (input && typeof input === 'object') {
      for (const [key, defVal] of Object.entries(DEFAULT_SETTINGS)) {
        if (['hiddenNavKeys', 'hiddenSidebarKeys', 'shortcut', 'quickToggles', 'schemaVersion'].includes(key)) continue;
        if (!(key in input)) continue;
        if (typeof defVal === 'boolean') out[key] = Boolean(input[key]);
        else if (typeof defVal === 'number') {
          const n = Number(input[key]);
          if (!Number.isNaN(n)) out[key] = n;
        } else if (typeof defVal === 'string') {
          out[key] = String(input[key]);
        }
      }

      if (!('headerTabs' in input) && ('stickyHeader' in input || 'hideTimelineTabs' in input)) {
        const sticky = 'stickyHeader' in input ? Boolean(input.stickyHeader) : true;
        const hideTabs = 'hideTimelineTabs' in input ? Boolean(input.hideTimelineTabs) : false;
        out.headerTabs = sticky ? 'sticky' : (hideTabs ? 'hidden' : 'unpinned');
      }
      if (out.headerTabs === 'scrolls') out.headerTabs = 'unpinned';
      if (out.fontFamily === 'inter') out.fontFamily = 'system';

      if (!('hideTitleNotifications' in input) && 'showNotificationsInTitle' in input) {
        out.hideTitleNotifications = !Boolean(input.showNotificationsInTitle);
      }
      if (!('showXLogo' in input) && 'hideXLogo' in input) {
        out.showXLogo = !Boolean(input.hideXLogo);
      }
      if (!('showGrokDrawer' in input) && 'hideGrokDrawer' in input) {
        out.showGrokDrawer = !Boolean(input.hideGrokDrawer);
      }
      if (!('showChatDrawer' in input) && 'hideMessagesDrawer' in input) {
        out.showChatDrawer = !Boolean(input.hideMessagesDrawer);
      }
      if (!('hideUnreadBadges' in input) && 'showUnreadBadges' in input) {
        out.hideUnreadBadges = !Boolean(input.showUnreadBadges);
      }

      if ('shortcut' in input) {
        out.shortcut = sanitizeShortcut(input.shortcut);
      }
      if ('quickToggles' in input) {
        out.quickToggles = sanitizeQuickToggles(input.quickToggles);
      }

      if (input.hiddenNavKeys && typeof input.hiddenNavKeys === 'object') {
        out.hiddenNavKeys = sanitizeBoolMap(input.hiddenNavKeys, DEFAULT_HIDDEN_NAV);
        if ('bookmarks' in out.hiddenNavKeys && !('history' in out.hiddenNavKeys)) {
          out.hiddenNavKeys.history = out.hiddenNavKeys.bookmarks;
        }
        delete out.hiddenNavKeys.bookmarks;
      }

      if (input.hiddenSidebarKeys && typeof input.hiddenSidebarKeys === 'object') {
        out.hiddenSidebarKeys = sanitizeBoolMap(input.hiddenSidebarKeys, DEFAULT_HIDDEN_SIDEBAR);
      }
    }

    out.schemaVersion = SCHEMA_VERSION;
    out.exemptWideRoutes = true;
    out.timelineWidth = Math.min(800, Math.max(500, Math.round(out.timelineWidth / 10) * 10));
    out.fontSize = Math.min(20, Math.max(13, Math.round(out.fontSize * 2) / 2));
    if (!['auto', 'light', 'dark'].includes(out.theme)) out.theme = 'auto';
    if (!['sticky', 'unpinned', 'hidden'].includes(out.headerTabs)) out.headerTabs = 'sticky';
    if (!['default', 'system', 'serif', 'mono'].includes(out.fontFamily)) out.fontFamily = 'default';
    if (!['never', 'on-hover', 'always'].includes(out.navLabels)) out.navLabels = 'on-hover';
    if (!['compact', 'standard', 'relaxed'].includes(out.navSpacing)) out.navSpacing = 'standard';
    return out;
  }

  function formatShortcut(sc) {
    if (!sc || !sc.enabled) return 'Disabled';
    const isMac = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent || '');
    const parts = [];
    if (sc.ctrl) parts.push(isMac ? '⌃' : 'Ctrl');
    if (sc.alt) parts.push(isMac ? '⌥' : 'Alt');
    if (sc.shift) parts.push(isMac ? '⇧' : 'Shift');
    if (sc.meta) parts.push(isMac ? '⌘' : 'Win');
    const keyLabel = (sc.key || '').length === 1 ? sc.key.toUpperCase() : (sc.key || 'X');
    parts.push(keyLabel);
    return isMac ? parts.join(' ') : parts.join(' + ');
  }

  function countCustomized(current) {
    let count = 0;
    for (const [k, defVal] of Object.entries(DEFAULT_SETTINGS)) {
      if (['schemaVersion', 'exemptWideRoutes', 'hiddenNavKeys', 'hiddenSidebarKeys', 'shortcut', 'quickToggles'].includes(k)) continue;
      if (current[k] !== defVal) count += 1;
    }
    const sc = current.shortcut || DEFAULT_SHORTCUT;
    for (const k of Object.keys(DEFAULT_SHORTCUT)) {
      if (sc[k] !== DEFAULT_SHORTCUT[k]) {
        count += 1;
        break;
      }
    }
    const qt = current.quickToggles || DEFAULT_QUICK_TOGGLES;
    if (qt.length !== DEFAULT_QUICK_TOGGLES.length || qt.some((k, i) => k !== DEFAULT_QUICK_TOGGLES[i])) {
      count += 1;
    }
    const navKeys = new Set([...Object.keys(DEFAULT_HIDDEN_NAV), ...Object.keys(current.hiddenNavKeys || {})]);
    for (const k of navKeys) {
      if (Boolean(current.hiddenNavKeys?.[k]) !== Boolean(DEFAULT_HIDDEN_NAV[k])) count += 1;
    }
    for (const v of Object.values(current.hiddenSidebarKeys || {})) {
      if (Boolean(v)) count += 1;
    }
    return count;
  }

  function areaGet(area, key) {
    return new Promise((resolve) => {
      try {
        if (!area) return resolve({});
        let settled = false;
        const done = (val) => {
          if (!settled) { settled = true; resolve(val || {}); }
        };
        const res = area.get(key, (items) => {
          if (extApi?.runtime?.lastError) return done({});
          if (items !== undefined) done(items);
        });
        if (res && typeof res.then === 'function') res.then(done).catch(() => done({}));
      } catch {
        resolve({});
      }
    });
  }

  function areaSet(area, payload) {
    return new Promise((resolve) => {
      try {
        if (!area) return resolve(false);
        let settled = false;
        const done = (ok) => {
          if (!settled) { settled = true; resolve(ok); }
        };
        const res = area.set(payload, () => done(!extApi?.runtime?.lastError));
        if (res && typeof res.then === 'function') res.then(done).catch(() => done(false));
      } catch {
        resolve(false);
      }
    });
  }

  async function getSettings() {
    const syncData = await areaGet(extApi?.storage?.sync, STORAGE_KEY);
    if (syncData && syncData[STORAGE_KEY]) return sanitizeSettings(syncData[STORAGE_KEY]);
    const localData = await areaGet(extApi?.storage?.local, STORAGE_KEY);
    if (localData && localData[STORAGE_KEY]) {
      const migrated = sanitizeSettings(localData[STORAGE_KEY]);
      areaSet(extApi?.storage?.sync, { [STORAGE_KEY]: migrated });
      return migrated;
    }
    return sanitizeSettings(null);
  }

  async function setSettings(nextSettings) {
    const clean = sanitizeSettings(nextSettings);
    const payload = { [STORAGE_KEY]: clean };
    const ok = await areaSet(extApi?.storage?.sync, payload);
    if (!ok) await areaSet(extApi?.storage?.local, payload);
    return clean;
  }

  async function getDetectedNav() {
    const data = await areaGet(extApi?.storage?.local, DETECTED_NAV_KEY);
    return data?.[DETECTED_NAV_KEY] || null;
  }

  async function setDetectedNav(navData) {
    await areaSet(extApi?.storage?.local, { [DETECTED_NAV_KEY]: navData });
  }

  async function getDetectedSidebar() {
    const data = await areaGet(extApi?.storage?.local, DETECTED_SIDEBAR_KEY);
    return data?.[DETECTED_SIDEBAR_KEY] || null;
  }

  async function setDetectedSidebar(sbData) {
    await areaSet(extApi?.storage?.local, { [DETECTED_SIDEBAR_KEY]: sbData });
  }

  function onSettingsChanged(callback) {
    if (!extApi?.storage?.onChanged) return;
    extApi.storage.onChanged.addListener((changes, areaName) => {
      if ((areaName === 'sync' || areaName === 'local') && changes[STORAGE_KEY]) {
        callback(sanitizeSettings(changes[STORAGE_KEY].newValue));
      }
    });
  }

  globalThis.BarefeedSchema = Object.freeze({
    extApi,
    SCHEMA_VERSION,
    STORAGE_KEY,
    DETECTED_NAV_KEY,
    DETECTED_SIDEBAR_KEY,
    CACHE_KEY,
    THEME_CACHE_KEY,
    ACTIVE_TAB_KEY,
    DEFAULT_SHORTCUT,
    DEFAULT_QUICK_TOGGLES,
    DEFAULT_HIDDEN_NAV,
    DEFAULT_HIDDEN_SIDEBAR,
    DEFAULT_SETTINGS,
    SETTINGS_META,
    QUICK_TOGGLE_OPTIONS,
    sanitizeSettings,
    sanitizeShortcut,
    sanitizeQuickToggles,
    formatShortcut,
    countCustomized,
    getSettings,
    setSettings,
    getDetectedNav,
    setDetectedNav,
    getDetectedSidebar,
    setDetectedSidebar,
    onSettingsChanged
  });
})();
