/* ============================================================================
   Barefeed — schema.js
   Single source of truth for defaults, migrations, storage (sync + local),
   shortcut formatting, and declarative popup metadata.
   Loaded by background.js, content.js, and popup.html.
   ============================================================================ */
(() => {
  'use strict';

  /**
   * @typedef {'auto' | 'light' | 'dark'} ThemeMode
   * @typedef {'sticky' | 'unpinned' | 'hidden'} HeaderTabsMode
   * @typedef {'default' | 'auto-following' | 'following-only'} FeedMode
   * @typedef {'default' | 'system' | 'serif' | 'mono'} FontFamilyMode
   * @typedef {'never' | 'on-hover' | 'always'} NavLabelsMode
   * @typedef {'compact' | 'standard' | 'relaxed'} NavSpacingMode
   * @typedef {'bare' | 'paper' | 'quiet' | 'custom'} ActiveMode
   * @typedef {'none' | 'bare' | 'paper' | 'quiet'} SessionMode
   *
   * @typedef {{
   *   enabled: boolean,
   *   key: string,
   *   code: string,
   *   alt: boolean,
   *   meta: boolean,
   *   ctrl: boolean,
   *   shift: boolean
   * }} ShortcutConfig
   *
   * @typedef {{ type: 'BF_THEME_HINT', isDark: boolean }} ThemeHintMessage
   * @typedef {{ type: 'BF_TOGGLE_TOAST', enabled: boolean }} ToggleToastMessage
   * @typedef {{ type: 'BF_GET_DIAGNOSTICS' }} GetDiagnosticsMessage
   * @typedef {{ type: 'BF_START_SESSION', minutes: number, mode?: string }} StartSessionMessage
   * @typedef {{ type: 'BF_EXTEND_SESSION', minutes: number }} ExtendSessionMessage
   * @typedef {{ type: 'BF_END_SESSION' }} EndSessionMessage
   * @typedef {{ type: 'BF_CLOSE_TAB' }} CloseTabMessage
   * @typedef {{ type: 'BF_RECORD_ACTIVE_TIME', start: number, end: number }} RecordActiveTimeMessage
   * @typedef {{
   *   type: 'BF_PREVIEW_MODE',
   *   mode: ActiveMode,
   *   customSnapshot: Record<string, unknown> | null
   * }} PreviewModeMessage
   * @typedef {{ type: 'BF_CLEAR_PREVIEW' }} ClearPreviewMessage
   * @typedef {
   *   ThemeHintMessage |
   *   ToggleToastMessage |
   *   GetDiagnosticsMessage |
   *   StartSessionMessage |
   *   ExtendSessionMessage |
   *   EndSessionMessage |
   *   CloseTabMessage |
   *   RecordActiveTimeMessage |
   *   PreviewModeMessage |
   *   ClearPreviewMessage
   * } BarefeedMessage
   *
   * @typedef {{
   *   type: 'slider',
   *   key: string,
   *   label: string,
   *   icon: string,
   *   min: number,
   *   max: number,
   *   step: number,
   *   defaultVal: number,
   *   unit: string,
   *   keywords?: string
   * }} SliderMetaItem
   * @typedef {{
   *   type: 'segmented' | 'dropdown',
   *   key: string,
   *   label: string,
   *   icon: string,
   *   desc?: string,
   *   options: ReadonlyArray<{ value: string, label: string, fontPreview?: string }>,
   *   keywords?: string
   * }} OptionMetaItem
   * @typedef {{
   *   type: 'switch' | 'sidebar-group' | 'drilldown',
   *   key?: string,
   *   id?: string,
   *   label: string,
   *   standaloneLabel?: string,
   *   quickLabel?: string,
   *   stateLabels?: ReadonlyArray<string>,
   *   icon: string,
   *   desc?: string,
   *   dependsOn?: string,
   *   keywords?: string
   * }} SimpleMetaItem
   * @typedef {{
   *   type: 'switch-group',
   *   key: string,
   *   label: string,
   *   quickLabel?: string,
   *   icon: string,
   *   desc?: string,
   *   dependsOn?: string,
   *   keywords?: string,
   *   children: ReadonlyArray<{ key: string, label: string, desc?: string, keywords?: string }>
   * }} SwitchGroupMetaItem
   * @typedef {SliderMetaItem | OptionMetaItem | SimpleMetaItem | SwitchGroupMetaItem} SettingMetaItem
   */

  const extApi = globalThis.browser ?? globalThis.chrome;

  // === SECTION: Storage Keys & Constants ===

  const SCHEMA_VERSION = 2;
  const STORAGE_KEY = 'barefeedSettings';
  const DETECTED_NAV_KEY = 'barefeedDetectedNav';
  const DETECTED_SIDEBAR_KEY = 'barefeedDetectedSidebar';
  const KNOWN_NAV_KEY = 'barefeedKnownNav';
  const NEW_NAV_NOTICE_KEY = 'barefeedNewNavNotice';
  const OS_DARK_KEY = 'barefeedOsDark';
  const SESSION_STATE_KEY = 'barefeedSessionState';
  // Typed "Custom" session lengths must stay sensible: 1 minute to 8 hours.
  // The preset pills (10m / 15m / 30m) sit well inside this range.
  const SESSION_MINUTES_MIN = 1;
  const SESSION_MINUTES_MAX = 480;
  const SPOTLIGHT_ACK_KEY = 'barefeedSpotlightAck';
  const CACHE_KEY = 'bf_settings_cache_v1';
  const THEME_CACHE_KEY = 'bf_popup_theme_v1';
  const ACTIVE_TAB_KEY = 'bf_popup_tab_v1';
  const VALID_TABS = Object.freeze(['cockpit', 'feed', 'clutter', 'sidebar']);
  const DEFAULT_TAB = 'cockpit';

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
    'hideHomeReposts',
    'hideEngagements',
    'showRightSidebar'
  ]);

  const DEFAULT_HIDDEN_NAV = Object.freeze({
    calls: true,
    follow: true,
    grok: true,
    communities: true,
    premium: true,
    verifiedOrgs: true,
    jobs: true,
    creatorStudio: true
  });

  const DEFAULT_HIDDEN_SIDEBAR = Object.freeze({});

  /**
   * Single Source of Truth for every setting and popup UI item.
   * All defaults, metadata groups, enums, preset base, quick toggles,
   * slider bounds, and customization tracking are derived from this list.
   */
  // === SECTION: Settings Registry ===

  const SETTINGS_REGISTRY = [
    // ======================= SYSTEM / META =======================
    { key: 'schemaVersion', type: 'meta', tab: null, group: null, default: SCHEMA_VERSION, presettable: false, trackCustomized: false },
    { key: 'enabled', type: 'boolean', tab: null, group: null, default: true, presettable: false, trackCustomized: false },
    { key: 'theme', type: 'enum', tab: null, group: null, default: 'auto', options: ['auto', 'light', 'dark'], presettable: false, trackCustomized: false },
    { key: 'shortcut', type: 'object', tab: null, group: null, default: () => ({ ...DEFAULT_SHORTCUT }), presettable: false, trackCustomized: true },
    { key: 'quickToggles', type: 'array', tab: null, group: null, default: () => [...DEFAULT_QUICK_TOGGLES], presettable: false, trackCustomized: true },
    { key: 'hiddenNavKeys', type: 'boolMap', tab: null, group: null, default: () => ({ ...DEFAULT_HIDDEN_NAV }), presettable: false, trackCustomized: true },
    { key: 'navOrder', type: 'array', tab: null, group: null, default: () => [], presettable: false, trackCustomized: true },
    { key: 'hiddenSidebarKeys', type: 'boolMap', tab: null, group: null, default: () => ({ ...DEFAULT_HIDDEN_SIDEBAR }), presettable: false, trackCustomized: true },
    { key: 'activeMode', type: 'enum', tab: null, group: null, default: 'bare', options: ['bare', 'paper', 'quiet', 'custom'], presettable: false, trackCustomized: false },
    { key: 'sessionMode', type: 'enum', tab: null, group: null, default: 'none', options: ['none', 'bare', 'paper', 'quiet'], presettable: false, trackCustomized: false },

    // ======================= FEED =======================
    {
      key: 'feedMode',
      type: 'segmented',
      tab: 'feed',
      group: 'Feed & Layout',
      default: 'default',
      options: [
        { value: 'default', label: 'Default' },
        { value: 'auto-following', label: 'Auto-Following' },
        { value: 'following-only', label: 'Following Only' }
      ],
      presettable: true,
      trackCustomized: true,
      label: 'Home Feed',
      icon: 'following',
      desc: 'Switch to Following or hide "For You"',
      keywords: 'home feed mode default auto switch following only hide for you tab chronological algorithm algorithmic'
    },
    {
      key: 'headerTabs',
      type: 'segmented',
      tab: 'feed',
      group: 'Feed & Layout',
      default: 'sticky',
      options: [
        { value: 'sticky', label: 'Sticky' },
        { value: 'unpinned', label: 'Unpinned' },
        { value: 'hidden', label: 'Hidden' }
      ],
      presettable: true,
      trackCustomized: true,
      label: 'Header Tabs',
      icon: 'tabs',
      desc: 'Top "For You / Following" bar on scroll',
      keywords: 'sticky unpinned scrolls header timeline tabs for you following pinned top bar'
    },
    {
      key: 'timelineWidth',
      type: 'slider',
      tab: 'feed',
      group: 'Feed & Layout',
      default: 700,
      min: 500,
      max: 800,
      step: 10,
      unit: 'px',
      presettable: true,
      trackCustomized: true,
      label: 'Timeline Width',
      icon: 'width',
      keywords: 'timeline width column size pixels reading wider narrower 500 600 700 800'
    },
    {
      key: 'zenThreadMode',
      type: 'switch',
      tab: 'feed',
      group: 'Feed & Layout',
      default: false,
      presettable: true,
      trackCustomized: true,
      label: 'Zen Mode',
      quickLabel: 'Zen Mode',
      icon: 'zen',
      desc: 'Hides sidebars and floating panels',
      keywords: 'zen mode reading article status timeline hide left right sidebar focus distractions'
    },
    {
      key: 'fontFamily',
      type: 'dropdown',
      tab: 'feed',
      group: 'Appearance',
      default: 'default',
      options: [
        { value: 'default', label: 'Default', fontPreview: 'TwitterChirp, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' },
        { value: 'system', label: 'System', fontPreview: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' },
        { value: 'serif', label: 'Serif', fontPreview: 'ui-serif, Georgia, "Times New Roman", serif' },
        { value: 'mono', label: 'Mono', fontPreview: 'ui-monospace, Consolas, Menlo, monospace' }
      ],
      presettable: false,
      trackCustomized: true,
      label: 'Typography',
      icon: 'font',
      keywords: 'font family typography system serif georgia mono monospace clean reading'
    },
    {
      key: 'fontSize',
      type: 'slider',
      tab: 'feed',
      group: 'Appearance',
      default: 15,
      min: 13,
      max: 20,
      step: 0.5,
      unit: 'px',
      presettable: true,
      trackCustomized: true,
      label: 'Post Font Size',
      icon: 'fontSize',
      keywords: 'font size text scale reading px 15 default tweet post larger smaller'
    },
    {
      key: 'plainPostText',
      type: 'switch',
      tab: 'feed',
      group: 'Appearance',
      default: false,
      presettable: true,
      trackCustomized: true,
      label: 'Plain Post Text',
      quickLabel: 'Plain Text',
      icon: 'plainText',
      desc: 'Removes bold and italic styling in posts',
      keywords: 'plain post text remove bold italic formatting typography clean'
    },
    {
      key: 'hidePostBorders',
      type: 'switch',
      tab: 'feed',
      group: 'Appearance',
      default: false,
      presettable: true,
      trackCustomized: true,
      label: 'Hide Post Borders',
      standaloneLabel: 'Hide Post Borders',
      quickLabel: 'Post Borders',
      stateLabels: ['Shown', 'Hidden'],
      icon: 'postBorders',
      keywords: 'hide remove tweet post borders dividers separators spacing clean'
    },
    {
      key: 'hideTimelineBorders',
      type: 'switch',
      tab: 'feed',
      group: 'Appearance',
      default: false,
      presettable: true,
      trackCustomized: true,
      label: 'Hide Column Borders',
      standaloneLabel: 'Hide Column Borders',
      quickLabel: 'Column Borders',
      stateLabels: ['Shown', 'Hidden'],
      icon: 'railBorders',
      keywords: 'hide remove timeline column rail borders outer column lines clean'
    },
    {
      key: 'restoreDimTheme',
      type: 'switch',
      tab: 'feed',
      group: 'Appearance',
      default: false,
      presettable: false,
      trackCustomized: true,
      label: 'Restore X "Dim" Theme',
      quickLabel: 'Dim Theme',
      icon: 'dimTheme',
      desc: "Replaces X's Lights Out black with classic dark blue",
      keywords: 'dim theme dark blue night mode background oled lights out'
    },
    {
      key: 'imageZoom',
      type: 'switch',
      tab: 'feed',
      group: 'Posts & Media',
      default: true,
      presettable: false,
      trackCustomized: true,
      label: 'Photo Zoom',
      quickLabel: 'Photo Zoom',
      icon: 'imageZoom',
      desc: 'Zoom & pan photos in full HD via pinch or Alt/Ctrl+scroll',
      keywords: 'photo image zoom pinch wheel pan hd high res full resolution lightbox viewer'
    },
    {
      key: 'autoExpandPosts',
      type: 'switch',
      tab: 'feed',
      group: 'Posts & Media',
      default: false,
      presettable: true,
      trackCustomized: true,
      label: 'Auto-Expand "Show More"',
      quickLabel: 'Auto-Expand',
      icon: 'expand',
      keywords: 'auto expand show more long posts read inline'
    },
    {
      key: 'autoShowSensitiveMedia',
      type: 'switch',
      tab: 'feed',
      group: 'Posts & Media',
      default: false,
      presettable: false,
      trackCustomized: true,
      label: 'Skip Sensitive Warnings',
      quickLabel: 'Skip Warnings',
      icon: 'sensitiveMedia',
      desc: 'Shows blurred media and flagged profiles automatically',
      keywords: 'auto show skip sensitive media blur warning profile gate caution nsfw'
    },
    {
      key: 'stripTrackingParams',
      type: 'switch',
      tab: 'feed',
      group: 'Links & Privacy',
      default: true,
      presettable: false,
      trackCustomized: true,
      label: 'Clean Copied Links',
      quickLabel: 'Clean Links',
      icon: 'link',
      desc: 'Removes tracking tags from shared links',
      keywords: 'strip clean tracking params url share copy link privacy links'
    },
    {
      key: 'unshortenTcoLinks',
      type: 'switch',
      tab: 'feed',
      group: 'Links & Privacy',
      default: true,
      presettable: false,
      trackCustomized: true,
      label: 'Unshorten t.co Links',
      quickLabel: 'Direct Links',
      icon: 'directLink',
      desc: 'Replaces t.co redirects with real destination URLs',
      keywords: 'unshorten t.co redirect direct link url privacy external links tracking'
    },

    // ======================= CLUTTER =======================
    {
      key: 'hidePromotedPosts',
      type: 'switch',
      tab: 'clutter',
      group: 'Hide Ads & Upsells',
      default: true,
      presettable: true,
      trackCustomized: true,
      label: 'Ads',
      standaloneLabel: 'Hide Ads',
      quickLabel: 'Ads',
      stateLabels: ['Shown', 'Hidden'],
      icon: 'ads',
      keywords: 'hide ads promoted posts sponsored premium grok bot upsell subscribe paid distractions focus'
    },
    {
      key: 'hideUpgradeNags',
      type: 'switch-group',
      tab: 'clutter',
      group: 'Hide Ads & Upsells',
      default: true,
      presettable: true,
      trackCustomized: true,
      label: 'X Upgrade Prompts',
      standaloneLabel: 'Hide X Upgrade Prompts',
      quickLabel: 'Upgrades',
      stateLabels: ['Shown', 'Hidden'],
      icon: 'upgrade',
      keywords: 'hide get verified upgrade nags premium promote analytics creator subscriptions upsells paid blue check',
      children: [
        {
          key: 'hideVerifiedNags',
          default: false,
          presettable: true,
          trackCustomized: true,
          label: 'Verified & Premium',
          keywords: 'hide get verified upgrade nags premium profile notifications paid blue check'
        },
        {
          key: 'hideAnalyticsUpsells',
          default: false,
          presettable: true,
          trackCustomized: true,
          label: 'Prompts on Your Own Posts',
          keywords: 'hide analytics upsell promote boost impressions own posts premium paid'
        },
        {
          key: 'hideCreatorSubs',
          default: false,
          presettable: true,
          trackCustomized: true,
          label: 'Creator Subscriptions',
          keywords: 'hide creator subscription subscriptions upsells locked posts super follows paid'
        }
      ]
    },
    {
      key: 'hideEngagements',
      type: 'switch-group',
      tab: 'clutter',
      group: 'Hide Metrics & Badges',
      default: false,
      presettable: true,
      trackCustomized: true,
      label: 'Engagement Counts',
      standaloneLabel: 'Hide Engagement Counts',
      quickLabel: 'Metrics',
      stateLabels: ['Shown', 'Hidden'],
      icon: 'metrics',
      keywords: 'hide remove engagements metrics under posts tweets replies reposts retweets likes views impressions focus clean',
      children: [
        { key: 'hideReplyCount', default: false, presettable: true, trackCustomized: true, label: 'Replies', keywords: 'reply count replies tweets posts' },
        { key: 'hideRepostCount', default: false, presettable: true, trackCustomized: true, label: 'Reposts', keywords: 'repost retweet count retweets tweets posts' },
        { key: 'hideLikeCount', default: false, presettable: true, trackCustomized: true, label: 'Likes', keywords: 'like count likes hearts tweets posts' },
        { key: 'hideViewCounts', default: false, presettable: true, trackCustomized: true, label: 'Views', keywords: 'hide view count views impressions analytics tweets posts' }
      ]
    },
    {
      key: 'hideFollowerCounts',
      type: 'switch',
      tab: 'clutter',
      group: 'Hide Metrics & Badges',
      default: false,
      presettable: true,
      trackCustomized: true,
      label: 'Follower & Following Counts',
      standaloneLabel: 'Hide Follower Counts',
      quickLabel: 'Followers',
      stateLabels: ['Shown', 'Hidden'],
      icon: 'followers',
      keywords: 'hide follower following counts profile focus'
    },
    {
      key: 'hideVerifiedBadges',
      type: 'switch',
      tab: 'clutter',
      group: 'Hide Metrics & Badges',
      default: false,
      presettable: true,
      trackCustomized: true,
      label: 'Verified Badges',
      standaloneLabel: 'Hide Verified Badges',
      quickLabel: 'Badges',
      stateLabels: ['Shown', 'Hidden'],
      icon: 'verifiedBadge',
      keywords: 'hide verified checkmarks badges blue tick blue check affiliate paid'
    },
    {
      key: 'hideCompanyBadges',
      type: 'switch',
      tab: 'clutter',
      group: 'Hide Metrics & Badges',
      default: false,
      presettable: true,
      trackCustomized: true,
      label: 'Company Badges',
      standaloneLabel: 'Hide Company Badges',
      quickLabel: 'Company Badges',
      stateLabels: ['Shown', 'Hidden'],
      icon: 'companyBadge',
      keywords: 'hide company organization affiliate badges square logo'
    },
    {
      key: 'hideTopicsToFollow',
      type: 'switch',
      tab: 'clutter',
      group: 'Hide Feed Noise',
      default: true,
      presettable: true,
      trackCustomized: true,
      label: 'Topics to Follow',
      standaloneLabel: 'Hide Topics to Follow',
      quickLabel: 'Topics',
      stateLabels: ['Shown', 'Hidden'],
      icon: 'topics',
      desc: 'Inline topic and "Who to follow" cards',
      keywords: 'hide topics who to follow suggestions recommendations algorithm distractions'
    },
    {
      key: 'hideDiscoverMore',
      type: 'switch',
      tab: 'clutter',
      group: 'Hide Feed Noise',
      default: true,
      presettable: true,
      trackCustomized: true,
      label: '"Discover More" Threads',
      standaloneLabel: 'Hide "Discover More"',
      quickLabel: 'Discover',
      stateLabels: ['Shown', 'Hidden'],
      icon: 'discover',
      desc: 'Extra threads below replies',
      keywords: 'hide discover more replies threads spam algorithm distractions'
    },
    {
      key: 'hideHomeReposts',
      type: 'switch',
      tab: 'clutter',
      group: 'Hide Feed Noise',
      default: false,
      presettable: true,
      trackCustomized: true,
      label: 'Reposts on Home',
      standaloneLabel: 'Hide Reposts on Home',
      quickLabel: 'Reposts',
      stateLabels: ['Shown', 'Hidden'],
      icon: 'repost',
      keywords: 'hide reposts retweets home timeline original focus'
    },
    {
      key: 'hideLiveSpaces',
      type: 'switch',
      tab: 'clutter',
      group: 'Hide Feed Noise',
      default: true,
      presettable: true,
      trackCustomized: true,
      label: 'Live & Spaces',
      standaloneLabel: 'Hide Live & Spaces',
      quickLabel: 'Spaces',
      stateLabels: ['Shown', 'Hidden'],
      icon: 'spaces',
      desc: 'Purple live rings on avatars and banners',
      keywords: 'hide live spaces rings banners purple audio distractions'
    },
    {
      key: 'hideInlineComposer',
      type: 'switch',
      tab: 'clutter',
      group: 'Hide Feed Noise',
      default: false,
      presettable: true,
      trackCustomized: true,
      label: 'Top-of-Feed Post Box',
      standaloneLabel: 'Hide Top-of-Feed Post Box',
      quickLabel: 'Post Box',
      stateLabels: ['Shown', 'Hidden'],
      icon: 'composer',
      keywords: 'hide inline timeline composer compose what is happening tweet post box focus'
    },
    {
      key: 'hideNewPostsPill',
      type: 'switch',
      tab: 'clutter',
      group: 'Hide Feed Noise',
      default: false,
      presettable: true,
      trackCustomized: true,
      label: '"See New Posts" Button',
      standaloneLabel: 'Hide "See New Posts"',
      quickLabel: 'New Posts',
      stateLabels: ['Shown', 'Hidden'],
      icon: 'newPill',
      keywords: 'hide see new posts pill button banner floating top distractions'
    },
    {
      key: 'hidePostGrok',
      type: 'switch',
      tab: 'clutter',
      group: 'Hide Post Clutter',
      default: false,
      presettable: true,
      trackCustomized: true,
      label: 'Grok Actions',
      standaloneLabel: 'Hide Grok Actions',
      quickLabel: 'Post Grok',
      stateLabels: ['Shown', 'Hidden'],
      icon: 'grokSpark',
      desc: 'Buttons inside posts',
      keywords: 'hide grok actions button post ask grok ai bot chatbot'
    },
    {
      key: 'hideEditImage',
      type: 'switch',
      tab: 'clutter',
      group: 'Hide Post Clutter',
      default: false,
      presettable: true,
      trackCustomized: true,
      label: 'Edit Image Button',
      standaloneLabel: 'Hide Edit Image',
      quickLabel: 'Edit Image',
      stateLabels: ['Shown', 'Hidden'],
      icon: 'imageEdit',
      desc: 'Removes the Grok edit button on photos',
      keywords: 'hide edit image grok ai button photo media'
    },
    {
      key: 'hoverPostActions',
      type: 'switch',
      tab: 'clutter',
      group: 'Hide Post Clutter',
      default: false,
      presettable: true,
      trackCustomized: true,
      label: 'Actions Until Hover',
      standaloneLabel: 'Fade Post Actions Until Hover',
      quickLabel: 'Post Actions',
      stateLabels: ['Visible', 'On Hover'],
      icon: 'hoverActions',
      desc: 'Fades reply, repost & like icons until hovered',
      keywords: 'hover post actions fade minimal clean reading bar focus'
    },
    {
      key: 'hideUnreadBadges',
      type: 'switch',
      tab: 'clutter',
      group: 'Hide Notifications',
      default: false,
      presettable: true,
      trackCustomized: true,
      label: 'Sidebar Unread Dots',
      standaloneLabel: 'Hide Sidebar Unread Dots',
      quickLabel: 'Unread Dots',
      stateLabels: ['Shown', 'Hidden'],
      icon: 'badgeDot',
      keywords: 'hide unread count badge badges dots notifications nav sidebar distractions focus'
    },
    {
      key: 'hideTitleNotifications',
      type: 'switch',
      tab: 'clutter',
      group: 'Hide Notifications',
      default: true,
      presettable: true,
      trackCustomized: true,
      label: 'Unread Count in Tab Title',
      standaloneLabel: 'Hide Unread Count in Tab Title',
      quickLabel: 'Tab Count',
      stateLabels: ['Shown', 'Hidden'],
      icon: 'tabTitle',
      keywords: 'hide notifications document tab title unread count distractions focus'
    },

    // ======================= SIDEBAR =======================
    {
      key: 'navLabels',
      type: 'segmented',
      tab: 'sidebar',
      group: 'Left Sidebar Style',
      default: 'on-hover',
      options: [
        { value: 'never', label: 'Never' },
        { value: 'on-hover', label: 'On Hover' },
        { value: 'always', label: 'Always' }
      ],
      presettable: false,
      trackCustomized: true,
      label: 'Show Labels',
      icon: 'labels',
      keywords: 'show labels never on hover always left navigation rail'
    },
    {
      key: 'navSpacing',
      type: 'segmented',
      tab: 'sidebar',
      group: 'Left Sidebar Style',
      default: 'standard',
      options: [
        { value: 'compact', label: 'Compact' },
        { value: 'standard', label: 'Standard' },
        { value: 'relaxed', label: 'Relaxed' }
      ],
      presettable: false,
      trackCustomized: true,
      label: 'Icon Spacing',
      icon: 'spacing',
      keywords: 'icon spacing gap density compact standard relaxed left navigation rail'
    },
    {
      key: 'centerNavVertically',
      type: 'switch',
      tab: 'sidebar',
      group: 'Left Sidebar Style',
      default: false,
      presettable: false,
      trackCustomized: true,
      label: 'Center Vertically',
      quickLabel: 'Center Sidebar',
      icon: 'centerVert',
      keywords: 'center vertically left navigation rail sidebar'
    },
    {
      id: 'navItemsDrilldown',
      type: 'drilldown',
      tab: 'sidebar',
      group: 'Left Sidebar Items',
      label: 'Navigation Items',
      icon: 'navList',
      keywords: 'hide show navigation items sidebar tabs history bookmarks chat messages grok lists'
    },
    {
      key: 'collapseHiddenToMore',
      type: 'switch',
      tab: 'sidebar',
      group: 'Left Sidebar Items',
      default: true,
      presettable: false,
      trackCustomized: true,
      label: 'Keep Hidden Items in "More"',
      quickLabel: 'Hidden in More',
      icon: 'moreMenu',
      keywords: 'keep move collapse hidden items more menu dropdown'
    },
    {
      key: 'showXLogo',
      type: 'switch',
      tab: 'sidebar',
      group: 'Left Sidebar Items',
      default: true,
      presettable: false,
      trackCustomized: true,
      label: 'X Logo',
      standaloneLabel: 'Show X Logo',
      quickLabel: 'X Logo',
      stateLabels: ['Hidden', 'Shown'],
      icon: 'xLogo',
      keywords: 'x logo brand icon top left show hide'
    },
    {
      key: 'showPostButton',
      type: 'switch',
      tab: 'sidebar',
      group: 'Left Sidebar Items',
      default: true,
      presettable: false,
      trackCustomized: true,
      label: 'Post Button',
      standaloneLabel: 'Show Post Button',
      quickLabel: 'Post Button',
      stateLabels: ['Hidden', 'Shown'],
      icon: 'postBtn',
      keywords: 'post tweet compose button left rail show hide'
    },
    {
      key: 'showAccountSwitcher',
      type: 'switch-group',
      tab: 'sidebar',
      group: 'Left Sidebar Items',
      default: true,
      presettable: false,
      trackCustomized: true,
      label: 'Account Switcher',
      standaloneLabel: 'Show Account Switcher',
      quickLabel: 'Account Menu',
      stateLabels: ['Hidden', 'Shown'],
      icon: 'account',
      keywords: 'account switcher bottom left avatar profile pill menu',
      children: [
        {
          key: 'avatarOpensProfile',
          default: false,
          presettable: false,
          trackCustomized: true,
          label: 'Avatar Opens Profile',
          desc: 'Photo opens profile, three dots switch accounts',
          keywords: 'profile avatar click account switcher three dots sidebar'
        }
      ]
    },
    {
      key: 'showRightSidebar',
      type: 'sidebar-group',
      tab: 'sidebar',
      group: 'Right Sidebar',
      default: false,
      presettable: true,
      trackCustomized: true,
      label: 'Right Sidebar',
      standaloneLabel: 'Show Right Sidebar',
      quickLabel: 'Right Sidebar',
      stateLabels: ['Hidden', 'Shown'],
      icon: 'sidebar',
      desc: 'Turn on to pick individual boxes',
      keywords: 'show hide right sidebar trends news who to follow what is happening footer boxes center timeline'
    },
    {
      key: 'showSearchBar',
      type: 'switch-group',
      tab: 'sidebar',
      group: 'Search & Floating Panels',
      default: true,
      presettable: false,
      trackCustomized: true,
      label: 'Search Bar',
      standaloneLabel: 'Show Search Bar',
      quickLabel: 'Search Bar',
      stateLabels: ['Hidden', 'Shown'],
      icon: 'search',
      desc: 'Press / on X to search',
      keywords: 'search bar visibility input top right shortcut slash',
      children: [
        {
          key: 'transparentSearchBar',
          default: false,
          presettable: true,
          trackCustomized: true,
          label: 'Transparent Until Focused',
          keywords: 'transparent search bar borderless rest'
        }
      ]
    },
    {
      key: 'showGrokDrawer',
      type: 'switch',
      tab: 'sidebar',
      group: 'Search & Floating Panels',
      default: true,
      presettable: true,
      trackCustomized: true,
      label: 'Grok Panel',
      standaloneLabel: 'Show Grok Panel',
      quickLabel: 'Grok Panel',
      stateLabels: ['Hidden', 'Shown'],
      icon: 'grokDrawer',
      keywords: 'grok drawer panel floating button bottom right show hide ai bot chatbot'
    },
    {
      key: 'showChatDrawer',
      type: 'switch',
      tab: 'sidebar',
      group: 'Search & Floating Panels',
      default: false,
      presettable: true,
      trackCustomized: true,
      label: 'Chat Panel',
      standaloneLabel: 'Show Chat Panel',
      quickLabel: 'Chat Panel',
      stateLabels: ['Hidden', 'Shown'],
      icon: 'chatDrawer',
      keywords: 'chat messages dm drawer panel floating button bottom right show hide'
    }
  ];

  function resolveDefault(entry) {
    return typeof entry.default === 'function' ? entry.default() : entry.default;
  }

  function toMetaItem(entry) {
    if (entry.type === 'drilldown') {
      const item = { type: 'drilldown', id: entry.id, label: entry.label, icon: entry.icon };
      if (entry.keywords) item.keywords = entry.keywords;
      return item;
    }
    const item = { type: entry.type, key: entry.key, label: entry.label, icon: entry.icon };
    if (entry.standaloneLabel) item.standaloneLabel = entry.standaloneLabel;
    if (entry.quickLabel) item.quickLabel = entry.quickLabel;
    if (entry.stateLabels) item.stateLabels = entry.stateLabels;
    if (entry.desc) item.desc = entry.desc;
    if (entry.dependsOn) item.dependsOn = entry.dependsOn;
    if (entry.type === 'slider') {
      item.min = entry.min;
      item.max = entry.max;
      item.step = entry.step;
      item.defaultVal = entry.default;
      item.unit = entry.unit;
    }
    if (entry.options) item.options = entry.options;
    if (entry.children) {
      item.children = entry.children.map((c) => {
        const child = { key: c.key, label: c.label };
        if (c.desc) child.desc = c.desc;
        if (c.keywords) child.keywords = c.keywords;
        return child;
      });
    }
    if (entry.keywords) item.keywords = entry.keywords;
    return item;
  }

  // Derived structures from SETTINGS_REGISTRY
  const defaultSettingsObj = {};
  const enumDefaultsObj = {};
  const presetBaseObj = {};
  const sliderSpecs = [];
  const scalarTrackedKeys = [];
  const metaGroupsMap = new Map();

  for (const entry of SETTINGS_REGISTRY) {
    if (entry.key) {
      defaultSettingsObj[entry.key] = resolveDefault(entry);
      if (entry.options) {
        enumDefaultsObj[entry.key] = entry.options.map((o) => (typeof o === 'string' ? o : o.value));
      }
      if (entry.presettable) {
        presetBaseObj[entry.key] = resolveDefault(entry);
      }
      if (entry.type === 'slider') {
        sliderSpecs.push({ key: entry.key, min: entry.min, max: entry.max, step: entry.step });
      }
      if (
        entry.trackCustomized !== false &&
        !['shortcut', 'quickToggles', 'hiddenNavKeys', 'hiddenSidebarKeys', 'navOrder'].includes(entry.key)
      ) {
        scalarTrackedKeys.push(entry.key);
      }
    }

    if (Array.isArray(entry.children)) {
      for (const child of entry.children) {
        defaultSettingsObj[child.key] = resolveDefault(child);
        if (child.presettable) {
          presetBaseObj[child.key] = resolveDefault(child);
        }
        if (child.trackCustomized !== false) {
          scalarTrackedKeys.push(child.key);
        }
      }
    }

    if (entry.tab && entry.group) {
      const groupId = `${entry.tab}\0${entry.group}`;
      if (!metaGroupsMap.has(groupId)) {
        metaGroupsMap.set(groupId, { tab: entry.tab, group: entry.group, items: [] });
      }
      metaGroupsMap.get(groupId).items.push(toMetaItem(entry));
    }
  }

  const DEFAULT_SETTINGS = Object.freeze(defaultSettingsObj);
  const ENUM_DEFAULTS = Object.freeze(enumDefaultsObj);
  const PRESET_BASE = Object.freeze(presetBaseObj);
  const SETTINGS_META = [...metaGroupsMap.values()];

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
          standaloneLabel: item.standaloneLabel || item.label,
          quickLabel: item.quickLabel || item.label,
          stateLabels: Object.freeze(item.stateLabels ? [...item.stateLabels] : ['Off', 'On']),
          icon: item.icon || 'toggle'
        }))
    )
  );

  // === SECTION: Presets & Validation ===

  const PRESET_DIFFS = Object.freeze({
    bare: Object.freeze({}),
    paper: Object.freeze({
      timelineWidth: 720,
      fontSize: 16,
      headerTabs: 'hidden',
      zenThreadMode: true,
      hideTimelineBorders: true,
      hidePostBorders: true,
      hideInlineComposer: true,
      hideNewPostsPill: true,
      hidePostGrok: true,
      hideEditImage: true,
      autoExpandPosts: true,
      hoverPostActions: true,
      transparentSearchBar: true,
      showGrokDrawer: false
    }),
    quiet: Object.freeze({
      hideEngagements: true,
      hideFollowerCounts: true,
      hoverPostActions: true,
      hidePostGrok: true,
      hideEditImage: true,
      showGrokDrawer: false
    })
  });

  const PRESETS = Object.freeze(
    Object.fromEntries(
      Object.entries(PRESET_DIFFS).map(([mode, diff]) => [
        mode,
        Object.freeze({ ...PRESET_BASE, ...diff })
      ])
    )
  );

  function validateRegistry() {
    const seenIds = new Set();
    const recordId = (id) => {
      if (!id) return;
      if (seenIds.has(id)) {
        console.warn(`[BarefeedSchema] Duplicate registry key/id: "${id}"`);
      }
      seenIds.add(id);
    };

    for (const entry of SETTINGS_REGISTRY) {
      recordId(entry.key || entry.id);

      if (entry.type === 'slider') {
        if (typeof entry.default !== 'number' || entry.default < entry.min || entry.default > entry.max) {
          console.warn(`[BarefeedSchema] Slider default out of bounds for "${entry.key}": ${entry.default}`);
        }
      }

      if (entry.options) {
        const allowed = entry.options.map((o) => (typeof o === 'string' ? o : o.value));
        if (!allowed.includes(entry.default)) {
          console.warn(`[BarefeedSchema] Enum default out of range for "${entry.key}": ${entry.default}`);
        }
      }

      if (Array.isArray(entry.children)) {
        for (const child of entry.children) {
          recordId(child.key);
        }
      }
    }

    for (const [mode, diff] of Object.entries(PRESET_DIFFS)) {
      for (const k of Object.keys(diff)) {
        if (!(k in PRESET_BASE)) {
          console.warn(`[BarefeedSchema] Preset "${mode}" overrides unknown or non-presettable key: "${k}"`);
        }
      }
    }
  }

  validateRegistry();

  const VALID_QUICK_KEYS = new Set(QUICK_TOGGLE_OPTIONS.map((o) => o.key));

  function sanitizeQuickToggles(raw) {
    if (!Array.isArray(raw)) return [...DEFAULT_QUICK_TOGGLES];
    const seen = new Set();
    const clean = [];
    for (const k of raw) {
      if (typeof k === 'string' && VALID_QUICK_KEYS.has(k) && !seen.has(k)) {
        seen.add(k);
        clean.push(k);
        if (clean.length === 6) break;
      }
    }
    return clean.length ? clean : [...DEFAULT_QUICK_TOGGLES];
  }

  function toStrictBool(val, fallback = false) {
    if (typeof val === 'boolean') return val;
    if (typeof val === 'string') {
      const s = val.trim().toLowerCase();
      if (s === 'true') return true;
      if (s === 'false') return false;
    }
    return Boolean(fallback);
  }

  function sanitizeBoolMap(obj, fallback) {
    // Start from the fallback map so a partial/imported map cannot resurrect
    // default-hidden items just by omitting their keys.
    const clean = { ...(fallback && typeof fallback === 'object' && !Array.isArray(fallback) ? fallback : {}) };
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
      for (const [k, v] of Object.entries(obj)) {
        if (typeof k === 'string' && k.length > 0 && k.length <= 64) {
          clean[k] = toStrictBool(v, Boolean(fallback?.[k]));
        }
      }
    }
    return clean;
  }

  function sanitizeShortcut(raw) {
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_SHORTCUT };
    const key = typeof raw.key === 'string' && raw.key.length ? raw.key.slice(0, 16) : DEFAULT_SHORTCUT.key;
    const code = typeof raw.code === 'string' && raw.code.length ? raw.code.slice(0, 24) : DEFAULT_SHORTCUT.code;
    return {
      enabled: 'enabled' in raw ? toStrictBool(raw.enabled, DEFAULT_SHORTCUT.enabled) : true,
      key,
      code,
      alt: toStrictBool(raw.alt, DEFAULT_SHORTCUT.alt),
      meta: toStrictBool(raw.meta, DEFAULT_SHORTCUT.meta),
      ctrl: toStrictBool(raw.ctrl, DEFAULT_SHORTCUT.ctrl),
      shift: toStrictBool(raw.shift, DEFAULT_SHORTCUT.shift)
    };
  }

  /**
   * Versioned schema migrations keyed by target schemaVersion (2, 3, ...).
   * Each migration receives a shallow mutable copy of the raw stored settings.
   * @type {Record<number, (raw: Record<string, unknown>) => void>}
   */
  // === SECTION: Sanitization & Migrations ===

  const LEGACY_MODE_MAP = Object.freeze({
    balanced: 'bare',
    reader: 'paper',
    zeronoise: 'quiet',
    zero_noise: 'quiet',
    'zero-noise': 'quiet',
  });

  const CURRENT_MODE_NAMES = new Set(['bare', 'paper', 'quiet', 'custom', 'none']);

  function migrateModeName(raw) {
    if (typeof raw !== 'string') return '';
    const trimmed = raw.trim();
    const lower = trimmed.toLowerCase();
    // hasOwnProperty (not plain lookup) so prototype keys like "constructor"
    // or "__proto__" can never resolve to inherited values.
    if (Object.prototype.hasOwnProperty.call(LEGACY_MODE_MAP, lower)) return LEGACY_MODE_MAP[lower];
    if (CURRENT_MODE_NAMES.has(lower)) return lower;
    return trimmed;
  }

  const MIGRATIONS = {
    2: (raw) => {
      if ('hideRightSidebar' in raw && !('showRightSidebar' in raw)) {
        raw.showRightSidebar = !toStrictBool(raw.hideRightSidebar, true);
      }
      delete raw.hideRightSidebar;

      if ('hideTweetBorders' in raw && !('hidePostBorders' in raw)) {
        raw.hidePostBorders = raw.hideTweetBorders;
      }
      delete raw.hideTweetBorders;

      if ('hideRetweetCount' in raw && !('hideRepostCount' in raw)) {
        raw.hideRepostCount = raw.hideRetweetCount;
      }
      delete raw.hideRetweetCount;

      if (typeof raw.activeMode === 'string') raw.activeMode = migrateModeName(raw.activeMode);
      if (typeof raw.sessionMode === 'string') raw.sessionMode = migrateModeName(raw.sessionMode);
      if (Array.isArray(raw.quickToggles)) {
        const keyMap = {
          hideRightSidebar: 'showRightSidebar',
          hideTweetBorders: 'hidePostBorders',
          hideRetweetCount: 'hideRepostCount',
        };
        raw.quickToggles = raw.quickToggles.map((k) => keyMap[k] || k);
      }
    },
  };

  const INVALID_CUSTOM_NAV_RE = /^custom_(download_data|download_your_data|your_profile|about|settings|privacy|terms|terms_of_service|cookie_policy|cookies|accessibility|ads_info|blog|brand_resources|careers|developers|directory|help|help_center|imprint|status|logout|log_out|sign_out|login|sign_in)$/i;

  function sanitizeSettings(input) {
    const out = {
      ...DEFAULT_SETTINGS,
      shortcut: { ...DEFAULT_SHORTCUT },
      quickToggles: [...DEFAULT_QUICK_TOGGLES],
      hiddenNavKeys: { ...DEFAULT_HIDDEN_NAV },
      hiddenSidebarKeys: { ...DEFAULT_HIDDEN_SIDEBAR },
      navOrder: []
    };

    if (input && typeof input === 'object') {
      const raw = { ...input };
      const startVersion = Number.isInteger(raw.schemaVersion) && raw.schemaVersion >= 1
        ? raw.schemaVersion
        : 1;
      for (let v = startVersion + 1; v <= SCHEMA_VERSION; v++) {
        if (typeof MIGRATIONS[v] === 'function') {
          MIGRATIONS[v](raw);
        }
      }

      for (const [key, defVal] of Object.entries(DEFAULT_SETTINGS)) {
        if (['hiddenNavKeys', 'hiddenSidebarKeys', 'navOrder', 'shortcut', 'quickToggles', 'schemaVersion'].includes(key)) continue;
        if (!(key in raw)) continue;
        if (typeof defVal === 'boolean') out[key] = toStrictBool(raw[key], defVal);
        else if (typeof defVal === 'number') {
          const n = Number(raw[key]);
          if (!Number.isNaN(n)) out[key] = n;
        } else if (typeof defVal === 'string') {
          out[key] = String(raw[key]);
        }
      }

      if (!('activeMode' in raw)) {
        const baseKeys = Object.keys(PRESET_BASE);
        const matches = (p) => p && baseKeys.every((k) => out[k] === p[k]);
        if (matches(PRESETS.paper)) out.activeMode = 'paper';
        else if (matches(PRESETS.quiet)) out.activeMode = 'quiet';
        else if (matches(PRESETS.bare)) out.activeMode = 'bare';
        else out.activeMode = 'custom';
      }

      if ('shortcut' in raw) {
        out.shortcut = sanitizeShortcut(raw.shortcut);
      }
      if ('quickToggles' in raw) {
        out.quickToggles = sanitizeQuickToggles(raw.quickToggles);
      }

      if (raw.hiddenNavKeys && typeof raw.hiddenNavKeys === 'object') {
        out.hiddenNavKeys = sanitizeBoolMap(raw.hiddenNavKeys, DEFAULT_HIDDEN_NAV);
        for (const k of Object.keys(out.hiddenNavKeys)) {
          if (INVALID_CUSTOM_NAV_RE.test(k)) delete out.hiddenNavKeys[k];
        }
      }

      if (raw.hiddenSidebarKeys && typeof raw.hiddenSidebarKeys === 'object') {
        out.hiddenSidebarKeys = sanitizeBoolMap(raw.hiddenSidebarKeys, DEFAULT_HIDDEN_SIDEBAR);
      }

      if (Array.isArray(raw.navOrder)) {
        const seenNav = new Set();
        const cleaned = [];
        for (const k of raw.navOrder) {
          if (typeof k !== 'string' || !k || seenNav.has(k) || INVALID_CUSTOM_NAV_RE.test(k)) continue;
          seenNav.add(k);
          cleaned.push(k);
          if (cleaned.length >= 40) break;
        }
        out.navOrder = cleaned;
      }
    }

    out.schemaVersion = SCHEMA_VERSION;

    for (const { key, min, max, step } of sliderSpecs) {
      const snapped = Math.round(out[key] / step) * step;
      out[key] = Math.min(max, Math.max(min, snapped));
    }

    for (const [key, allowed] of Object.entries(ENUM_DEFAULTS)) {
      if (!allowed.includes(out[key])) {
        // Fall back to the registry default, not merely the first option.
        out[key] = allowed.includes(DEFAULT_SETTINGS[key]) ? DEFAULT_SETTINGS[key] : allowed[0];
      }
    }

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
    const code = sc.code || '';
    const keyMatch = /^Key([A-Z])$/.exec(code);
    const digitMatch = /^Digit(\d)$/.exec(code);
    let keyLabel;
    if (keyMatch) keyLabel = keyMatch[1];
    else if (digitMatch) keyLabel = digitMatch[1];
    else if (code === 'Space') keyLabel = 'Space';
    else keyLabel = (sc.key || '').length === 1 ? sc.key.toUpperCase() : (sc.key || 'X');
    parts.push(keyLabel);
    return isMac ? parts.join(' ') : parts.join(' + ');
  }

  function countCustomized(current, detectedNavKeys = null) {
    let count = 0;
    for (const k of scalarTrackedKeys) {
      if (current[k] !== DEFAULT_SETTINGS[k]) count += 1;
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
    const validDetected = detectedNavKeys instanceof Set
      ? detectedNavKeys
      : (Array.isArray(detectedNavKeys) ? new Set(detectedNavKeys) : null);
    const navKeys = new Set([...Object.keys(DEFAULT_HIDDEN_NAV), ...Object.keys(current.hiddenNavKeys || {})]);
    for (const k of navKeys) {
      if (!(k in DEFAULT_HIDDEN_NAV) && (!validDetected || !validDetected.has(k))) continue;
      if (Boolean(current.hiddenNavKeys?.[k]) !== Boolean(DEFAULT_HIDDEN_NAV[k])) count += 1;
    }
    for (const v of Object.values(current.hiddenSidebarKeys || {})) {
      if (Boolean(v)) count += 1;
    }
    if (Array.isArray(current.navOrder) && current.navOrder.length > 0) {
      count += 1;
    }
    return count;
  }

  /**
   * Accepts only a whole number of minutes inside the allowed custom range.
   * Used by the popup's Custom session field and by message parsing below,
   * so both sides agree on what "valid minutes" means.
   * @param {unknown} value
   * @returns {number | null} Rounded minutes, or null when invalid.
   */
  function parseSessionMinutes(value) {
    if (typeof value !== 'number' && typeof value !== 'string') return null;
    const minutes = typeof value === 'string' && value.trim() === ''
      ? NaN
      : Math.round(Number(value));
    if (!Number.isFinite(minutes) || minutes < SESSION_MINUTES_MIN || minutes > SESSION_MINUTES_MAX) return null;
    return minutes;
  }

  /**
   * Validates and narrows an incoming runtime message into the BarefeedMessage union.
   * @param {unknown} raw
   * @returns {BarefeedMessage | null}
   */
  function parseMessage(raw) {
    if (!raw || typeof raw !== 'object' || typeof raw.type !== 'string') return null;
    switch (raw.type) {
      case 'BF_THEME_HINT':
        return { type: 'BF_THEME_HINT', isDark: Boolean(raw.isDark) };
      case 'BF_TOGGLE_TOAST':
        return { type: 'BF_TOGGLE_TOAST', enabled: Boolean(raw.enabled) };
      case 'BF_GET_DIAGNOSTICS':
        return { type: 'BF_GET_DIAGNOSTICS' };
      case 'BF_START_SESSION': {
        const minutes = parseSessionMinutes(raw.minutes);
        if (minutes === null) return null;
        const mode = ['none', 'bare', 'paper', 'quiet'].includes(raw.mode) ? raw.mode : undefined;
        return { type: 'BF_START_SESSION', minutes, mode };
      }
      case 'BF_EXTEND_SESSION': {
        const minutes = parseSessionMinutes(raw.minutes === undefined ? 5 : raw.minutes);
        if (minutes === null) return null;
        return { type: 'BF_EXTEND_SESSION', minutes };
      }
      case 'BF_END_SESSION':
        return { type: 'BF_END_SESSION' };
      case 'BF_CLOSE_TAB':
        return { type: 'BF_CLOSE_TAB' };
      case 'BF_RECORD_ACTIVE_TIME': {
        const { start, end } = raw;
        if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start <= 0 || end <= start) return null;
        return { type: 'BF_RECORD_ACTIVE_TIME', start, end };
      }
      case 'BF_PREVIEW_MODE': {
        const mode = migrateModeName(raw.mode);
        if (!['bare', 'paper', 'quiet', 'custom'].includes(mode)) return null;
        const customSnapshot = raw.customSnapshot && typeof raw.customSnapshot === 'object' && !Array.isArray(raw.customSnapshot)
          ? raw.customSnapshot
          : null;
        return { type: 'BF_PREVIEW_MODE', mode, customSnapshot };
      }
      case 'BF_CLEAR_PREVIEW':
        return { type: 'BF_CLEAR_PREVIEW' };
      default:
        return null;
    }
  }

  // === SECTION: Cross-Browser Storage & Session API ===

  function storageCall(area, method, arg, fallback) {
    return new Promise((resolve) => {
      let settled = false;
      let timer = 0;
      const done = (val) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(val);
        }
      };
      try {
        if (!area || typeof area[method] !== 'function') return done(fallback);
        // A hung storage callback/promise must not stall startup forever:
        // settle with the fallback after 4s (normal calls take milliseconds).
        timer = setTimeout(() => done(fallback), 4000);
        const callback = (items) => {
          if (extApi?.runtime?.lastError) return done(fallback);
          done(method === 'get' ? (items || fallback) : true);
        };
        const res = extApi === globalThis.browser ? area[method](arg) : area[method](arg, callback);
        if (res && typeof res.then === 'function') {
          res.then((val) => done(method === 'get' ? (val || fallback) : true)).catch(() => done(fallback));
        }
      } catch {
        done(fallback);
      }
    });
  }

  const areaGet = (area, key) => storageCall(area, 'get', key, {});
  const areaSet = (area, payload) => storageCall(area, 'set', payload, false);

  const SETTINGS_UPDATED_AT_KEY = 'barefeedSettingsUpdatedAt';
  let lastEmittedSettingsJson = '';

  async function getSettings() {
    const keys = [STORAGE_KEY, SETTINGS_UPDATED_AT_KEY];
    const [syncData, localData] = await Promise.all([
      areaGet(extApi?.storage?.sync, keys),
      areaGet(extApi?.storage?.local, keys)
    ]);
    const hasSync = Boolean(syncData && syncData[STORAGE_KEY]);
    const hasLocal = Boolean(localData && localData[STORAGE_KEY]);
    const syncTs = Number(syncData?.[SETTINGS_UPDATED_AT_KEY]) || 0;
    const localTs = Number(localData?.[SETTINGS_UPDATED_AT_KEY]) || 0;

    if (hasLocal && (!hasSync || localTs > syncTs)) {
      return sanitizeSettings(localData[STORAGE_KEY]);
    }
    if (hasSync) {
      return sanitizeSettings(syncData[STORAGE_KEY]);
    }
    return sanitizeSettings(null);
  }

  async function setSettings(nextSettings, alreadySanitized = false) {
    const clean = alreadySanitized ? nextSettings : sanitizeSettings(nextSettings);
    const updatedAt = Date.now();
    const payload = { [STORAGE_KEY]: clean, [SETTINGS_UPDATED_AT_KEY]: updatedAt };
    // Local storage is the source of truth (getSettings prefers the newer
    // local copy). Mirror setSessionState: a failed local write throws so
    // callers never report false success. The sync copy stays best-effort.
    if (!await areaSet(extApi?.storage?.local, payload)) {
      throw new Error('Could not save settings');
    }
    try {
      areaSet(extApi?.storage?.sync, payload).catch(() => {});
    } catch {}
    return clean;
  }

  async function getLocalKey(key) {
    const data = await areaGet(extApi?.storage?.local, key);
    return data?.[key] || null;
  }

  async function setLocalKey(key, value) {
    await areaSet(extApi?.storage?.local, { [key]: value });
  }

  const getDetectedNav = () => getLocalKey(DETECTED_NAV_KEY);
  const setDetectedNav = (navData) => setLocalKey(DETECTED_NAV_KEY, navData);
  const getDetectedSidebar = () => getLocalKey(DETECTED_SIDEBAR_KEY);
  const setDetectedSidebar = (sbData) => setLocalKey(DETECTED_SIDEBAR_KEY, sbData);
  const getKnownNav = () => getLocalKey(KNOWN_NAV_KEY);
  const setKnownNav = (keys) => setLocalKey(KNOWN_NAV_KEY, keys);
  const getNewNavNotice = () => getLocalKey(NEW_NAV_NOTICE_KEY);
  const setNewNavNotice = (notice) => setLocalKey(NEW_NAV_NOTICE_KEY, notice);
  const getOsDark = async () => Boolean(await getLocalKey(OS_DARK_KEY));
  const setOsDark = (isDark) => setLocalKey(OS_DARK_KEY, Boolean(isDark));
  const getSpotlightAck = async () => {
    const val = await getLocalKey(SPOTLIGHT_ACK_KEY);
    return val && typeof val === 'object' && !Array.isArray(val) ? val : {};
  };
  const setSpotlightAck = (ackMap) => setLocalKey(SPOTLIGHT_ACK_KEY, ackMap && typeof ackMap === 'object' ? ackMap : {});

  function getLocalDateString(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function sanitizeSessionState(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const endsAt = Number(src.sessionEndsAt);
    const dur = Number(src.sessionDurationMin);
    const secs = Number(src.todaySeconds);
    const snap = src.preSessionSnapshot && typeof src.preSessionSnapshot === 'object' && !Array.isArray(src.preSessionSnapshot)
      ? { ...src.preSessionSnapshot }
      : null;
    return {
      sessionEndsAt: Number.isFinite(endsAt) && endsAt > 0 ? endsAt : 0,
      sessionDurationMin: Number.isFinite(dur) && dur > 0 ? Math.round(dur) : 0,
      // >0 while an expired session waits for the user's curtain choice
      // (Extend / Continue / Close). The pre-session snapshot stays intact
      // until the user chooses; background finalization must not discard it.
      curtainPendingAt: Number.isFinite(Number(src.curtainPendingAt)) && Number(src.curtainPendingAt) > 0
        ? Math.floor(Number(src.curtainPendingAt)) : 0,
      todayDate: typeof src.todayDate === 'string' ? src.todayDate : '',
      todaySeconds: Number.isFinite(secs) && secs > 0 ? Math.floor(secs) : 0,
      todayActiveRanges: Array.isArray(src.todayActiveRanges) ? src.todayActiveRanges.filter((range) =>
        Array.isArray(range) && range.length === 2 && Number.isSafeInteger(range[0]) &&
        Number.isSafeInteger(range[1]) && range[0] > 0 && range[1] > range[0]) : [],
      preSessionSnapshot: snap,
      sessionEndedByUser: Boolean(src.sessionEndedByUser)
    };
  }

  async function getSessionState(requireStorage = false) {
    const data = await storageCall(extApi?.storage?.local, 'get', SESSION_STATE_KEY, null);
    if (!data && requireStorage) throw new Error('Could not read session state');
    return sanitizeSessionState(data?.[SESSION_STATE_KEY]);
  }

  async function setSessionState(nextState) {
    const clean = sanitizeSessionState(nextState);
    if (!await areaSet(extApi?.storage?.local, { [SESSION_STATE_KEY]: clean })) {
      throw new Error('Could not save session state');
    }
    return clean;
  }

  function onSessionStateChanged(callback) {
    if (!extApi?.storage?.onChanged) return;
    extApi.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'local' && changes[SESSION_STATE_KEY]) {
        callback(sanitizeSessionState(changes[SESSION_STATE_KEY].newValue));
      }
    });
  }

  function onSettingsChanged(callback) {
    if (!extApi?.storage?.onChanged) return;
    extApi.storage.onChanged.addListener((changes, areaName) => {
      if ((areaName === 'sync' || areaName === 'local') && changes[STORAGE_KEY]) {
        const sanitized = sanitizeSettings(changes[STORAGE_KEY].newValue);
        const json = JSON.stringify(sanitized);
        if (json === lastEmittedSettingsJson) return;
        lastEmittedSettingsJson = json;
        callback(sanitized);
      }
    });
  }

  globalThis.BarefeedSchema = Object.freeze({
    extApi,
    DETECTED_NAV_KEY,
    DETECTED_SIDEBAR_KEY,
    SESSION_STATE_KEY,
    SESSION_MINUTES_MIN,
    SESSION_MINUTES_MAX,
    CACHE_KEY,
    THEME_CACHE_KEY,
    ACTIVE_TAB_KEY,
    VALID_TABS,
    DEFAULT_TAB,
    DEFAULT_SHORTCUT,
    DEFAULT_QUICK_TOGGLES,
    DEFAULT_HIDDEN_NAV,
    DEFAULT_SETTINGS,
    SETTINGS_META,
    PRESET_BASE,
    PRESETS,
    QUICK_TOGGLE_OPTIONS,
    parseMessage,
    parseSessionMinutes,
    migrateModeName,
    sanitizeSettings,
    sanitizeSessionState,
    getLocalDateString,
    formatShortcut,
    countCustomized,
    getSettings,
    setSettings,
    getSessionState,
    setSessionState,
    onSessionStateChanged,
    getDetectedNav,
    setDetectedNav,
    getDetectedSidebar,
    setDetectedSidebar,
    getKnownNav,
    setKnownNav,
    getNewNavNotice,
    setNewNavNotice,
    getOsDark,
    setOsDark,
    getSpotlightAck,
    setSpotlightAck,
    onSettingsChanged
  });
})();
