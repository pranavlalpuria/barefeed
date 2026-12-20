/* Image zoom, pan, and lazy high-resolution overlay engine for X.com. */
(() => {
  'use strict';

  // === SECTION: Zoom Config & State ===

  let getSettingsFn = () => ({});
  let getSelectorsFn = () => ({
    modal: '[aria-modal="true"], [role="dialog"][data-slot="xds-modal-surface"]'
  });

  const isZoomEnabled = () => {
    const s = getSettingsFn();
    return Boolean(s?.enabled && s?.imageZoom);
  };

  const imageZoomState = new WeakMap();
  const activeZoomedViewports = new Set();
  const upgradedUrlCache = new Map();
  const reducedMotionMq = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  let isSafariGesturing = false;
  let safariBaseScale = 1;
  let safariClientX = 0;
  let safariClientY = 0;
  let safariTargetViewport = null;

  let mouseDragState = null;
  let touchGestureState = null;
  let suppressClickViewport = null;
  let zoomListenersAttached = false;
  let wheelTargetCache = null;

  function prefersReducedMotion() {
    return Boolean(reducedMotionMq?.matches);
  }

  // === SECTION: Target Resolution & Viewport State ===

  // Same photo at another size/format is the same image. Dropping the
  // format/name query params stops React query-only swaps on a lightbox
  // slide from snapping zoom back to 1x (a genuinely new photo still resets).
  function canonicalMediaUrl(rawUrl) {
    if (!rawUrl) return '';
    try {
      const u = new URL(rawUrl);
      u.searchParams.delete('format');
      u.searchParams.delete('name');
      return u.toString();
    } catch {
      return String(rawUrl).split('?')[0];
    }
  }

  function removeHdOverlay(state) {
    if (!state) return;
    state.hdEl?.remove();
    state.hdEl = null;
  }

  // Avatars, emojis, and our own HD overlay are never zoom source media.
  function isAvatarOrEmojiImg(img) {
    if (!img) return true;
    if (img.getAttribute?.('data-bf-zoom-hd') === 'true') return true;
    if (/\/profile_images\/|\/emoji\//i.test(img.src || '')) return true;
    if (img.closest?.('[data-slot*="avatar" i]')) return true;
    return false;
  }

  function collectMediaEls(scope) {
    // xweb only: real <img> nodes (no background-image divs, no nested dedupe).
    return Array.from(scope.querySelectorAll('img')).filter((el) => !isAvatarOrEmojiImg(el));
  }

  // Media count for viewport climbs: the HD overlay shares the source
  // photo's media URL pattern, so counting it as a second photo stops the
  // climb at the img's small parent and resolves later drags to a fresh
  // 1x state on the wrong viewport.
  function countOutletMedia(scope) {
    let n = 0;
    for (const el of scope.querySelectorAll('img[src*="pbs.twimg.com/media"]')) {
      if (!el.hasAttribute('data-bf-zoom-hd')) n += 1;
    }
    return n;
  }

  // Language-proof sensitive-media guard: computed blur filter on the image
  // or an ancestor, or (auto-show OFF) a sibling backdrop-blur cover sitting
  // over the media. When auto-show is ON, x-timeline stamps filter:none /
  // hides the cover via CSS, so the computed checks pass on their own and the
  // cheap raw-style sniff is skipped (the inline `blur(` text stays behind).
  function hasSensitiveCover(img, viewportEl, settings) {
    const autoShow = Boolean(settings?.autoShowSensitiveMedia);
    try {
      let el = img;
      while (el) {
        if (!autoShow && /blur\(/i.test(el.getAttribute?.('style') || '')) return true;
        if (/blur\(/i.test(getComputedStyle(el).filter || '')) return true;
        if (el === viewportEl) break;
        el = el.parentElement;
      }
    } catch {}
    if (autoShow) return false;
    try {
      const imgRect = img.getBoundingClientRect();
      if (!imgRect.width || !imgRect.height) return false;
      let branch = img;
      let parent = img.parentElement;
      let hops = 0;
      while (parent && hops < 4) {
        hops += 1;
        for (const sib of parent.children) {
          if (sib === branch || sib.tagName === 'IMG' || sib.tagName === 'VIDEO') continue;
          if (sib.querySelector?.('img, video')) continue; // sibling slide/photo, not a cover
          const cs = getComputedStyle(sib);
          const isBlurCover =
            /blur\(/i.test(sib.getAttribute?.('style') || '') ||
            /blur\(/i.test(cs.backdropFilter || '') ||
            /blur\(/i.test(cs.filter || '');
          if (!isBlurCover) continue;
          const r = sib.getBoundingClientRect();
          if (!r.width || !r.height) continue;
          const overlapW = Math.max(0, Math.min(imgRect.right, r.right) - Math.max(imgRect.left, r.left));
          const overlapH = Math.max(0, Math.min(imgRect.bottom, r.bottom) - Math.max(imgRect.top, r.top));
          if ((overlapW * overlapH) / (imgRect.width * imgRect.height) >= 0.8) return true;
        }
        if (parent === viewportEl) break;
        branch = parent;
        parent = parent.parentElement;
      }
    } catch {}
    return false;
  }

  // Fullscreen immersive feed (vertical swipe photos/videos): a near-
  // viewport-sized ancestor with vertical scroll-snap, or a scrollable
  // ancestor holding video. Barefeed must never steal native swipe/scroll
  // there while nothing is zoomed yet.
  function isImmersiveFeedContext(mediaImg) {
    try {
      let el = mediaImg;
      let hops = 0;
      while (el && hops < 8) {
        hops += 1;
        const r = el.getBoundingClientRect();
        if (r.width >= window.innerWidth * 0.9 && r.height >= window.innerHeight * 0.9) {
          const cs = getComputedStyle(el);
          if (/(^|\s)y/.test(cs.scrollSnapType || '') && el.querySelector('video, img[src*="pbs.twimg.com/media"]')) return true;
          if (el.querySelector('video') && (cs.overflowY === 'auto' || cs.overflowY === 'scroll')) return true;
        }
        el = el.parentElement;
      }
    } catch {}
    return false;
  }

  function shouldBailForImmersiveFeed(viewportEl, mediaImg) {
    if (!isImmersiveFeedContext(mediaImg)) return false;
    const st = imageZoomState.get(viewportEl);
    return !(st && st.targetScale > 1.01);
  }

  // Climb from a carousel slide <img> to its slide viewport: stop at the
  // horizontal scroller (many media imgs / scrollable) or the article.
  function climbToSlideViewport(img, boundary) {
    let viewportEl = img.parentElement;
    let hops = 0;
    while (viewportEl && hops < 4) {
      const parent = viewportEl.parentElement;
      if (!parent || parent === boundary) break;
      if (countOutletMedia(parent) !== 1) break;
      if (parent.scrollWidth > parent.clientWidth + 1) break;
      viewportEl = parent;
      hops += 1;
    }
    return viewportEl || img.parentElement;
  }

  function resolveZoomTarget(node, clientX, clientY) {
    if (!(node instanceof Element)) return null;
    if (node.closest('button, [role="button"], [data-testid="tweetText"], [data-testid="User-Name"], [data-testid="videoPlayer"]')) return null;

    const selectors = getSelectorsFn();
    const settings = getSettingsFn();
    const shellSel = `${selectors.primaryCol || 'main'}, ${selectors.sidebarCol || 'main + aside, [data-bf-shell="sidebar"]'}, aside, [role="complementary"]`;

    // 1. Inline post photo: xweb photo link, or a bare media <img> inside an
    //    article / horizontal multi-image carousel (no /photo/ wrapper needed).
    //    Avatars, emojis, videos, and media smaller than 48px are excluded.
    const article = node.closest('article');
    if (article) {
      const photoWrap = node.closest('article a[href*="/photo/"]');
      const directImg = node.closest('img[src*="pbs.twimg.com/media"]');
      const img = photoWrap
        ? (photoWrap.querySelector('img[src*="pbs.twimg.com/media"]') || photoWrap.querySelector('img'))
        : directImg;
      if (img && !isAvatarOrEmojiImg(img)) {
        const viewportEl = photoWrap || climbToSlideViewport(img, article);
        if (
          viewportEl &&
          !viewportEl.querySelector('video') &&
          viewportEl.clientWidth >= 48 &&
          viewportEl.clientHeight >= 48
        ) {
          const ir = img.getBoundingClientRect();
          if (
            ir.width >= 48 &&
            ir.height >= 48 &&
            !hasSensitiveCover(img, viewportEl, settings) &&
            !shouldBailForImmersiveFeed(viewportEl, img)
          ) {
            return {
              viewportEl,
              mediaEls: collectMediaEls(viewportEl),
              imgEl: img,
              isLightbox: false
            };
          }
        }
      }
    }

    // 2. Fullscreen photo viewer dialog (xweb modal surface only)
    const modal = node.closest(selectors.modal);
    if (modal) {
      if (node.closest(`${shellSel}, article`)) return null;
      const imgs = modal.querySelectorAll('img[src*="pbs.twimg.com/media"]');
      for (const mediaImg of imgs) {
        if (!(mediaImg instanceof HTMLImageElement) || isAvatarOrEmojiImg(mediaImg)) continue;
        if (mediaImg.closest(`${shellSel}, article`)) continue;
        let viewportEl = mediaImg.parentElement;
        let hops = 0;
        while (viewportEl && viewportEl.parentElement && viewportEl.parentElement !== modal && hops < 6) {
          const parent = viewportEl.parentElement;
          if (countOutletMedia(parent) !== 1) break;
          if (parent.querySelector('img[src*="profile_images"], [data-slot*="avatar" i], article, main, aside, [role="complementary"]')) break;
          viewportEl = parent;
          hops += 1;
        }
        if (!viewportEl) continue;
        const r = viewportEl.getBoundingClientRect();
        if (r.width < 48 || r.height < 48) continue;
        if (typeof clientX === 'number' && typeof clientY === 'number') {
          if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) continue;
        }
        if (hasSensitiveCover(mediaImg, viewportEl, settings)) continue;
        if (shouldBailForImmersiveFeed(viewportEl, mediaImg)) continue;
        return {
          viewportEl,
          mediaEls: collectMediaEls(viewportEl),
          imgEl: mediaImg,
          isLightbox: true
        };
      }
    }
    return null;
  }

  // Wheel fast path: ctrl-wheel and pinch ticks fire rapidly, so re-running
  // resolveZoomTarget on every tick forces layout thrashing. Reuse the cached
  // target inside an already-zoomed viewport; re-resolve on new targets and
  // clear cache on pointerleave, window blur, disable, or disconnect.
  function resolveWheelTarget(node, clientX, clientY) {
    const cached = wheelTargetCache;
    if (cached && cached.viewportEl.isConnected && (cached.node === node || cached.viewportEl.contains(node))) {
      const st = imageZoomState.get(cached.viewportEl);
      const cachedImg = cached.target.imgEl;
      if (st && st.targetScale > 1.01 && cachedImg?.isConnected) {
        // Slide/photo changed under a still-zoomed viewport: the cached
        // media list is stale and would transform the old photo (plus its
        // HD overlay) beside the new one. Re-resolve instead.
        const nowCanon = canonicalMediaUrl(cachedImg.src || '');
        const srcCanon = canonicalMediaUrl(st.sourceSrc || st.lastSrc || '');
        if (!nowCanon || !srcCanon || nowCanon === srcCanon) return cached.target;
      }
    }
    const target = resolveZoomTarget(node, clientX, clientY);
    wheelTargetCache = target ? { node, viewportEl: target.viewportEl, target } : null;
    return target;
  }

  // Hold-drag fast path (same idea as the wheel cache): once a viewport is
  // zoomed, reuse its stamped viewport + stored state instead of resolving
  // fresh. A fresh resolve after the HD overlay lands can stop the climb
  // at the img's small parent (two media imgs now match), handing back a
  // new 1x state whose targetScale<=1 guard silently kills mouse/touch
  // drags while cached wheel-pan keeps working. Falls back to a fresh
  // resolve when nothing is zoomed under the pointer or the photo changed.
  function resolveActiveZoomTarget(node) {
    if (!(node instanceof Element) || node.closest('.bf-zoom-badge')) return null;
    const viewportEl = node.closest('[data-bf-zoom-viewport="true"]');
    if (!viewportEl || !viewportEl.isConnected) return null;
    const state = imageZoomState.get(viewportEl);
    if (!state || state.targetScale <= 1.01 || !state.imgEl?.isConnected) return null;
    const nowCanon = canonicalMediaUrl(state.imgEl.src || '');
    const srcCanon = canonicalMediaUrl(state.sourceSrc || state.lastSrc || '');
    if (nowCanon && srcCanon && nowCanon !== srcCanon) return null;
    return { viewportEl, mediaEls: state.mediaEls, imgEl: state.imgEl, isLightbox: state.isLightbox };
  }

  function getZoomState(target) {
    let state = imageZoomState.get(target.viewportEl);
    if (!state) {
      state = {
        scale: 1,
        tx: 0,
        ty: 0,
        targetScale: 1,
        targetTx: 0,
        targetTy: 0,
        rafId: 0,
        lastTs: 0,
        isLightbox: target.isLightbox,
        imgEl: target.imgEl,
        mediaEls: target.mediaEls,
        lastSrc: target.imgEl?.src || '',
        sourceSrc: canonicalMediaUrl(target.imgEl?.src || ''),
        hdEl: null,
        highResState: 'idle',
        upgradeGen: 0,
        lastRect: null,
        lastRectTs: 0,
        isResetting: false
      };
      imageZoomState.set(target.viewportEl, state);
    } else {
      state.isLightbox = target.isLightbox;
      state.imgEl = target.imgEl;
      state.mediaEls = target.mediaEls;
      const nextSrc = target.imgEl?.src || '';
      const nextCanon = canonicalMediaUrl(nextSrc);
      if (nextCanon && state.sourceSrc && nextCanon !== state.sourceSrc) {
        // Genuine new photo/slide (canonical differs). Query-only changes
        // (format/name) share the canonical URL and never reset zoom.
        removeHdOverlay(state);
        state.upgradeGen += 1;
        state.highResState = 'idle';
        state.sourceSrc = nextCanon;
        state.lastSrc = nextSrc;
      } else if (nextSrc) {
        state.lastSrc = nextSrc;
        if (!state.sourceSrc) state.sourceSrc = nextCanon;
      }
    }
    return state;
  }

  function getViewportRect(viewportEl, state) {
    const now = performance.now();
    if (!state.lastRect || (now - state.lastRectTs) > 100) {
      state.lastRect = viewportEl.getBoundingClientRect();
      state.lastRectTs = now;
    }
    return state.lastRect;
  }

  // Photo-box rect in viewport coordinates (layout offsets are
  // transform-independent, same walk as syncHdOverlayBox). Falls back to
  // the whole viewport rect when the img is not a viewport descendant.
  function getPhotoBoxRect(viewportEl, state, viewportRect) {
    const img = state.imgEl;
    if (!img || !img.isConnected) return viewportRect;
    let x = 0;
    let y = 0;
    let el = img;
    while (el && el !== viewportEl) {
      x += el.offsetLeft || 0;
      y += el.offsetTop || 0;
      el = el.offsetParent;
    }
    if (el !== viewportEl || !img.offsetWidth || !img.offsetHeight) return viewportRect;
    return {
      left: viewportRect.left + x,
      top: viewportRect.top + y,
      width: img.offsetWidth,
      height: img.offsetHeight
    };
  }

  function onZoomResize() {
    for (const vp of activeZoomedViewports) {
      const st = imageZoomState.get(vp);
      if (!st) continue;
      st.lastRect = null;
      // Re-clamp against the fresh size and re-render, or the zoomed photo
      // keeps stale geometry (off-center / pannable past the new edges).
      const rect = getPhotoBoxRect(vp, st, getViewportRect(vp, st));
      if (!rect.width || !rect.height) continue;
      const clampedTarget = clampPan(st.targetTx, st.targetTy, st.targetScale, rect);
      st.targetTx = clampedTarget.tx;
      st.targetTy = clampedTarget.ty;
      const clampedNow = clampPan(st.tx, st.ty, st.scale, rect);
      st.tx = clampedNow.tx;
      st.ty = clampedNow.ty;
      if (st.hdEl) syncHdOverlayBox(vp, st);
      scheduleZoomFrame(vp, st, false);
    }
  }

  function getCoverRatio(viewportEl, state) {
    if (state.isLightbox || !state.imgEl) return 1;
    const nw = state.imgEl.naturalWidth;
    const nh = state.imgEl.naturalHeight;
    if (!nw || !nh) return 1;
    const rect = getViewportRect(viewportEl, state);
    if (!rect.width || !rect.height) return 1;
    const containScale = Math.min(rect.width / nw, rect.height / nh);
    const coverScale = Math.max(rect.width / nw, rect.height / nh);
    const ratio = coverScale / containScale;
    return ratio > 1.01 ? ratio : 1;
  }

  function clampPan(tx, ty, scale, rect) {
    const minTx = Math.min(0, rect.width - rect.width * scale);
    const minTy = Math.min(0, rect.height - rect.height * scale);
    return {
      tx: Math.min(0, Math.max(minTx, tx)),
      ty: Math.min(0, Math.max(minTy, ty))
    };
  }

  // === SECTION: Transform Renderer & Frame Scheduler ===

  function renderViewport(viewportEl, state) {
    const isAtRestOne = state.isResetting
      ? (Math.abs(state.scale - state.targetScale) < 0.002 &&
         Math.abs(state.tx - state.targetTx) < 0.25 &&
         Math.abs(state.ty - state.targetTy) < 0.25)
      : (state.scale <= 1.0005 && state.targetScale <= 1.0005);
    if (isAtRestOne) {
      state.isResetting = false;
      state.scale = 1;
      state.tx = 0;
      state.ty = 0;
      if (state.badgeTimer) {
        clearTimeout(state.badgeTimer);
        state.badgeTimer = 0;
      }
      if (state.badgeEl) {
        state.badgeEl.remove();
        state.badgeEl = null;
      }
      removeHdOverlay(state); // HD overlay only lives while zoomed past 1x
      if (state.hdPositionFix) {
        viewportEl.style.removeProperty('position');
        state.hdPositionFix = false;
      }
      for (const el of state.mediaEls) {
        el.style.removeProperty('transform');
        el.removeAttribute('data-bf-zoom-media');
      }
      viewportEl.removeAttribute('data-bf-zoomed');
      viewportEl.removeAttribute('data-bf-zooming');
      viewportEl.removeAttribute('data-bf-dragging');
      viewportEl.removeAttribute('data-bf-zoom-viewport');
      activeZoomedViewports.delete(viewportEl);
      return;
    }

    viewportEl.setAttribute('data-bf-zoom-viewport', 'true');
    viewportEl.setAttribute('data-bf-zoomed', state.scale > 1.001 || state.targetScale > 1.001 ? 'true' : 'false');
    const tf = `translate3d(${state.tx.toFixed(2)}px, ${state.ty.toFixed(2)}px, 0) scale(${state.scale.toFixed(4)})`;
    for (const el of state.mediaEls) {
      el.setAttribute('data-bf-zoom-media', 'true');
      el.style.transform = tf;
    }
    if (state.hdEl) {
      // Re-attach the HD overlay if React wiped children, and recompute its box
      // only when re-attached or when the source img changed on a slide swap.
      if (!viewportEl.contains(state.hdEl)) {
        viewportEl.appendChild(state.hdEl);
        syncHdOverlayBox(viewportEl, state);
      } else if (state.hdBoxImg !== state.imgEl) {
        syncHdOverlayBox(viewportEl, state);
      }
      state.hdEl.style.transform = tf;
    }
    if (state.badgeEl && state.scale > 1.05) {
      state.badgeEl.textContent = `${state.scale.toFixed(1)}×`;
    }
    activeZoomedViewports.add(viewportEl);
  }

  function showZoomBadge(viewportEl, state) {
    if (state.targetScale <= 1.05 || prefersReducedMotion()) return;
    // X re-renders can drop our badge node; a detached cached badge would
    // be invisible forever, so recreate it when it is not connected.
    if (!state.badgeEl || !state.badgeEl.isConnected) {
      const badge = document.createElement('button');
      badge.type = 'button';
      badge.className = 'bf-zoom-badge';
      badge.setAttribute('aria-label', 'Reset zoom');
      badge.title = 'Click to reset zoom';
      viewportEl.appendChild(badge);
      state.badgeEl = badge;
    }
    state.badgeEl.textContent = `${state.targetScale.toFixed(1)}×`;
    state.badgeEl.classList.add('is-visible');
    clearTimeout(state.badgeTimer);
    state.badgeTimer = setTimeout(() => {
      state.badgeTimer = 0;
      state.badgeEl?.classList.remove('is-visible');
    }, 700);
  }

  function scheduleZoomFrame(viewportEl, state, snapNow = false) {
    if (snapNow || prefersReducedMotion()) {
      if (state.rafId) {
        cancelAnimationFrame(state.rafId);
        state.rafId = 0;
      }
      state.scale = state.targetScale;
      state.tx = state.targetTx;
      state.ty = state.targetTy;
      viewportEl.removeAttribute('data-bf-zooming');
      renderViewport(viewportEl, state);
      return;
    }

    if (state.rafId) return;
    state.lastTs = performance.now();
    viewportEl.setAttribute('data-bf-zooming', 'true');

    const step = (now) => {
      state.rafId = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - state.lastTs) / 1000));
      state.lastTs = now;
      const alpha = 1 - Math.exp(-18 * dt);

      state.scale += (state.targetScale - state.scale) * alpha;
      state.tx += (state.targetTx - state.tx) * alpha;
      state.ty += (state.targetTy - state.ty) * alpha;

      const done =
        Math.abs(state.targetScale - state.scale) < 0.0005 &&
        Math.abs(state.targetTx - state.tx) < 0.1 &&
        Math.abs(state.targetTy - state.ty) < 0.1;

      if (done) {
        state.scale = state.targetScale;
        state.tx = state.targetTx;
        state.ty = state.targetTy;
        viewportEl.removeAttribute('data-bf-zooming');
        renderViewport(viewportEl, state);
        return;
      }

      renderViewport(viewportEl, state);
      state.rafId = requestAnimationFrame(step);
    };

    state.rafId = requestAnimationFrame(step);
  }

  // === SECTION: Lazy HD Media Upgrade ===

  function cacheUpgradedUrl(rawUrl, nextUrl) {
    if (upgradedUrlCache.has(rawUrl)) upgradedUrlCache.delete(rawUrl);
    else if (upgradedUrlCache.size >= 150) {
      const oldest = upgradedUrlCache.keys().next().value;
      if (oldest !== undefined) upgradedUrlCache.delete(oldest);
    }
    upgradedUrlCache.set(rawUrl, nextUrl);
  }

  function maybeUpgradeHighRes(viewportEl, state) {
    if (state.highResState !== 'idle' || !state.imgEl) return;
    const rawUrl = state.imgEl.currentSrc || state.imgEl.src;
    const baseUrl = state.imgEl.src || rawUrl;
    if (!baseUrl || !baseUrl.includes('pbs.twimg.com/media/')) return;
    try {
      const u = new URL(baseUrl);
      const curName = new URL(rawUrl).searchParams.get('name') || '';
      const hasSrcset = state.imgEl.hasAttribute('srcset');
      if (!hasSrcset && (curName === 'orig' || curName === '4096x4096')) {
        state.highResState = 'done';
        return;
      }
      u.searchParams.set('name', 'orig');
      const origUrl = u.toString();
      if (upgradedUrlCache.has(baseUrl)) {
        const cachedUrl = upgradedUrlCache.get(baseUrl);
        applyUpgradedMediaUrl(viewportEl, state, cachedUrl);
        state.highResState = 'done';
        return;
      }
      state.highResState = 'loading';
      const gen = state.upgradeGen;

      const loadVariant = (url, allowFallback) => {
        const loader = new Image();
        loader.decoding = 'async';
        // Same-generation loads that finish after the photo scrolled away
        // (disconnected viewport/img) must not stay stuck in 'loading':
        // maybeUpgradeHighRes only runs from 'idle'. A newer generation's
        // load, if any, owns the state and is left untouched.
        const bailStaleLoad = () => {
          if (state.upgradeGen === gen && state.highResState === 'loading') {
            state.highResState = 'idle';
          }
        };
        loader.onload = () => {
          const finish = () => {
            if (!viewportEl.isConnected || !state.imgEl?.isConnected || state.upgradeGen !== gen) {
              bailStaleLoad();
              return;
            }
            cacheUpgradedUrl(baseUrl, url);
            state.highResState = 'done';
            applyUpgradedMediaUrl(viewportEl, state, url);
          };
          if (typeof loader.decode === 'function') loader.decode().then(finish, finish);
          else finish();
        };
        loader.onerror = () => {
          if (!viewportEl.isConnected || !state.imgEl?.isConnected || state.upgradeGen !== gen) {
            bailStaleLoad();
            return;
          }
          if (allowFallback) {
            const u2 = new URL(baseUrl);
            u2.searchParams.set('name', '4096x4096');
            loadVariant(u2.toString(), false);
          } else {
            state.highResState = 'done';
          }
        };
        loader.src = url;
      };
      loadVariant(origUrl, true);
    } catch {}
  }

  // React-safe HD upgrade: never mutate the React-owned source <img>
  // (src/srcset/sizes can be reverted on re-render). Show the decoded
  // original on our own overlay <img>, transformed in sync with the
  // source, and drop it cleanly when zoom returns to 1x.
  // The overlay must occupy the source img's exact layout box, not the
  // whole viewport: when X centers a tall/narrow photo inside a wider
  // viewport, viewport-sized overlaying puts the HD copy at the viewport
  // origin while the source sits centered, so the shared transform pulls
  // the two copies apart into a visible double image. Layout offsets are
  // transform-independent, so this stays correct at any zoom level.
  function syncHdOverlayBox(viewportEl, state) {
    const hd = state.hdEl;
    const img = state.imgEl;
    if (!hd || !img || !img.isConnected) return;
    let x = 0;
    let y = 0;
    let el = img;
    while (el && el !== viewportEl) {
      x += el.offsetLeft || 0;
      y += el.offsetTop || 0;
      el = el.offsetParent;
    }
    if (el !== viewportEl) return;
    hd.style.left = `${x}px`;
    hd.style.top = `${y}px`;
    hd.style.width = `${img.offsetWidth}px`;
    hd.style.height = `${img.offsetHeight}px`;
    state.hdBoxImg = img;
  }

  function applyUpgradedMediaUrl(viewportEl, state, nextUrl) {
    if (!viewportEl.isConnected || !state.imgEl) return;
    if (!state.hdEl) {
      const hd = document.createElement('img');
      hd.setAttribute('data-bf-zoom-hd', 'true');
      hd.setAttribute('aria-hidden', 'true');
      hd.alt = '';
      hd.decoding = 'async';
      state.hdEl = hd;
    }
    if (state.hdEl.getAttribute('src') !== nextUrl) state.hdEl.setAttribute('src', nextUrl);
    try {
      // Absolute overlay needs a positioned viewport; fix only if static,
      // and undo it in renderViewport when zoom returns to rest.
      if (getComputedStyle(viewportEl).position === 'static') {
        viewportEl.style.position = 'relative';
        state.hdPositionFix = true;
      }
    } catch {}
    if (!viewportEl.contains(state.hdEl)) viewportEl.appendChild(state.hdEl);
    syncHdOverlayBox(viewportEl, state);
    state.hdEl.style.transform =
      `translate3d(${state.tx.toFixed(2)}px, ${state.ty.toFixed(2)}px, 0) scale(${state.scale.toFixed(4)})`;
  }

  // === SECTION: Zoom, Pan & Reset Actions ===

  function snapZoomFrame(viewportEl, state) {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
    state.scale = state.targetScale;
    state.tx = state.targetTx;
    state.ty = state.targetTy;
    state.rafId = requestAnimationFrame(() => {
      state.rafId = 0;
      renderViewport(viewportEl, state);
    });
  }

  function zoomAt(viewportEl, state, nextScale, clientX, clientY, immediate = false) {
    // Measure pointer/clamp math from the photo box inside the viewer, not
    // the whole viewer: a tall portrait letterboxed in a lightbox would
    // otherwise drift because its box is offset and smaller than the viewer.
    const rect = getPhotoBoxRect(viewportEl, state, getViewportRect(viewportEl, state));
    if (!rect.width || !rect.height) return;

    if (nextScale < 1.04 && nextScale <= state.targetScale) {
      resetViewportZoom(viewportEl, state, false);
      return;
    }

    state.isResetting = false;
    let forceSmooth = false;
    if (state.scale === 1 && !state.rafId) {
      const coverRatio = getCoverRatio(viewportEl, state);
      if (coverRatio > 1.01) {
        state.scale = coverRatio;
        state.tx = (rect.width * (1 - coverRatio)) / 2;
        state.ty = (rect.height * (1 - coverRatio)) / 2;
        state.targetScale = coverRatio;
        state.targetTx = state.tx;
        state.targetTy = state.ty;
        forceSmooth = true;
      }
    }

    const clampedScale = Math.min(5, Math.max(1, nextScale));
    const cx = Math.min(rect.width, Math.max(0, clientX - rect.left));
    const cy = Math.min(rect.height, Math.max(0, clientY - rect.top));
    const ratio = clampedScale / (state.targetScale || 1);
    const rawTx = cx - (cx - state.targetTx) * ratio;
    const rawTy = cy - (cy - state.targetTy) * ratio;
    const clamped = clampPan(rawTx, rawTy, clampedScale, rect);

    state.targetScale = clampedScale;
    state.targetTx = clamped.tx;
    state.targetTy = clamped.ty;

    if (state.targetScale > 1.01) maybeUpgradeHighRes(viewportEl, state);
    if (state.targetScale > 1.05) showZoomBadge(viewportEl, state);

    if (immediate && !forceSmooth) {
      snapZoomFrame(viewportEl, state);
    } else {
      scheduleZoomFrame(viewportEl, state, false);
    }
  }

  function panBy(viewportEl, state, dx, dy, immediate = false) {
    if (state.targetScale <= 1) return;
    const rect = getPhotoBoxRect(viewportEl, state, getViewportRect(viewportEl, state));
    if (!rect.width || !rect.height) return;
    const clamped = clampPan(state.targetTx + dx, state.targetTy + dy, state.targetScale, rect);
    state.targetTx = clamped.tx;
    state.targetTy = clamped.ty;

    if (immediate) {
      snapZoomFrame(viewportEl, state);
    } else {
      scheduleZoomFrame(viewportEl, state, false);
    }
  }

  function resetViewportZoom(viewportEl, state, snapNow = false) {
    if (!state) return;
    if (snapNow) {
      state.isResetting = false;
      state.targetScale = 1;
      state.targetTx = 0;
      state.targetTy = 0;
    } else {
      const rect = getViewportRect(viewportEl, state);
      const coverRatio = getCoverRatio(viewportEl, state);
      state.isResetting = true;
      state.targetScale = coverRatio;
      state.targetTx = (rect.width * (1 - coverRatio)) / 2;
      state.targetTy = (rect.height * (1 - coverRatio)) / 2;
    }
    state.upgradeGen += 1;
    state.highResState = 'idle';
    scheduleZoomFrame(viewportEl, state, snapNow);
  }

  function resetAllZoomedViewports(snapNow = false) {
    for (const vp of Array.from(activeZoomedViewports)) {
      const st = imageZoomState.get(vp);
      if (st) resetViewportZoom(vp, st, snapNow);
    }
    if (snapNow) activeZoomedViewports.clear();
  }

  // === SECTION: Input Adapters & Listener Lifecycle ===

  // Adapter 1 & 3: Wheel (Ctrl/Alt Zoom + Unmodified 2-Finger Pan when Zoomed)
  function onZoomWheel(event) {
    if (!isZoomEnabled()) return;

    if (event.ctrlKey || event.altKey) {
      if (isSafariGesturing) return;
      const target = resolveWheelTarget(event.target, event.clientX, event.clientY);
      if (!target) return;
      event.preventDefault();
      event.stopPropagation();
      const state = getZoomState(target);
      const clampedDelta = Math.max(-80, Math.min(80, event.deltaY));
      const factor = Math.exp(-clampedDelta * 0.012);
      const immediate = Math.abs(event.deltaY) < 40;
      zoomAt(target.viewportEl, state, state.targetScale * factor, event.clientX, event.clientY, immediate);
      return;
    }

    if (activeZoomedViewports.size === 0) return;
    const target = resolveWheelTarget(event.target, event.clientX, event.clientY);
    if (!target) return;
    const state = getZoomState(target);
    if (state.targetScale <= 1) return; // Never block native X.com scroll at 1x

    event.preventDefault();
    event.stopPropagation();
    panBy(target.viewportEl, state, -event.deltaX, -event.deltaY, true);
  }

  // Adapter 2: macOS Safari Trackpad Pinch (gesture*)
  function onZoomGestureStart(event) {
    if (!isZoomEnabled()) return;
    const cx = typeof event.clientX === 'number' ? event.clientX : safariClientX;
    const cy = typeof event.clientY === 'number' ? event.clientY : safariClientY;
    const target = resolveZoomTarget(event.target, cx, cy);
    if (!target) return;
    event.preventDefault();
    isSafariGesturing = true;
    safariTargetViewport = target;
    safariClientX = cx;
    safariClientY = cy;
    const state = getZoomState(target);
    safariBaseScale = state.targetScale;
  }

  function onZoomGestureChange(event) {
    if (!isZoomEnabled() || !isSafariGesturing || !safariTargetViewport) return;
    event.preventDefault();
    event.stopPropagation();
    const cx = typeof event.clientX === 'number' ? event.clientX : safariClientX;
    const cy = typeof event.clientY === 'number' ? event.clientY : safariClientY;
    const state = getZoomState(safariTargetViewport);
    zoomAt(safariTargetViewport.viewportEl, state, safariBaseScale * (event.scale || 1), cx, cy, true);
  }

  function onZoomGestureEnd(event) {
    if (!isSafariGesturing) return;
    event.preventDefault();
    isSafariGesturing = false;
    if (safariTargetViewport) {
      const state = imageZoomState.get(safariTargetViewport.viewportEl);
      if (state && state.targetScale < 1.04) resetViewportZoom(safariTargetViewport.viewportEl, state, false);
    }
    safariTargetViewport = null;
  }

  // Track pointer position for Safari gesturestart (which may omit clientX/Y in older WebKit)
  function onZoomPointerMove(event) {
    safariClientX = event.clientX;
    safariClientY = event.clientY;
    if (!mouseDragState || event.pointerId !== mouseDragState.pointerId) return;
    const dx = event.clientX - mouseDragState.lastX;
    const dy = event.clientY - mouseDragState.lastY;
    mouseDragState.lastX = event.clientX;
    mouseDragState.lastY = event.clientY;
    if (Math.hypot(event.clientX - mouseDragState.startX, event.clientY - mouseDragState.startY) > 4) {
      mouseDragState.moved = true;
      suppressClickViewport = mouseDragState.viewportEl;
    }
    if (mouseDragState.moved) event.stopPropagation();
    panBy(mouseDragState.viewportEl, mouseDragState.state, dx, dy, true);
  }

  // Adapter 4a: Mouse Click-Drag Panning
  function onZoomPointerDown(event) {
    if (!isZoomEnabled() || activeZoomedViewports.size === 0) return;
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const target = resolveActiveZoomTarget(event.target) || resolveZoomTarget(event.target, event.clientX, event.clientY);
    if (!target) return;
    const state = getZoomState(target);
    if (state.targetScale <= 1) return;

    event.stopPropagation();
    target.viewportEl.setAttribute('data-bf-dragging', 'true');
    try { target.viewportEl.setPointerCapture(event.pointerId); } catch {}
    mouseDragState = {
      viewportEl: target.viewportEl,
      state,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      moved: false
    };
  }

  function endMouseDrag(event) {
    if (!mouseDragState || event.pointerId !== mouseDragState.pointerId) return;
    try { mouseDragState.viewportEl.releasePointerCapture(event.pointerId); } catch {}
    mouseDragState.viewportEl.removeAttribute('data-bf-dragging');
    const wasMoved = mouseDragState.moved;
    const vp = mouseDragState.viewportEl;
    mouseDragState = null;
    if (wasMoved) {
      setTimeout(() => {
        if (suppressClickViewport === vp) suppressClickViewport = null;
      }, 60);
    }
  }

  // Suppress click after >4px drag so dragging doesn't open/close lightbox
  function onZoomClick(event) {
    if (event.target instanceof Element) {
      const badge = event.target.closest('.bf-zoom-badge');
      if (badge) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        const vp = badge.closest('[data-bf-zoom-viewport="true"]');
        const st = vp ? imageZoomState.get(vp) : null;
        if (st) resetViewportZoom(vp, st, false);
        return;
      }
    }
    if (suppressClickViewport && event.target instanceof Node && suppressClickViewport.contains(event.target)) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      suppressClickViewport = null;
      return;
    }
    // Reset lightbox zoom only for genuine prev/next slide controls: an
    // arrow/chevron icon (data-icon/use name, language-proof). Icon-only
    // Share/Download/Grok modal buttons must never reset zoom, so there is
    // deliberately no generic "icon-only button" fallback here.
    if (isZoomEnabled() && event.target instanceof Element) {
      const selectors = getSelectorsFn();
      const modal = selectors.modal ? event.target.closest(selectors.modal) : event.target.closest('[aria-modal="true"]');
      const navBtn = modal ? event.target.closest('button') : null;
      if (
        navBtn &&
        modal.contains(navBtn) &&
        !navBtn.closest('[data-engagement-action], [data-testid="reply"], [data-testid="like"], [data-testid="retweet"], [data-testid="bookmark"], [data-testid="share"], [data-testid="download"], article, .bf-zoom-badge, [aria-haspopup="menu"]') &&
        navBtn.querySelector('svg[data-icon*="arrow" i], svg[data-icon*="chevron" i], use[href*="arrow" i], use[href*="chevron" i]')
      ) {
        for (const vp of Array.from(activeZoomedViewports)) {
          const st = imageZoomState.get(vp);
          if (st?.isLightbox) resetViewportZoom(vp, st, true);
        }
      }
    }
  }

  // Adapter 4b: Touchscreens (2-finger pinch+pan & 1-finger pan when zoomed)
  function onZoomTouchStart(event) {
    if (!isZoomEnabled()) return;
    if (event.touches.length === 2) {
      const t1 = event.touches[0];
      const t2 = event.touches[1];
      const midX = (t1.clientX + t2.clientX) / 2;
      const midY = (t1.clientY + t2.clientY) / 2;
      const target = resolveActiveZoomTarget(event.target) || resolveZoomTarget(event.target, midX, midY);
      if (!target) return;
      event.preventDefault();
      const state = getZoomState(target);
      touchGestureState = {
        mode: 'pinch',
        viewportEl: target.viewportEl,
        state,
        startDist: Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY),
        startScale: state.targetScale,
        lastMidX: midX,
        lastMidY: midY
      };
    } else if (event.touches.length === 1) {
      if (activeZoomedViewports.size === 0) return;
      const t = event.touches[0];
      const target = resolveActiveZoomTarget(event.target) || resolveZoomTarget(event.target, t.clientX, t.clientY);
      if (!target) return;
      const state = getZoomState(target);
      if (state.targetScale <= 1) return; // Native vertical scroll at 1x
      event.stopPropagation();
      touchGestureState = {
        mode: 'pan',
        viewportEl: target.viewportEl,
        state,
        lastX: t.clientX,
        lastY: t.clientY
      };
    }
  }

  function onZoomTouchMove(event) {
    if (!isZoomEnabled() || !touchGestureState) return;
    const { viewportEl, state } = touchGestureState;
    if (touchGestureState.mode === 'pinch' && event.touches.length === 2) {
      event.preventDefault();
      event.stopPropagation();
      const t1 = event.touches[0];
      const t2 = event.touches[1];
      const midX = (t1.clientX + t2.clientX) / 2;
      const midY = (t1.clientY + t2.clientY) / 2;
      const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      if (touchGestureState.startDist > 0) {
        const nextScale = touchGestureState.startScale * (dist / touchGestureState.startDist);
        zoomAt(viewportEl, state, nextScale, midX, midY, true);
      }
      panBy(viewportEl, state, midX - touchGestureState.lastMidX, midY - touchGestureState.lastMidY, true);
      touchGestureState.lastMidX = midX;
      touchGestureState.lastMidY = midY;
    } else if (touchGestureState.mode === 'pan' && event.touches.length === 1 && state.targetScale > 1) {
      event.preventDefault();
      event.stopPropagation();
      const t = event.touches[0];
      panBy(viewportEl, state, t.clientX - touchGestureState.lastX, t.clientY - touchGestureState.lastY, true);
      touchGestureState.lastX = t.clientX;
      touchGestureState.lastY = t.clientY;
    }
  }

  function endTouchGesture(event) {
    if (!touchGestureState) return;
    if (!event.touches || event.touches.length === 0) {
      if (touchGestureState.state.targetScale < 1.04) {
        resetViewportZoom(touchGestureState.viewportEl, touchGestureState.state, false);
      }
      touchGestureState = null;
    }
  }

  // Prevent native ghost image drag while panning zoomed photos
  function onZoomDragStart(event) {
    if (activeZoomedViewports.size === 0 || !(event.target instanceof Element)) return;
    if (event.target.closest?.('[data-bf-zoom-viewport="true"]')) {
      event.preventDefault();
    }
  }

  function onZoomWindowBlur() {
    isSafariGesturing = false;
    safariTargetViewport = null;
    touchGestureState = null;
    suppressClickViewport = null;
    wheelTargetCache = null;
    if (mouseDragState) {
      mouseDragState.viewportEl?.removeAttribute('data-bf-dragging');
      mouseDragState = null;
    }
  }

  // Timeline photos reset on pointerleave; split-screen lightbox stays locked so user can scroll replies
  function onZoomPointerLeave(event) {
    if (!(event.target instanceof Element)) return;
    if (!event.target.matches?.('[data-bf-zoom-viewport="true"]')) return;
    if (wheelTargetCache && event.target === wheelTargetCache.viewportEl) wheelTargetCache = null;
    const vp = event.target;
    const state = imageZoomState.get(vp);
    if (!state || state.isLightbox || mouseDragState || touchGestureState || isSafariGesturing) return;
    if (state.targetScale > 1) resetViewportZoom(vp, state, false);
  }

  function onZoomDblClick(event) {
    if (!isZoomEnabled()) return;
    const modalSel = getSelectorsFn().modal || '[aria-modal="true"]';
    const inModal = event.target instanceof Element && Boolean(event.target.closest(modalSel));
    if (activeZoomedViewports.size === 0 && !inModal) return;
    const target = resolveActiveZoomTarget(event.target) || resolveZoomTarget(event.target, event.clientX, event.clientY);
    if (!target) return;
    const state = getZoomState(target);
    if (state.targetScale > 1) {
      event.preventDefault();
      event.stopPropagation();
      resetViewportZoom(target.viewportEl, state, false);
    } else if (target.isLightbox) {
      event.preventDefault();
      event.stopPropagation();
      zoomAt(target.viewportEl, state, 2.2, event.clientX, event.clientY, false);
    }
  }

  // Two-step Escape + ArrowLeft/ArrowRight slide reset in capture phase
  function onZoomKeyDown(event) {
    if (!isZoomEnabled()) return;
    const activeEl = document.activeElement;
    if (
      activeEl && (
        activeEl.tagName === 'INPUT' ||
        activeEl.tagName === 'TEXTAREA' ||
        activeEl.isContentEditable ||
        activeEl.closest?.('[contenteditable="true"]')
      )
    ) return;
    if (event.key === 'Escape' && activeZoomedViewports.size > 0) {
      event.preventDefault();
      event.stopImmediatePropagation();
      resetAllZoomedViewports(false);
      return;
    }
    if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && activeZoomedViewports.size > 0) {
      for (const vp of Array.from(activeZoomedViewports)) {
        const st = imageZoomState.get(vp);
        if (st?.isLightbox) resetViewportZoom(vp, st, true);
      }
    }
  }

  function syncZoomListeners(shouldBeActive) {
    if (shouldBeActive && !zoomListenersAttached) {
      zoomListenersAttached = true;
      window.addEventListener('resize', onZoomResize, { passive: true });
      document.addEventListener('wheel', onZoomWheel, { capture: true, passive: false });
      document.addEventListener('gesturestart', onZoomGestureStart, { capture: true, passive: false });
      document.addEventListener('gesturechange', onZoomGestureChange, { capture: true, passive: false });
      document.addEventListener('gestureend', onZoomGestureEnd, { capture: true, passive: false });
      document.addEventListener('pointermove', onZoomPointerMove, { capture: true, passive: true });
      document.addEventListener('pointerdown', onZoomPointerDown, { capture: true, passive: true });
      document.addEventListener('pointerup', endMouseDrag, { capture: true, passive: true });
      document.addEventListener('pointercancel', endMouseDrag, { capture: true, passive: true });
      document.addEventListener('click', onZoomClick, { capture: true });
      document.addEventListener('touchstart', onZoomTouchStart, { capture: true, passive: false });
      document.addEventListener('touchmove', onZoomTouchMove, { capture: true, passive: false });
      document.addEventListener('touchend', endTouchGesture, { capture: true, passive: true });
      document.addEventListener('touchcancel', endTouchGesture, { capture: true, passive: true });
      document.addEventListener('dragstart', onZoomDragStart, { capture: true, passive: false });
      window.addEventListener('blur', onZoomWindowBlur, { passive: true });
      document.addEventListener('pointerleave', onZoomPointerLeave, { capture: true, passive: true });
      document.addEventListener('dblclick', onZoomDblClick, { capture: true });
      document.addEventListener('keydown', onZoomKeyDown, { capture: true });
    } else if (!shouldBeActive && zoomListenersAttached) {
      zoomListenersAttached = false;
      window.removeEventListener('resize', onZoomResize);
      document.removeEventListener('wheel', onZoomWheel, { capture: true });
      document.removeEventListener('gesturestart', onZoomGestureStart, { capture: true });
      document.removeEventListener('gesturechange', onZoomGestureChange, { capture: true });
      document.removeEventListener('gestureend', onZoomGestureEnd, { capture: true });
      document.removeEventListener('pointermove', onZoomPointerMove, { capture: true });
      document.removeEventListener('pointerdown', onZoomPointerDown, { capture: true });
      document.removeEventListener('pointerup', endMouseDrag, { capture: true });
      document.removeEventListener('pointercancel', endMouseDrag, { capture: true });
      document.removeEventListener('click', onZoomClick, { capture: true });
      document.removeEventListener('touchstart', onZoomTouchStart, { capture: true });
      document.removeEventListener('touchmove', onZoomTouchMove, { capture: true });
      document.removeEventListener('touchend', endTouchGesture, { capture: true });
      document.removeEventListener('touchcancel', endTouchGesture, { capture: true });
      document.removeEventListener('dragstart', onZoomDragStart, { capture: true });
      window.removeEventListener('blur', onZoomWindowBlur);
      document.removeEventListener('pointerleave', onZoomPointerLeave, { capture: true });
      document.removeEventListener('dblclick', onZoomDblClick, { capture: true });
      document.removeEventListener('keydown', onZoomKeyDown, { capture: true });
      onZoomWindowBlur();
      // Self-contained disable: snap-reset every zoomed viewport instead of
      // relying on an external resetAll caller.
      wheelTargetCache = null;
      resetAllZoomedViewports(true);
    }
  }

  // === SECTION: Public API ===

  globalThis.BarefeedZoom = {
    init({ getSettings, getSelectors } = {}) {
      if (typeof getSettings === 'function') getSettingsFn = getSettings;
      if (typeof getSelectors === 'function') getSelectorsFn = getSelectors;
    },
    syncListeners: syncZoomListeners,
    resetAll: resetAllZoomedViewports,
    pruneDisconnected() {
      for (const vp of Array.from(activeZoomedViewports)) {
        const st = imageZoomState.get(vp);
        if (!st || !vp.isConnected) {
          if (st) {
            if (st.rafId) {
              cancelAnimationFrame(st.rafId);
              st.rafId = 0;
            }
            if (st.badgeTimer) {
              clearTimeout(st.badgeTimer);
              st.badgeTimer = null;
            }
            removeHdOverlay(st);
          }
          if (wheelTargetCache?.viewportEl === vp) wheelTargetCache = null;
          activeZoomedViewports.delete(vp);
          continue;
        }
        if (st.imgEl) {
          // Canonical compare (format/name stripped): React query-only
          // swaps keep zoom; a genuinely different photo resets it.
          const nowCanon = canonicalMediaUrl(st.imgEl.src || '');
          const srcCanon = canonicalMediaUrl(st.sourceSrc || st.lastSrc || '');
          if (nowCanon && srcCanon && nowCanon !== srcCanon) {
            resetViewportZoom(vp, st, true);
          } else if (nowCanon) {
            st.sourceSrc = nowCanon;
            st.lastSrc = st.imgEl.src;
          }
        }
      }
    }
  };
})();
