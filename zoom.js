(() => {
  'use strict';

  // === SECTION: Zoom Config & State ===

  let getSettingsFn = () => ({});
  let getSelectorsFn = () => ({
    cell: '[data-testid="cellInnerDiv"], li[data-index]',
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

  function prefersReducedMotion() {
    return Boolean(reducedMotionMq?.matches);
  }

  // === SECTION: Target Resolution & Viewport State ===

  function collectMediaEls(scope) {
    const raw = Array.from(scope.querySelectorAll('div[style*="background-image"], img'));
    return raw.filter((el) => {
      if (raw.some((other) => other !== el && other.contains(el))) return false;
      if (el instanceof HTMLImageElement && (/\/profile_images\/|\/emoji\//i.test(el.src || '') || el.closest('.x-avatar, [data-testid^="UserAvatar-Container"]'))) {
        return false;
      }
      return true;
    });
  }

  function resolveZoomTarget(node, clientX, clientY) {
    if (!(node instanceof Element)) return null;
    if (node.closest('button, [role="button"], [data-testid="tweetText"], [data-testid="User-Name"], [data-testid="videoPlayer"]')) return null;

    const selectors = getSelectorsFn();
    const settings = getSettingsFn();

    // 1. Timeline / inline post photo (classic [data-testid="tweetPhoto"] or new-UI a[href*="/photo/"])
    const photoWrap = node.closest('[data-testid="tweetPhoto"]') || node.closest('article a[href*="/photo/"]');
    if (photoWrap && !photoWrap.querySelector('video')) {
      const img = photoWrap.querySelector('img[src*="pbs.twimg.com/media"]') || photoWrap.querySelector('img');
      if (!img) return null;
      if (photoWrap.closest('[data-testid^="UserAvatar-Container"]') || /\/emoji\/|\/profile_images\//i.test(img.src || '')) return null;
      if (photoWrap.clientWidth < 48 || photoWrap.clientHeight < 48) return null;

      try {
        const filter = getComputedStyle(img).filter;
        if (filter && filter.includes('blur(')) return null;
      } catch {}
      if (!settings?.autoShowSensitiveMedia) {
        const cell = photoWrap.closest(selectors.cell);
        if (cell) {
          for (const btn of cell.querySelectorAll('button, [role="button"]')) {
            if (btn.offsetParent === null || !/^(view|show)$/i.test((btn.textContent || '').trim())) continue;
            const overlayText = btn.parentElement?.parentElement?.textContent || '';
            if (/potentially sensitive|age-restricted/i.test(overlayText)) return null;
          }
        }
      }
      return {
        viewportEl: photoWrap,
        mediaEls: collectMediaEls(photoWrap),
        imgEl: img,
        isLightbox: false
      };
    }

    // 2. Split-screen photo viewer ([aria-modal="true"] on legacy, [role="dialog"][data-slot="xds-modal-surface"] on xweb)
    const modal = node.closest(selectors.modal);
    if (modal) {
      if (node.closest('[data-testid="primaryColumn"], main, [data-testid="cellInnerDiv"], article, aside, [role="complementary"]')) {
        return null;
      }
      const imgs = modal.querySelectorAll('img[src*="pbs.twimg.com/media"]');
      for (const mediaImg of imgs) {
        if (!(mediaImg instanceof HTMLImageElement)) continue;
        if (mediaImg.closest('[data-testid="primaryColumn"], main, [data-testid^="UserAvatar-Container"]')) continue;
        const swipeWrap = mediaImg.closest('[data-testid="swipe-to-dismiss"]');
        let viewportEl = mediaImg.parentElement;
        if (viewportEl && modal.contains(viewportEl)) {
          while (
            viewportEl.parentElement &&
            viewportEl.parentElement !== modal &&
            (!swipeWrap || viewportEl.parentElement !== swipeWrap) &&
            viewportEl.parentElement.querySelectorAll('img[src*="pbs.twimg.com/media"]').length === 1 &&
            !viewportEl.parentElement.querySelector('img[src*="profile_images"], .x-avatar, [data-testid^="UserAvatar-Container"], article, main, aside, [role="complementary"]')
          ) {
            viewportEl = viewportEl.parentElement;
          }
        }
        if (!viewportEl) viewportEl = swipeWrap || mediaImg.parentElement;
        if (!viewportEl) continue;
        const r = viewportEl.getBoundingClientRect();
        if (r.width < 48 || r.height < 48) continue;
        if (typeof clientX === 'number' && typeof clientY === 'number') {
          if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) continue;
        }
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
        highResState: 'idle',
        upgradedSrc: '',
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
      if (target.imgEl?.src && target.imgEl.src !== state.upgradedSrc && target.imgEl.src !== state.lastSrc) {
        state.lastSrc = target.imgEl.src;
        state.upgradeGen += 1;
        state.highResState = 'idle';
        state.upgradedSrc = '';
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

  function onZoomResize() {
    for (const vp of activeZoomedViewports) {
      const st = imageZoomState.get(vp);
      if (st) st.lastRect = null;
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
    if (state.badgeEl && state.scale > 1.05) {
      state.badgeEl.textContent = `${state.scale.toFixed(1)}×`;
    }
    activeZoomedViewports.add(viewportEl);
  }

  function showZoomBadge(viewportEl, state) {
    if (state.targetScale <= 1.05 || prefersReducedMotion()) return;
    if (!state.badgeEl) {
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
        loader.onload = () => {
          const finish = () => {
            if (!viewportEl.isConnected || state.upgradeGen !== gen) return;
            cacheUpgradedUrl(baseUrl, url);
            state.highResState = 'done';
            applyUpgradedMediaUrl(viewportEl, state, url);
          };
          if (typeof loader.decode === 'function') loader.decode().then(finish, finish);
          else finish();
        };
        loader.onerror = () => {
          if (!viewportEl.isConnected || state.upgradeGen !== gen) return;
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

  function applyUpgradedMediaUrl(viewportEl, state, nextUrl) {
    if (!viewportEl.isConnected) return;
    state.upgradedSrc = nextUrl;
    state.lastSrc = nextUrl;
    if (state.imgEl) {
      if (state.imgEl.hasAttribute('srcset')) state.imgEl.removeAttribute('srcset');
      if (state.imgEl.hasAttribute('sizes')) state.imgEl.removeAttribute('sizes');
      if (state.imgEl.src !== nextUrl) state.imgEl.src = nextUrl;
    }
    for (const el of state.mediaEls) {
      if (el instanceof HTMLElement && el.style.backgroundImage) {
        el.style.backgroundImage = `url("${nextUrl}")`;
      }
    }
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
    const rect = getViewportRect(viewportEl, state);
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
    const rect = getViewportRect(viewportEl, state);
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
    state.upgradedSrc = '';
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
      const target = resolveZoomTarget(event.target, event.clientX, event.clientY);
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
    const target = resolveZoomTarget(event.target, event.clientX, event.clientY);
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
    const target = resolveZoomTarget(event.target, event.clientX, event.clientY);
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
    // Reset lightbox zoom when clicking gallery prev/next arrows
    if (isZoomEnabled() && event.target instanceof Element) {
      const selectors = getSelectorsFn();
      const modal = selectors.modal ? event.target.closest(selectors.modal) : event.target.closest('[aria-modal="true"]');
      const navBtn = modal ? event.target.closest('button') : null;
      if (
        navBtn &&
        modal.contains(navBtn) &&
        !navBtn.closest('[data-engagement-action], [data-testid="reply"], [data-testid="like"], [data-testid="retweet"], [data-testid="bookmark"], article, [data-testid="tweet"], .bf-zoom-badge, [aria-haspopup="menu"]') &&
        (
          Boolean(navBtn.querySelector('svg[data-icon*="arrow" i], svg[data-icon*="chevron" i], use[href*="arrow" i], use[href*="chevron" i]')) ||
          (Boolean(navBtn.querySelector('svg')) && !(navBtn.textContent || '').trim() && !navBtn.closest('[role="group"]'))
        )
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
      const target = resolveZoomTarget(event.target, midX, midY);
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
      const target = resolveZoomTarget(event.target, t.clientX, t.clientY);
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
    if (mouseDragState) {
      mouseDragState.viewportEl?.removeAttribute('data-bf-dragging');
      mouseDragState = null;
    }
  }

  // Timeline photos reset on pointerleave; split-screen lightbox stays locked so user can scroll replies
  function onZoomPointerLeave(event) {
    if (!(event.target instanceof Element)) return;
    if (!event.target.matches?.('[data-bf-zoom-viewport="true"]')) return;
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
    const target = resolveZoomTarget(event.target, event.clientX, event.clientY);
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
          activeZoomedViewports.delete(vp);
          continue;
        }
        if (st.isLightbox && st.imgEl && st.lastSrc && st.imgEl.src !== st.lastSrc && st.imgEl.src !== st.upgradedSrc) {
          resetViewportZoom(vp, st, true);
        }
      }
    }
  };
})();
