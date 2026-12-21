/* Timeline classification for ads, reposts, suggestions, feed mode, and media. */
(() => {
  'use strict';

  const L = globalThis.BarefeedLandmarks;
  if (!L) return;
  const SELECTORS = L.SELECTORS;

  // === SECTION: Constants & State ===

  const HOME_ROUTE_RE = /^\/(home)?$/i;
  const DM_ROUTE_RE = /^\/(messages|i\/chat)(\/|$)/i;
  const NON_SUGGESTION_ROUTE_RE = /^\/search(\/|$)|\/(followers|following|verified_followers|members|moderators|likes|retweets|reposts)(\/|$)/i;
  const AD_LABEL_RE = /^(ad|promoted|sponsored|paid partnership|ad from\s+.+|promoted by\s+.+|paid partnership with\s+.+|anuncio|promocionado|patrocinado|colaboraci[oó]n pagada|anuncio de\s+.+|promocionado por\s+.+|publicit[eé]|sponsoris[eé]|contenu sponsoris[eé]|partenariat r[eé]mun[eé]r[eé]|sponsoris[eé] par\s+.+|publicit[eé] de\s+.+|anzeige|werbung|gesponsert|bezahlte partnerschaft|gesponsert von\s+.+|anzeige von\s+.+|an[uú]ncio|promovido|parceria paga|promovido por\s+.+|an[uú]ncio de\s+.+|annuncio|sponsorizzato|contenuto sponsorizzato|partnership retribuita|sponsorizzato da\s+.+|promosso da\s+.+|advertentie|gesponsord|betaald partnerschap|gesponsord door\s+.+|プロモーション|広告|スポンサー|.+によるプロモーション|.+の広告|프로모션|광고|스폰서|.+ 프로모션|广告|推广|赞助|由.+推广|廣告|推廣|贊助|由.+推廣|विज्ञापन|प्रायोजित|प्रमोटेड|إعلان|مُروَّج|ممول|إعلان من\s+.+|reklam|tan[ıi]t[ıi]lan|sponsorlu|.+ taraf[ıi]ndan tan[ıi]t[ıi]ld[ıi]|iklan|dipromosikan|bersponsor|dipromosikan oleh\s+.+|реклама|продвигается|спонсорский|реклама от\s+.+|reklama|promowane|sponsorowane|promowane przez\s+.+)$/i;
  // Attributed ad-disclosure strings ("Ad from <domain>", "Promoted by ...")
  // that may live inside card.wrapper below an ad card without risking organic
  // link-card headlines ("Ad", "Sponsored", "From example.com").
  const AD_FROM_LABEL_RE = /^(ad from\s+.+|promoted by\s+.+|paid partnership with\s+.+|anuncio de\s+.+|promocionado por\s+.+|sponsoris[eé] par\s+.+|publicit[eé] de\s+.+|gesponsert von\s+.+|anzeige von\s+.+|promovido por\s+.+|an[uú]ncio de\s+.+|sponsorizzato da\s+.+|promosso da\s+.+|gesponsord door\s+.+|.+によるプロモーション|.+の広告|.+ 프로모션|由.+推广|由.+推廣|إعلان من\s+.+|.+ taraf[ıi]ndan tan[ıi]t[ıi]ld[ıi]|dipromosikan oleh\s+.+|реклама от\s+.+|promowane przez\s+.+)$/i;

  const PINNED_SVG_PREFIX = 'M13 21l-1 2-1-2v-5H4.5v-2.287l';
  const COMMUNITY_SVG_PREFIX = 'M7.471 21H.472l.029-1.027c.184';
  const REPOST_SVG_PREFIXES = ['M4.75 3.79', 'M4.5 3.88'];

  // xweb semantic ad signals first: rocket icon (data-icon / <use href>) and
  // tracking/paid URLs. No legacy RNW SVG path prefixes.
  // The rocket icon is only a signal outside tweet articles: X renders a
  // rocket "Promote" button in the analytics row of the user's OWN organic
  // tweets (see the analytics-upsell rules in styles.css), so a rocket
  // inside a tweet article must never mark that tweet as promoted. Tweet
  // scope uses the rocket-free signal set and keeps label/twclid detection.
  const PROMOTED_SIGNAL_SEL = 'svg[data-icon*="rocket" i], use[href*="rocket" i], a[href*="twclid="], a[href*="/paid-partnerships-policy"], a[href*="why-this-ad" i], a[href*="about_ads" i], a[href*="transparency.x.com"], a[href*="business.x.com"], a[href*="ads.x.com"]';
  const TWEET_PROMOTED_SIGNAL_SEL = 'a[href*="twclid="], a[href*="/paid-partnerships-policy"], a[href*="why-this-ad" i], a[href*="about_ads" i], a[href*="transparency.x.com"], [data-testid*="promoted" i]';
const PROMOTED_BUSINESS_LINK_SEL = 'a[href*="business.x.com"], a[href*="ads.x.com"]';
// Links inside the author's text, a link-preview card, or a quoted tweet
// are user content, so they never mark the outer post promoted.
const USER_CONTENT_LINK_EXCLUDE_SEL = 'div.letterforms-chirp, [data-testid="tweetText"], [data-testid="card.wrapper"], [data-slot="embedded-tweet-frame"]';
  const UPGRADE_CELL_SEL = 'a[href*="/i/premium"], a[href*="/i/verified"]';
  const ANALYTICS_CELL_SEL = 'a[href*="/quick_promote"], a[href*="/i/account_analytics"]';
  const CREATOR_SUB_SEL = '[data-testid="superFollowsUpsell"], [data-testid$="-subscribe"], a[href*="/creator-subscriptions"]';
  const ANALYTICS_BOX_EXCLUDE_SEL = '[role="group"], div.letterforms-chirp, [data-testid="tweetText"], a[href*="/analytics"], [data-testid="User-Name"]';
  const METRIC_LINK_SEL = 'a[href$="/following"], a[href$="/followers"], a[href$="/verified_followers"]';

  let getSettings = () => ({ enabled: false });

  // FeedMode visit state (owned here; content.js forwards tab clicks,
  // route changes, and feedMode setting changes).
  let manualForYouSelected = false;
  let autoSwitchedThisVisit = false;
  let followingOnlyBounced = false;
  let autoSwitchClickAttempts = 0;
  let followingClickAttempts = 0;
  let feedSwitchClearTimer = 0;
  let lastSkippedProfilePath = '';

  const promotedCellCache = new WeakMap();
  const repostTweetCache = new WeakMap();
  const adRecheckScheduled = new WeakMap();
  const pendingAdRechecks1 = new Set();
  const pendingAdRechecks2 = new Set();
  let adRecheckTimer1 = 0;
  let adRecheckTimer2 = 0;
  const MAX_HIDDEN_ID_CACHE = 400;
  const VIRTUALIZER_SYNC_EVENT = 'bf:sync-virtualizer-rows';
  const hiddenRepostIds = new Set();
  const hiddenPromotedIds = new Set();

  function notifyVirtualizerSync() {
    try {
      if (typeof Event !== 'function') return;
      document.dispatchEvent(new Event(VIRTUALIZER_SYNC_EVENT));
    } catch {}
  }

  function rememberHiddenId(cache, key) {
    if (!key) return;
    if (cache.has(key)) cache.delete(key);
    cache.add(key);
    if (cache.size > MAX_HIDDEN_ID_CACHE) {
      const oldest = cache.values().next().value;
      cache.delete(oldest);
    }
  }

  function hasRememberedId(cache, key) {
    if (!key || !cache.has(key)) return false;
    cache.delete(key);
    cache.add(key);
    return true;
  }

  function extractCellStatusId(cell) {
    if (!cell || typeof cell.querySelectorAll !== 'function') return '';
    const navHref = cell.getAttribute('data-href') || cell.querySelector('[data-navigation-stop][data-href]')?.getAttribute('data-href') || '';
    const navMatch = /\/status\/(\d+)/.exec(navHref);
    if (navMatch) return navMatch[1];
    for (const link of cell.querySelectorAll('a[href*="/status/"]')) {
      if (link.closest('[data-slot="embedded-tweet-frame"]')) continue;
      const m = /\/status\/(\d+)/.exec(link.getAttribute('href') || '');
      if (m) return m[1];
    }
    return '';
  }

  function getPromotedAuthorKey(cell) {
    const userName = (cell?.querySelector('[data-testid="User-Name"]')?.textContent || '').replace(/\s+/g, ' ').trim();
    if (userName) return userName.slice(0, 48);
    if (!cell || typeof cell.querySelectorAll !== 'function') return '';
    for (const link of cell.querySelectorAll('a[href^="/"]')) {
      if (link.closest(USER_CONTENT_LINK_EXCLUDE_SEL)) continue;
      const href = link.getAttribute('href') || '';
      if (L.isProfilePath(href)) return href.toLowerCase();
    }
    return '';
  }

  function getPromotedCacheKey(cell) {
    const statusId = extractCellStatusId(cell);
    if (statusId) return `status:${statusId}`;
    const user = getPromotedAuthorKey(cell);
    if (!user) return '';
    let body = (cell?.querySelector(SELECTORS.tweetText)?.textContent || '').replace(/\s+/g, ' ').trim();
    if (body.length < 16) {
      for (const el of cell.querySelectorAll('[dir="auto"], [data-testid="card.wrapper"]')) {
        if (el.closest('[data-slot="embedded-tweet-frame"], [role="group"], [data-testid="User-Name"]')) continue;
        const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (txt.length >= 16) {
          body = txt;
          break;
        }
      }
    }
    if (body.length >= 16) return `fp:${user}|${body.slice(0, 64)}`;
    return '';
  }

  function init(deps = {}) {
    if (typeof deps.getSettings === 'function') getSettings = deps.getSettings;
  }

  function setManualForYouSelected(value) {
    manualForYouSelected = Boolean(value);
  }

  function resetAutoSwitch() {
    autoSwitchedThisVisit = false;
    followingOnlyBounced = false;
    autoSwitchClickAttempts = 0;
    followingClickAttempts = 0;
    // A feedMode change is a fresh user choice: forget any earlier manual
    // For You peek so the new mode can auto-switch on this visit.
    manualForYouSelected = false;
  }

  function handleRouteChange(prevPathname) {
    lastSkippedProfilePath = '';
    if (prevPathname && !HOME_ROUTE_RE.test(prevPathname) && HOME_ROUTE_RE.test(location.pathname)) {
      autoSwitchedThisVisit = false;
      followingOnlyBounced = false;
      autoSwitchClickAttempts = 0;
      followingClickAttempts = 0;
      // Returning Home fresh: a manual For You peek on a previous visit
      // must not disable auto-Following for this visit.
      manualForYouSelected = false;
    }
  }

  // === SECTION: Cleanup helpers (instant OFF undo) ===

  function clearHiddenByType(types) {
    const set = types instanceof Set ? types : new Set(types);
    if (set.has('repost')) hiddenRepostIds.clear();
    if (set.has('promoted')) hiddenPromotedIds.clear();
    let clearedDom = false;
    for (const el of document.querySelectorAll('[data-bf-hidden]')) {
      if (set.has(el.dataset.bfHidden)) {
        delete el.dataset.bfHidden;
        delete el.dataset.bfSugEnd;
        delete el.dataset.bfRepostOpen;
        delete el.dataset.bfDiscoverMode;
        clearedDom = true;
      }
    }
    if (clearedDom || set.has('promoted')) notifyVirtualizerSync();
    if (set.has('promoted')) {
      pendingAdRechecks1.clear();
      pendingAdRechecks2.clear();
      if (adRecheckTimer1) { clearTimeout(adRecheckTimer1); adRecheckTimer1 = 0; }
      if (adRecheckTimer2) { clearTimeout(adRecheckTimer2); adRecheckTimer2 = 0; }
    }
  }

  function clearSensitiveStamps() {
    for (const el of document.querySelectorAll('[data-bf-unblur="true"], [data-bf-sensitive-overlay="true"]')) {
      el.removeAttribute('data-bf-unblur');
      el.removeAttribute('data-bf-sensitive-overlay');
    }
  }

  function clearMetricCounts() {
    for (const el of document.querySelectorAll('[data-bf-metric-count="true"]')) {
      el.removeAttribute('data-bf-metric-count');
    }
  }

  // Virtualized lists recycle rows, so DOM order is not visual order.
  // Indexed rows are sorted by Number(dataset.index); non-indexed rows
  // keep their DOM slots (stable fallback for heterogeneous cells).
  function sortCellsVisualOrder(cells) {
    const isIndexed = (cell) => {
      const raw = cell?.dataset?.index;
      return raw !== undefined && raw !== '' && Number.isFinite(Number(raw));
    };
    const indexed = cells.filter(isIndexed);
    if (indexed.length < 2) return cells;
    const sorted = [...indexed].sort((a, b) => Number(a.dataset.index) - Number(b.dataset.index));
    let k = 0;
    return cells.map((cell) => (isIndexed(cell) ? sorted[k++] : cell));
  }

  // === SECTION: Ad / Promoted Detection ===

  // Ad disclosure labels can be split across spans (`<span>A</span><span>d</span>`),
  // so also test the normalized concatenated text of small containers up to
  // 2 levels above each candidate. Containers holding tweet text, user
  // names, action bars, cards, or media are never treated as labels.
  const AD_LABEL_HARD_EXCLUDE_SEL = 'div.letterforms-chirp, [data-testid="tweetText"], [data-testid="User-Name"], [role="group"], [data-testid="card.wrapper"], [data-slot="embedded-tweet-frame"], video, [data-testid="videoPlayer"]';
  const CARD_ATTR_EXCLUDE_SEL = 'h1, h2, h3, [role="heading"], div.letterforms-chirp, [data-testid="tweetText"], [data-slot="embedded-tweet-frame"], [role="group"], [data-testid="User-Name"]';

  function hasAdLabelText(root, selector, excludeSel, requireLinkOrSvg, labelRe = AD_LABEL_RE, hardExcludeSel = AD_LABEL_HARD_EXCLUDE_SEL) {
    if (!root || typeof root.querySelectorAll !== 'function') return false;
    const seen = new Set();
    const stopAt = root.parentElement;
    for (const el of root.querySelectorAll(selector)) {
      let container = el;
      for (let depth = 0; depth <= 2 && container && container !== stopAt; depth++) {
        if (!seen.has(container)) {
          seen.add(container);
          if (excludeSel && container.closest(excludeSel)) {
            // Inside excluded chrome (tweet text, names, action bar): skip.
          } else if (hardExcludeSel && container.querySelector(hardExcludeSel)) {
            // Container wraps real post content: skip.
          } else if (container.querySelector('img, video')) {
            // Disclosure row with avatar/media belongs to a deeper check;
            // the smallest matching container already had its chance.
          } else {
            const txt = (container.textContent || '').replace(/\s+/g, ' ').trim();
            if (txt.length > 0 && txt.length <= 80 && labelRe.test(txt)) {
              if (!requireLinkOrSvg || container.tagName === 'A' || el.tagName === 'A' || container.querySelector('svg, a[href]')) {
                return true;
              }
            }
          }
        }
        container = container.parentElement;
      }
    }
    return false;
  }

  function syncPromotedHidden(target, isPromoted) {
    if (target.dataset.bfHidden && target.dataset.bfHidden !== 'promoted') return false;
    if (isPromoted) {
      if (target.dataset.bfHidden !== 'promoted') {
        target.dataset.bfHidden = 'promoted';
        return true;
      }
      return false;
    }
    if (target.dataset.bfHidden === 'promoted') {
      delete target.dataset.bfHidden;
      return true;
    }
    return false;
  }

  // xweb sometimes injects the ad label / twclid link a beat after mount,
  // without changing tag counts. Coalesced deferred re-checks (~60ms and
  // ~350ms) per newly inspected cell force a fresh computation past the cache
  // using two shared timers instead of two setTimeouts per tweet.
  function clearAdRecheck(cell) {
    pendingAdRechecks1.delete(cell);
    pendingAdRechecks2.delete(cell);
    adRecheckScheduled.delete(cell);
  }

  function flushAdRechecks(queue, isFirstWave) {
    const active = getSettings();
    if (!active.enabled || !active.hidePromotedPosts) {
      queue.clear();
      return;
    }
    const items = Array.from(queue);
    queue.clear();
    let changed = false;
    for (const cell of items) {
      if (!cell?.isConnected) {
        adRecheckScheduled.delete(cell);
        continue;
      }
      const sig = cell.dataset.bfCellSig || '';
      const promoted = isPromotedCell(cell, sig, true);
      if (syncPromotedHidden(cell, promoted)) changed = true;
      if (isFirstWave && !promoted) {
        pendingAdRechecks2.add(cell);
      } else {
        adRecheckScheduled.set(cell, 2);
      }
    }
    if (changed) notifyVirtualizerSync();
    if (isFirstWave && pendingAdRechecks2.size > 0 && !adRecheckTimer2) {
      adRecheckTimer2 = setTimeout(() => {
        adRecheckTimer2 = 0;
        flushAdRechecks(pendingAdRechecks2, false);
      }, 290);
    }
  }

  function scheduleAdRecheck(cell) {
    if (!cell || adRecheckScheduled.has(cell)) return;
    adRecheckScheduled.set(cell, 1);
    pendingAdRechecks1.add(cell);
    if (!adRecheckTimer1) {
      adRecheckTimer1 = setTimeout(() => {
        adRecheckTimer1 = 0;
        flushAdRechecks(pendingAdRechecks1, true);
      }, 60);
    }
  }

  // Inner stamps live on descendants, not the cell, so cell-signature cleanup
  // misses them. Sweep descendants on cell recycle so a new tweet never inherits
  // stale analytics, Grok, or expanded marks. Runs only on cell-signature change.
  function sweepInnerStamps(cell) {
    for (const el of cell.querySelectorAll('[data-bf-hidden="analytics-upsell"], [data-bf-post-grok], [data-bf-auto-expanded]')) {
      delete el.dataset.bfHidden;
      delete el.dataset.bfPostGrok;
      delete el.dataset.bfAutoExpanded;
    }
  }

  function tagTweetAnalyticsUpsells(tweet, needAnalyticsUpsell) {
    if (!needAnalyticsUpsell || !tweet) return;
    for (const link of tweet.querySelectorAll('a[href*="/i/account_analytics"], a[href*="/quick_promote"], a[href*="/i/premium"]')) {
      if (link.closest('article') !== tweet) continue;
      if (link.closest('div.letterforms-chirp, [data-testid="tweetText"], [data-testid="card.wrapper"], [data-testid="User-Name"], [data-slot="embedded-tweet-frame"]')) continue;
      const isPremiumLink = (link.getAttribute('href') || '').includes('/i/premium');
      const isStyledButtonSibling = Boolean(link.closest('div[style] > button ~ div'));
      if (isPremiumLink && !isStyledButtonSibling) {
        const directWrap = link.closest('div');
        if (!directWrap || directWrap.querySelector(ANALYTICS_BOX_EXCLUDE_SEL)) continue;
      }
      let box = null;
      let cur = link.parentElement;
      while (cur && cur !== tweet) {
        if (cur.matches('div.letterforms-chirp, [data-testid="tweetText"], [data-testid="card.wrapper"]')) {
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

  function isPromotedCell(cell, sig = '', force = false) {
    const promoSig = `${sig}|${cell.getElementsByTagName('*').length}|${(cell.textContent || '').length}`;
    if (!force) {
      const cached = promotedCellCache.get(cell);
      if (cached && cached.sig === promoSig) return cached.result;
    }

    const promoKey = hiddenPromotedIds.size > 0 ? getPromotedCacheKey(cell) : '';
    if (promoKey && hasRememberedId(hiddenPromotedIds, promoKey)) return true;

    const result = computeIsPromotedCell(cell);
    promotedCellCache.set(cell, { sig: promoSig, result });
    if (result) rememberHiddenId(hiddenPromotedIds, promoKey || getPromotedCacheKey(cell));
    return result;
  }

  function isPromotedConversation(conv) {
    const promoSig = `conv|${conv.getElementsByTagName('a').length}|${conv.getElementsByTagName('svg').length}`;
    const cached = promotedCellCache.get(conv);
    if (cached && cached.sig === promoSig) return cached.result;

    // Strict structural ad signals only. Never run text regex on DM preview text or sender names.
    const result = Boolean(conv.querySelector(`[data-testid="placementTracking"], [data-testid*="promoted" i], ${PROMOTED_SIGNAL_SEL}`));
    promotedCellCache.set(conv, { sig: promoSig, result });
    return result;
  }

  function computeIsPromotedCell(cell) {
    const ptWrap = cell.querySelector(SELECTORS.placementTracking);
    if (ptWrap && ptWrap.querySelector('article') && !ptWrap.querySelector('video, [data-testid="videoPlayer"]')) return true;

    const tweet = cell.querySelector(SELECTORS.tweet) || (cell.matches('article') ? cell : null);
    const trend = !tweet ? cell.querySelector(SELECTORS.trend) : null;
    const userCell = !tweet && !trend ? cell.querySelector(SELECTORS.userCell) : null;
    const notif = !tweet && !trend && !userCell ? cell.querySelector(SELECTORS.notification) : null;
    const scope = tweet || trend || userCell || notif;

    // Non-tweet / non-trend / non-userCell row (Explore Spotlight, notification
    // cell, or comment-section / modal ad card without <article>)
    if (!scope) {
      for (const sigEl of cell.querySelectorAll(`${PROMOTED_SIGNAL_SEL}, [data-testid*="promoted" i]`)) {
        if (!sigEl.closest(USER_CONTENT_LINK_EXCLUDE_SEL)) return true;
      }
      const pt = cell.querySelector(SELECTORS.placementTracking);
      if (pt && !pt.querySelector('video, [data-testid="videoPlayer"]')) return true;
      const nonTweetExcl = 'h1, h2, h3, [role="heading"], div.letterforms-chirp, [data-testid="tweetText"], [data-testid="User-Name"], [role="group"], [data-testid="card.wrapper"], [data-slot="embedded-tweet-frame"]';
      if (hasAdLabelText(cell, 'a, span, div, p', nonTweetExcl, false, AD_FROM_LABEL_RE)) return true;
      return hasAdLabelText(cell, 'a, span, div, p', `${nonTweetExcl}, [dir="auto"]`, true);
    }

    // Strict UserCell detection: require an explicit promoted/ad indicator so normal accounts are never hidden
    if (userCell && !tweet && !trend) {
      if (userCell.querySelector(`${SELECTORS.placementTracking}, [data-testid*="promoted" i], ${PROMOTED_SIGNAL_SEL}`)) return true;
      return hasAdLabelText(userCell, 'span, div', '[data-testid="User-Name"], a[href], [dir="auto"]', true);
    }

    // Fast targeted checks for tweet / trend / notification ad disclosures before scanning leaf text nodes.
    // Tweet scope excludes the rocket icon (own-tweet Promote button, see above).
    if (tweet) {
      for (const link of scope.querySelectorAll(`${TWEET_PROMOTED_SIGNAL_SEL}, ${PROMOTED_BUSINESS_LINK_SEL}`)) {
        if (!link.closest(USER_CONTENT_LINK_EXCLUDE_SEL)) return true;
      }
      // Card-footer ad disclosures ("Ad from domain.com") sometimes live inside
      // card.wrapper; check only explicit attributed labels outside card titles.
      for (const card of scope.querySelectorAll('[data-testid="card.wrapper"]')) {
        if (card.closest('[data-slot="embedded-tweet-frame"]')) continue;
        if (hasAdLabelText(card, 'a, span, div, p', CARD_ATTR_EXCLUDE_SEL, false, AD_FROM_LABEL_RE, `${CARD_ATTR_EXCLUDE_SEL}, video, [data-testid="videoPlayer"]`)) {
          return true;
        }
      }
    } else if (scope.querySelector(PROMOTED_SIGNAL_SEL)) return true;
    if (notif) {
      const pt = notif.querySelector(SELECTORS.placementTracking);
      if (pt && !pt.querySelector('video, [data-testid="videoPlayer"]')) return true;
    }

    const excludeSel = `div.letterforms-chirp, [data-testid="tweetText"], [data-testid="User-Name"], [role="group"], [data-testid="card.wrapper"], [data-slot="embedded-tweet-frame"], video, [data-testid="videoPlayer"]${notif ? ', [dir="auto"]' : ''}`;

    // The author link + "···" button pair exists on every organic tweet,
    // so it is never an ad signal on its own. Only a matched disclosure label counts.
    if (hasAdLabelText(scope, 'a, span, div, p', excludeSel, false)) return true;
    if (tweet && cell !== tweet) {
      return hasAdLabelText(cell, 'a, span, div, p', `${excludeSel}, article`, false);
    }
    return false;
  }

  // === SECTION: Repost Detection ===

  function getSvgIconName(svg) {
    if (!svg) return '';
    const use = svg.querySelector('use');
    return (svg.getAttribute('data-icon') || use?.getAttribute('href') || use?.getAttribute('xlink:href') || '').toLowerCase();
  }

  // Repost, pinned, and community icons live in the tweet's top social-context
  // header; never grab the first <svg> anywhere in the article, or action-bar
  // icons win. Fall back to the first non-action svg before User-Name.
  function getSocialContextSvg(tweet) {
    const ctx = tweet.querySelector(SELECTORS.socialContext);
    if (ctx) return ctx.querySelector('svg');
    const userName = tweet.querySelector('[data-testid="User-Name"]');
    for (const svg of tweet.querySelectorAll('svg')) {
      if (svg.closest('[role="group"], [data-testid="card.wrapper"], [data-slot="embedded-tweet-frame"], [data-testid^="UserAvatar-Container"]')) continue;
      // 4 = DOCUMENT_POSITION_FOLLOWING: svg sits after the name row, so it
      // belongs to the body/action bar, not the top header. Later svgs too.
      if (userName && (userName.compareDocumentPosition(svg) & 4)) break;
      return svg;
    }
    return null;
  }

  function isRepostTweet(tweet) {
    const ctxSvg = getSocialContextSvg(tweet);
    const ctxIcon = getSvgIconName(ctxSvg);
    // Path-only icons (repost/pinned) share an empty icon name, so hash the
    // path itself: a recycled row switching pinned<->repost must not reuse
    // the previous tweet's cached verdict.
    const pathD = ctxSvg?.querySelector('path')?.getAttribute('d') || '';
    let pathHash = 0;
    for (let i = 0; i < pathD.length; i++) pathHash = ((pathHash << 5) - pathHash + pathD.charCodeAt(i)) | 0;
    const sig = `${tweet.getElementsByTagName('svg').length}|${ctxIcon}|${pathD.length}:${pathHash}`;
    const cached = repostTweetCache.get(tweet);
    if (cached && cached.sig === sig) return cached.result;

    const result = computeIsRepostTweet(tweet);
    repostTweetCache.set(tweet, { sig, result });
    return result;
  }

  function computeIsRepostTweet(tweet) {
    const svg = getSocialContextSvg(tweet);
    if (!svg) return false;
    const icon = getSvgIconName(svg);
    if (icon === 'icon-pin-fill' || icon === '#icon-pin-fill' || icon === 'icon-communities-fill' || icon === '#icon-communities-fill') {
      return false;
    }
    if (icon === 'icon-repost-fill' || icon === '#icon-repost-fill' || icon === 'icon-repost' || icon === '#icon-repost') return true;

    const svgPath = svg.querySelector('path')?.getAttribute('d') || '';
    if (svgPath.startsWith(PINNED_SVG_PREFIX) || svgPath.startsWith(COMMUNITY_SVG_PREFIX)) return false;
    return REPOST_SVG_PREFIXES.some((prefix) => svgPath.startsWith(prefix));
  }

  function isConnectorLine(el) {
    if (!el || el.tagName !== 'DIV' || el.childElementCount !== 0 || el.textContent?.trim()) return false;
    return (
      el.style?.width === '2px' ||
      el.classList?.contains('w-0.5') ||
      el.classList?.contains('w-[2px]')
    );
  }

  // Structure-agnostic reply check anchored to the avatar container: look
  // for a vertical connector line in the avatar column (preceding siblings
  // while walking up at most 4 levels, plus preceding leaves inside the
  // avatar column). Caller only asks this when the immediately preceding
  // visual cell was a hidden repost.
  function isReplyToPreviousTweet(tweet) {
    const avatar = tweet.querySelector('[data-testid^="UserAvatar-Container"], img[src*="profile_images"]');
    if (!avatar) return false;

    let node = avatar;
    for (let depth = 0; depth < 4 && node && node !== tweet; depth++) {
      let sib = node.previousElementSibling;
      while (sib) {
        if (isConnectorLine(sib)) return true;
        sib = sib.previousElementSibling;
      }
      node = node.parentElement;
    }

    const column = avatar.parentElement;
    if (column) {
      for (const el of column.querySelectorAll('div')) {
        if (el.contains(avatar)) continue;
        if (!isConnectorLine(el)) continue;
        // Connector must sit before the avatar (document order).
        if (el.compareDocumentPosition(avatar) & 4) return true;
      }
    }
    return false;
  }

  // End condition for Discover and More-from-author runs: a separator-only cell
  // or a real thread reply (avatar connector line) means the thread resumes
  // below the block, so never hide it as part of Discover More.
  function isDiscoverEndCell(cell) {
    const tweet = cell.querySelector(SELECTORS.tweet);
    if (tweet) return isReplyToPreviousTweet(tweet);
    return Boolean(cell.querySelector('[role="separator"]')) && !(cell.textContent || '').trim();
  }

  // === SECTION: Feed Mode (For You / Following) ===

  function findFeedTabs() {
    const primary = document.querySelector(SELECTORS.primaryCol);
    if (!primary) return { forYouTab: null, followingTab: null };
    const primaryTablist = primary.querySelector('[role="tablist"]');
    const tabs = primaryTablist ? Array.from(primaryTablist.querySelectorAll('[role="tab"]')) : [];
    // Identify tabs by the xweb pinned-timeline attribute only. Index-based
    // guessing breaks with the "Sort by" menu or extra pinned tabs.
    return {
      forYouTab: tabs.find((t) => t.getAttribute('data-pinned-timeline') === 'for-you') || null,
      followingTab: tabs.find((t) => t.getAttribute('data-pinned-timeline') === 'following') || null
    };
  }

  // Barefeed-initiated tab clicks (auto-Following, Following-only bounce,
  // restore to For You) must land instantly: while the incoming feed
  // loads, X marks the timeline panel wrapper aria-busy="true" and its
  // styling dims a busy panel to 50% opacity, so the old feed sits greyed
  // and frozen (~0.5s, measured in screen recordings and live DOM
  // inspection) and then snaps to the new panel. Flag the root around
  // our click so styles.css forces the busy wrapper back to full opacity
  // with no transitions until the swap has had time to land; manual tab
  // taps keep X's native behavior. Only the busy dim is suppressed:
  // the tab-underline slide and panel reveal stay intact so the switch
  // animates like a manual tap instead of cutting hard (compared frame
  // by frame in manual-vs-extension screen recordings). The flag lasts
  // a fixed window (refreshed by retry clicks) and always self-cleans.
  function clearFeedSwitchingFlag() {
    if (feedSwitchClearTimer) {
      clearTimeout(feedSwitchClearTimer);
      feedSwitchClearTimer = 0;
    }
    delete document.documentElement?.dataset?.bfFeedSwitching;
  }

  function clickFeedTab(tab) {
    const root = document.documentElement;
    root.dataset.bfFeedSwitching = 'true';
    if (feedSwitchClearTimer) clearTimeout(feedSwitchClearTimer);
    feedSwitchClearTimer = setTimeout(() => {
      feedSwitchClearTimer = 0;
      delete root.dataset.bfFeedSwitching;
    }, 2000);
    tab.click();
  }

  function maybeSwitchToFollowing() {
    const active = getSettings();
    if (!active.enabled || !HOME_ROUTE_RE.test(location.pathname)) return;

    const { forYouTab, followingTab } = findFeedTabs();

    const isFollowingOnly = active.feedMode === 'following-only';
    if (isFollowingOnly) {
      // Only bounce off For You while it is actually selected, so users on
      // a pinned List/Community tab are never yanked into Following.
      // Cap attempts per episode (same 3 as auto mode): if X ignores the
      // click, later ticks must not click forever. Attempts reset as soon
      // as For You is no longer selected (switch landed or user moved).
      if (
        forYouTab &&
        forYouTab.getAttribute('aria-selected') === 'true' &&
        followingTab &&
        followingTab.getAttribute('aria-selected') !== 'true'
      ) {
        if (followingClickAttempts < 3) {
          followingClickAttempts += 1;
          followingOnlyBounced = true;
          clickFeedTab(followingTab);
        }
      } else {
        followingClickAttempts = 0;
      }
      return;
    }

    if (active.feedMode === 'auto-following' && !manualForYouSelected && !autoSwitchedThisVisit && followingTab) {
      // Latch only after aria-selected confirms the switch: an ignored click
      // retries on later ticks (capped) instead of disabling auto-Following.
      // The click handler setting manualForYouSelected still wins on a manual tap.
      if (followingTab.getAttribute('aria-selected') === 'true') {
        autoSwitchedThisVisit = true;
      } else if (autoSwitchClickAttempts < 3) {
        autoSwitchClickAttempts += 1;
        clickFeedTab(followingTab);
      }
    }
  }

  // OFF undo for the auto clicks above: switch back to For You only when
  // Barefeed caused the Following selection this visit and the user has
  // not since picked a tab themselves. Called by content.js when feedMode
  // returns to 'default' or Barefeed is paused; never during mode preview.
  function restoreAutoSwitchedTab() {
    if (!autoSwitchedThisVisit && !followingOnlyBounced) return;
    if (!HOME_ROUTE_RE.test(location.pathname)) return;
    const { forYouTab, followingTab } = findFeedTabs();
    if (!forYouTab || !followingTab) return;
    const ownsSwitch = !manualForYouSelected &&
      followingTab.getAttribute('aria-selected') === 'true' &&
      forYouTab.getAttribute('aria-selected') !== 'true';
    autoSwitchedThisVisit = false;
    followingOnlyBounced = false;
    autoSwitchClickAttempts = 0;
    followingClickAttempts = 0;
    if (!ownsSwitch) return;
    clickFeedTab(forYouTab);
    // Our own click fires the document handler that records a manual pick;
    // clear it so re-enabling later this visit can auto-switch again.
    manualForYouSelected = false;
  }

  // === SECTION: Sensitive Profile Gate (xweb only) ===

  function maybeSkipSensitiveProfileGate() {
    const active = getSettings();
    if (!active.enabled || !active.autoShowSensitiveMedia) return;
    if (L.getRouteName(location.pathname) !== 'profile') return;
    if (lastSkippedProfilePath === location.pathname) return;

    const primary = document.querySelector(SELECTORS.primaryCol);
    if (!primary || primary.querySelector(SELECTORS.tweet)) return;
    if (primary.querySelector('[data-testid$="-unblock"]')) return;

    // Sensitive profile gate: require profile stats + a warning icon + a
    // single non-header/non-follow button before skipping (never guess).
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
      // Stamp the pathname, not a permanent '1': X recycles button nodes
      // across profiles, and a stale '1' would block the skip forever.
      if (btns.length !== 1 || btns[0].dataset.bfAutoSkipped === location.pathname) continue;
      btns[0].dataset.bfAutoSkipped = location.pathname;
      lastSkippedProfilePath = location.pathname;
      btns[0].click();
      return;
    }
  }

  // === SECTION: Post Grok Tagging & Auto-Expand ===

  function tagCellGrokAndExpand(cell, needPostGrok, needAutoExpand) {
    if (needPostGrok) {
      // Article Grok controls are hidden in pure CSS; only stamp non-article
      // Grok elements inside li[data-index] without running :has() in JS.
      for (const node of cell.querySelectorAll('svg[data-icon*="grok" i], use[href*="grok" i], [data-testid*="grok" i]')) {
        if (node.closest('article')) continue;
        const el = node.matches('[data-testid*="grok" i]') ? node : node.closest('button');
        if (el && cell.contains(el) && el.dataset.bfPostGrok !== 'true') el.dataset.bfPostGrok = 'true';
      }
    }
    if (needAutoExpand) {
      let showMore = cell.querySelector(SELECTORS.showMoreBtn);
      if (!showMore) {
        const tweet = cell.querySelector(SELECTORS.tweet);
        const textBox = tweet?.querySelector(SELECTORS.tweetText);
        if (textBox) {
          const buttons = Array.from(textBox.querySelectorAll('button')).filter((btn) =>
            !btn.hasAttribute('aria-haspopup') &&
            !btn.querySelector('svg') &&
            !btn.closest('a, [role="group"], [data-slot="embedded-tweet-frame"], [data-testid="card.wrapper"]')
          );
          const candidate = buttons.length ? buttons[buttons.length - 1] : null;
          // Click only when the button sits at the end of the truncated text
          // block, never inline chips or translate buttons.
          const lastEl = textBox.lastElementChild;
          if (candidate && lastEl && (lastEl === candidate || lastEl.contains(candidate))) {
            showMore = candidate;
          }
        }
      }
      if (showMore && !showMore.dataset.bfAutoExpanded) {
        showMore.dataset.bfAutoExpanded = '1';
        showMore.click();
      }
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

  // === SECTION: Sensitive Media (xweb-native) ===

  // Returns 'filter' (blurred element), 'backdrop' (backdrop-filter cover),
  // or ''. Checks cheap inline style first, then computed style as fallback.
  // Reads run in collect phase; writes happen later to prevent layout thrash.
  function blurKindOf(el) {
    const inline = el.getAttribute('style') || '';
    if (/blur\(/i.test(inline)) return 'filter';
    try {
      const cs = getComputedStyle(el);
      if (/blur\(/i.test(cs.filter || '')) return 'filter';
      if (/blur\(/i.test(cs.backdropFilter || '')) return 'backdrop';
    } catch {}
    return '';
  }

  function tagSensitiveMediaInScope(roots) {
    const articleSet = new Set();
    for (const root of roots || []) {
      if (!root) continue;
      if (root.matches?.('article')) articleSet.add(root);
      if (typeof root.querySelectorAll === 'function') {
        for (const article of root.querySelectorAll('article')) articleSet.add(article);
      }
    }
    if (!articleSet.size) return;

    // READ phase: plan stamps per article without writing attributes.
    const plans = [];
    for (const article of articleSet) {
      const unblur = [];
      const overlays = new Set();
      for (const el of article.querySelectorAll('img, video, [style*="blur("], [style*="backdrop"]')) {
        if (el.tagName === 'IMG' && /\/(profile_images|emoji)\//.test(el.getAttribute('src') || '')) continue;
        const kind = blurKindOf(el);
        if (!kind) continue;
        const isMedia = el.tagName === 'IMG' || el.tagName === 'VIDEO';
        if (kind === 'backdrop' && !isMedia) {
          overlays.add(el);
          continue;
        }
        if (isMedia) {
          unblur.push(el);
          // Sibling blur-cover overlay sitting over the blurred media.
          const parent = el.parentElement;
          if (parent) {
            for (const sib of parent.children) {
              if (sib === el || sib.tagName === 'IMG' || sib.tagName === 'VIDEO') continue;
              if (blurKindOf(sib) === 'backdrop') overlays.add(sib);
            }
          }
          continue;
        }
        // Container blurred via `filter` wraps the media: unblur the
        // container itself (filter:none reveals the whole subtree).
        // A blur element with no media inside is a standalone cover.
        if (el.querySelector('img, video')) unblur.push(el);
        else overlays.add(el);
      }
      plans.push({ article, unblur, overlays: [...overlays] });
    }

    // WRITE phase: diff stamps so steady-state ticks avoid attribute churn.
    for (const plan of plans) {
      const unblurSet = new Set(plan.unblur);
      const overlaySet = new Set(plan.overlays);
      for (const old of plan.article.querySelectorAll('[data-bf-unblur="true"], [data-bf-sensitive-overlay="true"]')) {
        if (old.hasAttribute('data-bf-unblur') && !unblurSet.has(old)) {
          old.removeAttribute('data-bf-unblur');
        }
        if (old.hasAttribute('data-bf-sensitive-overlay') && (!overlaySet.has(old) || unblurSet.has(old))) {
          old.removeAttribute('data-bf-sensitive-overlay');
        }
      }
      for (const el of unblurSet) {
        if (el.getAttribute('data-bf-unblur') !== 'true') el.setAttribute('data-bf-unblur', 'true');
      }
      for (const el of overlaySet) {
        if (!unblurSet.has(el) && el.getAttribute('data-bf-sensitive-overlay') !== 'true') {
          el.setAttribute('data-bf-sensitive-overlay', 'true');
        }
      }
    }
  }

  // === SECTION: Follower Counts (depth-independent tagging) ===

  // Stamp the numeric span inside /following, /followers, and
  // /verified_followers links so CSS never needs fragile child-depth
  // selectors. New markup depth just works; styles.css hides the stamp.
  function tagFollowerMetricCounts(changedCells = null, includePortals = true) {
    const roots = new Set();
    if (Array.isArray(changedCells)) {
      // Incremental tick: scan changed cells plus the profile header's metric
      // row on profile routes (stops at the first metric link above the feed).
      for (const cell of changedCells) {
        if (cell?.isConnected) roots.add(cell);
      }
      if (L.getRouteName(location.pathname) === 'profile') {
        const main = document.querySelector(SELECTORS.primaryCol);
        const firstMetric = main?.querySelector(METRIC_LINK_SEL);
        if (firstMetric && !firstMetric.closest('ul')) {
          const headerRow = firstMetric.parentElement?.parentElement || firstMetric.parentElement;
          if (headerRow) roots.add(headerRow);
        }
      }
    } else {
      const main = document.querySelector(SELECTORS.primaryCol);
      if (main) roots.add(main);
    }
    // Portals/#layers hold profile hover cards; scan only on full ticks or
    // when portal/menu mutations occurred to skip work during timeline scroll.
    if (includePortals) {
      const layers = document.getElementById('layers');
      if (layers) roots.add(layers);
      for (const portal of document.querySelectorAll('[data-base-ui-portal]')) roots.add(portal);
    }

    const links = new Set();
    for (const root of roots) {
      for (const link of root.querySelectorAll(METRIC_LINK_SEL)) links.add(link);
    }

    for (const link of links) {
      let target = null;
      for (const span of link.querySelectorAll('span')) {
        const txt = (span.textContent || '').trim();
        if (!txt || txt.length > 16 || !/\d/.test(txt)) continue;
        const ownText = Array.from(span.childNodes)
          .filter((n) => n.nodeType === 3)
          .map((n) => n.textContent || '')
          .join('')
          .trim();
        if (span.childElementCount === 0 || /\d/.test(ownText)) {
          target = span;
          break;
        }
      }
      for (const old of link.querySelectorAll('[data-bf-metric-count="true"]')) {
        if (old !== target) old.removeAttribute('data-bf-metric-count');
      }
      if (target && target.getAttribute('data-bf-metric-count') !== 'true') {
        target.setAttribute('data-bf-metric-count', 'true');
      }
    }
  }

  // === SECTION: Timeline Classification ===

  function classifyTimelineCells(changedCells = null, checkDm = true, includePortals = !Array.isArray(changedCells), isEarlyStamp = false) {
    const active = getSettings();
    if (!active.enabled) return;

    const activeRoute = document.documentElement?.getAttribute('data-bf-route') || L.getRouteName(location.pathname);
    const needPromoted = active.hidePromotedPosts;
    const needSuggestions = active.hideTopicsToFollow;
    const needDiscover = active.hideDiscoverMore && activeRoute === 'status';
    const needPostGrok = active.hidePostGrok;
    const needReposts = active.hideHomeReposts && activeRoute === 'home';
    const needAutoExpand = active.autoExpandPosts;
    const needUpgrade = active.hideUpgradeNags || active.hideVerifiedNags;
    const needAnalyticsUpsell = active.hideUpgradeNags || active.hideAnalyticsUpsells;
    const needCreatorSub = active.hideUpgradeNags || active.hideCreatorSubs;
    const needInlineComposer = active.hideInlineComposer && activeRoute === 'home';
    const needSensitive = active.autoShowSensitiveMedia;
    const needFollowerCounts = active.hideFollowerCounts;

    if (
      !needPromoted && !needSuggestions && !needDiscover && !needPostGrok &&
      !needReposts && !needAutoExpand && !needUpgrade && !needAnalyticsUpsell &&
      !needCreatorSub && !needInlineComposer && !needSensitive && !needFollowerCounts
    ) return;

    const primary = document.querySelector(SELECTORS.primaryCol);
    const incremental = Array.isArray(changedCells);
    const nonTweetFlags = { needUpgrade, needAnalyticsUpsell, needCreatorSub, needInlineComposer };
    let didChangeHidden = false;

    if (needInlineComposer && primary && !incremental) {
      for (const box of primary.querySelectorAll('div[data-media-upload-dropzone]')) {
        if (!box.closest('article, ul > li[data-index]') && !box.querySelector('article') && box.dataset.bfHidden !== 'inline-composer') {
          box.dataset.bfHidden = 'inline-composer';
        }
      }
      for (const area of primary.querySelectorAll('[data-testid="tweetTextarea_0"]')) {
        if (area.closest('article, ul > li[data-index]')) continue;
        const topBox = area.closest('main > div > div');
        if (topBox && !topBox.querySelector('article') && topBox.dataset.bfHidden !== 'inline-composer') {
          topBox.dataset.bfHidden = 'inline-composer';
        }
      }
    }

    if (needSensitive && !isEarlyStamp) {
      const roots = incremental && changedCells
        ? changedCells.filter((c) => c.isConnected)
        : (primary ? [primary] : []);
      if (roots.length) tagSensitiveMediaInScope(roots);
    }
    if (needFollowerCounts) tagFollowerMetricCounts(incremental ? changedCells : null, includePortals);

    if (primary) {
      const hasSequential = needReposts || needDiscover || needSuggestions;
      let cells;
      let dirtySet = null;

      if (incremental && !hasSequential) {
        cells = changedCells.filter((c) => c.isConnected && primary.contains(c));
      } else if (incremental) {
        // Sequential detectors need neighbor order, but the column only
        // needs walking when a timeline cell actually changed this tick.
        // Ticks from unrelated mutations (hover, counters, DM dock) skip
        // the full-column scan; inside a walk, unchanged cells still hit
        // the stamp fast path below without DOM queries.
        const changedInPrimary = changedCells.filter((c) => c.isConnected && primary.contains(c));
        if (changedInPrimary.length) {
          cells = sortCellsVisualOrder(L.collectCellsInRoot(primary, SELECTORS.modalCell));
          const baseDirty = new Set(changedInPrimary);
          dirtySet = new Set(changedInPrimary);
          for (let i = 0; i < cells.length; i++) {
            if (baseDirty.has(cells[i])) {
              if (i > 0) dirtySet.add(cells[i - 1]);
              if (i > 1 && !cells[i - 1].textContent?.trim()) dirtySet.add(cells[i - 2]);
              if (i + 1 < cells.length) dirtySet.add(cells[i + 1]);
            }
          }
        } else {
          cells = [];
        }
      } else {
        cells = L.collectCellsInRoot(primary, SELECTORS.modalCell);
        // Sequential detectors (repost threads, suggestions, Discover More) rely on
        // neighbor order, so sort recycled rows by numeric index, not DOM order.
        if (hasSequential) cells = sortCellsVisualOrder(cells);
      }

      const allowStructuralSuggestions = !NON_SUGGESTION_ROUTE_RE.test(location.pathname);
      const hiddenBefore = new Map();
      for (let i = 0; i < cells.length; i++) {
        hiddenBefore.set(cells[i], cells[i].dataset.bfHidden || '');
      }
      let hidPrevRepost = false;
      let inSuggestion = false;
      let inDiscover = false;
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
            if (cell.dataset.bfDiscoverMode === 'discover') inDiscover = true;
            else if (cell.dataset.bfDiscoverMode === 'author-start') inAuthorMore = true;
          } else if (prevHidden === 'repost') {
            hidPrevRepost = cell.dataset.bfRepostOpen === '1';
          }
          continue;
        }

        if (!isDirty && alreadyChecked) {
          const prevHidden = cell.dataset.bfHidden;
          if (inDiscover) {
            if (isDiscoverEndCell(cell)) {
              inDiscover = false;
            } else {
              if (prevHidden !== 'discover') cell.dataset.bfHidden = 'discover';
              if (cell.dataset.bfDiscoverMode !== 'discover') cell.dataset.bfDiscoverMode = 'discover';
              continue;
            }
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
          if (!getHasTweet() && !t) {
            if (cell.dataset.bfCellSig) {
              cell.dataset.bfCellSig = '';
              delete cell.dataset.bfChecked;
              delete cell.dataset.bfHidden;
              delete cell.dataset.bfPostGrok;
              delete cell.dataset.bfSugEnd;
              delete cell.dataset.bfRepostOpen;
              delete cell.dataset.bfDiscoverMode;
              sweepInnerStamps(cell);
              clearAdRecheck(cell);
            }
            if (needReposts && hidPrevRepost && cell.querySelector('[role="separator"]')) {
              cell.dataset.bfHidden = 'repost';
              cell.dataset.bfRepostOpen = '1';
              continue;
            }
            if (cell.dataset.bfRepostOpen === '1' || cell.dataset.bfHidden === 'repost') {
              delete cell.dataset.bfHidden;
              delete cell.dataset.bfRepostOpen;
            }
            // Empty separator cells exit here, before the Discover block:
            // they still end a Discover run so replies below stay visible.
            if (isDiscoverEndCell(cell)) {
              inDiscover = false;
              inAuthorMore = false;
            }
            continue;
          }
          sig = `${t.slice(0, 40)}|${t.length}`;
        }

        if (cell.dataset.bfCellSig !== sig) {
          cell.dataset.bfCellSig = sig;
          delete cell.dataset.bfChecked;
          delete cell.dataset.bfHidden;
          delete cell.dataset.bfPostGrok;
          delete cell.dataset.bfSugEnd;
          delete cell.dataset.bfRepostOpen;
          delete cell.dataset.bfDiscoverMode;
          sweepInnerStamps(cell);
          // New tweet in this recycled cell: allow one fresh ad re-check.
          clearAdRecheck(cell);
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
          const statusId = extractCellStatusId(cell);
          if (tweet) {
            if (isRepostTweet(tweet) || hasRememberedId(hiddenRepostIds, statusId)) {
              inSuggestion = false;
              rememberHiddenId(hiddenRepostIds, statusId);
              cell.dataset.bfHidden = 'repost';
              cell.dataset.bfRepostOpen = '1';
              hidPrevRepost = true;
              continue;
            }
            if (hidPrevRepost && isReplyToPreviousTweet(tweet)) {
              inSuggestion = false;
              rememberHiddenId(hiddenRepostIds, statusId);
              cell.dataset.bfHidden = 'repost';
              cell.dataset.bfRepostOpen = '1';
              continue;
            }
            hidPrevRepost = false;
            delete cell.dataset.bfRepostOpen;
            if (cell.dataset.bfHidden === 'repost') delete cell.dataset.bfHidden;
          } else if (hidPrevRepost || (statusId && hasRememberedId(hiddenRepostIds, `thread:${statusId}`))) {
            const isThreadLink = Boolean(cell.querySelector('a[href*="/status/"]'));
            if (isThreadLink) {
              if (statusId) rememberHiddenId(hiddenRepostIds, `thread:${statusId}`);
              cell.dataset.bfHidden = 'repost';
              hidPrevRepost = false;
              delete cell.dataset.bfRepostOpen;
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
            if (isDiscoverEndCell(cell)) {
              inDiscover = false;
            } else {
              cell.dataset.bfHidden = 'discover';
              cell.dataset.bfDiscoverMode = 'discover';
              continue;
            }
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
              let crossedBoundary = false;
              for (let k = i - foundHeadingOffset + 1; k < i; k++) {
                if (isDiscoverEndCell(cells[k])) {
                  crossedBoundary = true;
                  break;
                }
              }
              if (!crossedBoundary) {
                for (let k = i - foundHeadingOffset; k <= i; k++) {
                  cells[k].dataset.bfHidden = 'discover';
                  cells[k].dataset.bfDiscoverMode = k === i ? 'author-end' : 'author-start';
                }
                inAuthorMore = false;
                continue;
              }
            }
          }

          if (inAuthorMore) {
            if (getHasTweet()) {
              if (isDiscoverEndCell(cell)) {
                inAuthorMore = false;
              } else {
                cell.dataset.bfHidden = 'discover';
                cell.dataset.bfDiscoverMode = 'author-start';
                continue;
              }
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
              cell.dataset.bfHidden = 'discover';
              cell.dataset.bfDiscoverMode = 'discover';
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

          if (getHasTweet()) {
            const tweet = getTweet();
            // Combined xweb Discover More row: a standalone heading <h2> sits
            // directly above the first <article> inside the same li[data-index]
            // (no sibling subtitle/header controls). Skip thread replies and
            // focal status tweets so organic status threads stay visible.
            const isFocalStatus = Boolean(
              cell.querySelector('a[href*="/analytics"]') &&
              activeRoute === 'status' &&
              location.pathname.includes('/status/') &&
              cell.querySelector(`a[href*="${location.pathname}"]`)
            );
            if (tweet && !isFocalStatus && !isReplyToPreviousTweet(tweet)) {
              for (const h of cell.querySelectorAll('h2')) {
                if (
                  !h.closest(SELECTORS.tweet) &&
                  !h.closest('header') &&
                  !h.querySelector('a, button') &&
                  (h.compareDocumentPosition(tweet) & 4)
                ) {
                  const hWrap = h.parentElement;
                  const siblingTweetWrap = hWrap && hWrap !== cell ? hWrap.nextElementSibling : null;
                  const looksStandaloneHeader = Boolean(
                    !hWrap ||
                    hWrap === cell ||
                    (hWrap.children.length <= 2 && !hWrap.querySelector('a, button') && (!siblingTweetWrap || siblingTweetWrap.contains(tweet)))
                  );
                  if (!looksStandaloneHeader) continue;
                  inDiscover = true;
                  cell.dataset.bfHidden = 'discover';
                  cell.dataset.bfDiscoverMode = 'discover';
                  break;
                }
              }
              if (inDiscover) continue;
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
          const promoted = isPromotedCell(cell, sig);
          syncPromotedHidden(cell, promoted);
          if (!promoted) scheduleAdRecheck(cell);
        } else if (cell.dataset.bfHidden === 'promoted') {
          delete cell.dataset.bfHidden;
        }
      }
      for (const [cell, prev] of hiddenBefore) {
        if ((cell.dataset.bfHidden || '') !== prev) {
          didChangeHidden = true;
          break;
        }
      }
    }
    // Notify on hidden-row transitions, or on full passes when promoted
    // detection is active so virtualizer-main.js attaches to new <ul> lists.
    if (didChangeHidden || (!incremental && needPromoted && primary)) notifyVirtualizerSync();

    if (needPromoted) {
      if (incremental) {
        for (const cell of changedCells) {
          if (cell.isConnected && cell.closest(SELECTORS.modalSurface)) {
            const promoted = isPromotedCell(cell);
            syncPromotedHidden(cell, promoted);
            if (!promoted) scheduleAdRecheck(cell);
          }
        }
      } else {
        for (const modal of document.querySelectorAll(SELECTORS.modalSurface)) {
          for (const cell of L.collectCellsInRoot(modal, SELECTORS.modalCell)) {
            const promoted = isPromotedCell(cell);
            syncPromotedHidden(cell, promoted);
            if (!promoted) scheduleAdRecheck(cell);
          }
        }
      }

      if (!incremental || checkDm) {
        const dmDockBtn = document.querySelector(SELECTORS.chatDrawer);
        if (DM_ROUTE_RE.test(location.pathname) || dmDockBtn) {
          const dmRoots = [];
          if (dmDockBtn && document.querySelector('[data-testid="conversation"]')) dmRoots.push(document.body);
          else if (DM_ROUTE_RE.test(location.pathname) && primary) dmRoots.push(primary);
          for (const rootEl of dmRoots) {
            for (const conv of rootEl.querySelectorAll('[data-testid="conversation"]')) {
              syncPromotedHidden(conv.closest(SELECTORS.cell) || conv, isPromotedConversation(conv));
            }
          }
        }
      }
    }
  }

  globalThis.BarefeedTimeline = Object.freeze({
    init,
    classifyTimelineCells,
    maybeSwitchToFollowing,
    maybeSkipSensitiveProfileGate,
    clearHiddenByType,
    clearSensitiveStamps,
    clearMetricCounts,
    clearFeedSwitchingFlag,
    setManualForYouSelected,
    handleRouteChange,
    resetAutoSwitch,
    restoreAutoSwitchedTab
  });
})();
