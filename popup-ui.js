(() => {
  'use strict';

  // === SECTION: UI Host Bridge ===

  let host = {
    prefersReducedMotion: () => false,
    stepSpring: () => {},
    getFeatureIcon: () => '',
    replaceSvgContent: () => {},
    onRegisterTabApi: () => {},
    onSliderSweepChange: () => {},
    showFeedback: () => {}
  };

  function init(config = {}) {
    host = { ...host, ...config };
  }

  // === SECTION: Toggle Switch ===

  function createToggle({ label, checked = false, compact = false, disabled = false, onChange }) {
    const root = document.createElement('label');
    root.className = 'bf-toggle' + (compact ? ' is-compact' : '') + (disabled ? ' is-disabled' : '');

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('role', 'switch');
    input.checked = Boolean(checked);
    input.disabled = Boolean(disabled);
    input.setAttribute('aria-label', label);

    const track = document.createElement('span');
    track.className = 'bf-toggle-track';
    root.append(input, track);

    const pad = 2;
    const knobSize = compact ? 18 : 20;
    const defaultTravel = compact ? 16 : 20;
    const SPRING_K = 430;
    const SPRING_D = 31;

    let isDisabled = Boolean(disabled);
    let pointerId = null;
    let startX = 0;
    let lastX = 0;
    let lastMoveTime = 0;
    let signedVelPx = 0;
    let dragged = false;
    let suppressClick = false;
    let rafId = 0;
    let pos = input.checked ? 1 : 0;
    let vel = 0;
    let goal = pos;
    let lastSyncedChecked = input.checked;

    function getTravel() {
      const w = root.clientWidth;
      return w > 0 ? Math.max(4, w - knobSize - pad * 2) : defaultTravel;
    }

    function writeKnob(p, sx = 1, sy = 1) {
      const clampedP = Math.max(-0.06, Math.min(1.06, p));
      const x = pad + clampedP * getTravel();
      track.style.setProperty('--t-x', `${x.toFixed(2)}px`);
      track.style.setProperty('--t-sx', sx.toFixed(3));
      track.style.setProperty('--t-sy', sy.toFixed(3));
    }

    function runSpringTo(targetGoal) {
      goal = targetGoal;
      cancelAnimationFrame(rafId);
      rafId = 0;

      if (host.prefersReducedMotion() || (Math.abs(goal - pos) <= 0.001 && Math.abs(vel) <= 0.01)) {
        pos = goal;
        vel = 0;
        writeKnob(goal, 1, 1);
        return;
      }

      let prev = performance.now();

      const tick = (now) => {
        const frameDt = Math.min(0.033, Math.max(0.001, (now - prev) / 1000));
        prev = now;

        const steps = Math.max(1, Math.ceil(frameDt / 0.004));
        const subDt = frameDt / steps;
        const spring = { pos, vel };
        for (let s = 0; s < steps; s++) {
          host.stepSpring(spring, goal, SPRING_K, SPRING_D, 1, subDt);
        }
        pos = spring.pos;
        vel = spring.vel;

        const speedNorm = Math.min(1, Math.abs(vel) / 9);
        const sx = 1 + speedNorm * 0.15;
        const sy = 1 - speedNorm * 0.065;

        if (Math.abs(goal - pos) > 0.001 || Math.abs(vel) > 0.01) {
          writeKnob(pos, sx, sy);
          rafId = requestAnimationFrame(tick);
        } else {
          pos = goal;
          vel = 0;
          writeKnob(goal, 1, 1);
          rafId = 0;
        }
      };

      rafId = requestAnimationFrame(tick);
    }

    root.addEventListener('click', (e) => {
      if (isDisabled) {
        e.preventDefault();
        return;
      }
      if (suppressClick) {
        e.preventDefault();
        e.stopPropagation();
        suppressClick = false;
      }
    }, true);

    root.addEventListener('pointerdown', (e) => {
      if (isDisabled || e.button !== 0) return;
      cancelAnimationFrame(rafId);
      rafId = 0;
      vel = 0;
      pointerId = e.pointerId;
      startX = e.clientX;
      lastX = e.clientX;
      lastMoveTime = performance.now();
      signedVelPx = 0;
      dragged = false;
      if (!host.prefersReducedMotion()) writeKnob(pos, 1.07, 0.94);
      try { root.setPointerCapture(pointerId); } catch {}
    });

    root.addEventListener('pointermove', (e) => {
      if (isDisabled || pointerId !== e.pointerId) return;
      const now = performance.now();
      const dt = Math.max(0.004, (now - lastMoveTime) / 1000);
      const dx = e.clientX - startX;
      const stepDelta = e.clientX - lastX;
      lastX = e.clientX;
      lastMoveTime = now;
      signedVelPx = signedVelPx * 0.55 + (stepDelta / dt) * 0.45;

      if (!dragged && Math.abs(dx) > 2.5) {
        dragged = true;
      }
      if (dragged) {
        const travel = getTravel();
        const startPos = (input.checked ? 1 : 0) * travel;
        const nextPx = Math.max(0, Math.min(travel, startPos + dx));
        pos = nextPx / travel;
        const velNorm = Math.min(1, Math.abs(signedVelPx) / 600);
        writeKnob(pos, 1.07 + velNorm * 0.11, 0.94 - velNorm * 0.04);
      }
    });

    function finishPointer(e) {
      if (pointerId !== e.pointerId) return;
      const wasDragged = dragged;
      const travel = getTravel();
      const releaseVel = Math.max(-14, Math.min(14, signedVelPx / Math.max(1, travel)));
      pointerId = null;
      dragged = false;
      signedVelPx = 0;
      try { root.releasePointerCapture(e.pointerId); } catch {}

      if (wasDragged && !isDisabled) {
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 0);
        const projected = Math.max(0, Math.min(1, pos + releaseVel * 0.04));
        const nextChecked = projected >= 0.5;
        e.preventDefault();
        vel = releaseVel;
        if (nextChecked !== input.checked) {
          input.checked = nextChecked;
          lastSyncedChecked = input.checked;
          runSpringTo(input.checked ? 1 : 0);
          if (typeof onChange === 'function') onChange(input.checked);
        } else {
          runSpringTo(input.checked ? 1 : 0);
        }
      } else if (e.type === 'pointercancel') {
        runSpringTo(input.checked ? 1 : 0);
      } else {
        writeKnob(pos, 1, 1);
        const expectedChecked = input.checked;
        queueMicrotask(() => {
          if (input.checked === expectedChecked && !rafId && Math.abs((expectedChecked ? 1 : 0) - pos) > 0.002) {
            runSpringTo(expectedChecked ? 1 : 0);
          }
        });
      }
    }

    root.addEventListener('pointerup', finishPointer);
    root.addEventListener('pointercancel', finishPointer);

    input.addEventListener('change', () => {
      lastSyncedChecked = input.checked;
      runSpringTo(input.checked ? 1 : 0);
      if (!isDisabled && typeof onChange === 'function') onChange(input.checked);
    });

    writeKnob(pos, 1, 1);

    return {
      element: root,
      setChecked(val) {
        const nextBool = Boolean(val);
        const changed = nextBool !== lastSyncedChecked || input.checked !== nextBool;
        input.checked = nextBool;
        lastSyncedChecked = nextBool;
        if (changed) {
          runSpringTo(nextBool ? 1 : 0);
        } else if (!rafId) {
          pos = nextBool ? 1 : 0;
          vel = 0;
          writeKnob(pos, 1, 1);
        }
      },
      setDisabled(nextDisabled) {
        isDisabled = Boolean(nextDisabled);
        input.disabled = isDisabled;
        root.classList.toggle('is-disabled', isDisabled);
      },
      destroy() {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
  }

  // === SECTION: Segmented Tabs ===

  const lastPillPositions = new Map();

  function createBeuiTabs({ label, options, value, variant = 'pill', fullWidth = false, compact = false, allowUnselected = false, onChange, registerDynamic = true }) {
    const root = document.createElement('div');
    root.className = 'beui-tabs' + (compact ? ' is-compact' : '');
    root.setAttribute('data-variant', variant);
    if (fullWidth) root.setAttribute('data-full-width', '');

    const tablist = document.createElement('div');
    tablist.className = 'beui-tablist';
    tablist.setAttribute('role', 'tablist');
    tablist.setAttribute('aria-label', label);
    root.appendChild(tablist);

    const indicator = document.createElement('span');
    indicator.className = 'beui-tabs-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    tablist.appendChild(indicator);

    const STIFFNESS = 360;
    const DAMPING = 32;
    const MASS = 0.6;

    let current = value;
    let rafId = 0;
    let curX = null;
    let curW = null;
    let vx = 0;
    let vw = 0;
    let targetX = 0;
    let targetW = 0;
    let mountedAnimated = false;

    const tabs = options.map((opt) => {
      if (opt.dividerBefore) {
        const divider = document.createElement('span');
        divider.className = 'beui-tabs-divider';
        divider.setAttribute('aria-hidden', 'true');
        tablist.appendChild(divider);
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'beui-tab';
      btn.setAttribute('role', 'tab');
      if (opt.fontPreview) btn.style.fontFamily = opt.fontPreview;

      const lblSpan = document.createElement('span');
      lblSpan.className = 'bf-pill-label';
      const iconHtml = opt.icon ? host.getFeatureIcon(opt.icon) : '';
      if (iconHtml) {
        const ico = document.createElement('span');
        ico.setAttribute('aria-hidden', 'true');
        host.replaceSvgContent(ico, iconHtml);
        if (opt.iconOnly) {
          btn.classList.add('is-icon-only');
          btn.setAttribute('aria-label', opt.label);
          btn.title = opt.label;
          ico.style.cssText = 'display:inline-flex;width:14px;height:14px;';
          lblSpan.appendChild(ico);
        } else {
          ico.style.cssText = 'display:inline-flex;width:13px;height:13px;margin-right:5px;vertical-align:-2px;';
          lblSpan.append(ico, document.createTextNode(opt.label));
        }
      } else {
        lblSpan.textContent = opt.label;
      }
      btn.appendChild(lblSpan);
      btn.dataset.val = String(opt.value);
      btn.addEventListener('click', () => {
        if (opt.value !== current) {
          setValue(opt.value, true, true);
          btn.scrollIntoView({ behavior: host.prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest', inline: 'nearest' });
        }
      });
      btn.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End') return;
        e.preventDefault();
        const idx = tabs.indexOf(btn);
        let nextIdx = idx;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabs.length - 1;
        const nextBtn = tabs[nextIdx];
        if (nextBtn) {
          nextBtn.focus();
          nextBtn.scrollIntoView({ behavior: host.prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest', inline: 'nearest' });
          const nextOpt = options[nextIdx];
          if (nextOpt && nextOpt.value !== current) {
            setValue(nextOpt.value, true, true);
          }
        }
      });
      tablist.appendChild(btn);
      return btn;
    });

    function applyIndicatorRect(x, w) {
      const safeW = Math.max(0, w);
      indicator.style.setProperty('--tw', `${safeW.toFixed(2)}px`);
      indicator.style.setProperty('--tx', `${x.toFixed(2)}px`);
      lastPillPositions.set(label, { x, w: safeW, val: String(current) });
    }

    function animateIndicator() {
      cancelAnimationFrame(rafId);
      rafId = 0;

      if (host.prefersReducedMotion()) {
        curX = targetX;
        curW = targetW;
        vx = 0;
        vw = 0;
        applyIndicatorRect(targetX, targetW);
        return;
      }

      let prev = performance.now();

      const stepFrame = (now) => {
        const frameDt = Math.min(0.033, Math.max(0.001, (now - prev) / 1000));
        prev = now;

        const steps = Math.max(1, Math.ceil(frameDt / 0.004));
        const subDt = frameDt / steps;
        const sx = { pos: curX, vel: vx };
        const sw = { pos: curW, vel: vw };
        for (let s = 0; s < steps; s++) {
          host.stepSpring(sx, targetX, STIFFNESS, DAMPING, MASS, subDt);
          host.stepSpring(sw, targetW, STIFFNESS, DAMPING, MASS, subDt);
        }
        curX = sx.pos; vx = sx.vel;
        curW = sw.pos; vw = sw.vel;

        const dx = Math.abs(targetX - curX);
        const dw = Math.abs(targetW - curW);

        if (dx > 0.08 || dw > 0.08 || Math.abs(vx) > 1.5 || Math.abs(vw) > 1.5) {
          applyIndicatorRect(curX, curW);
          rafId = requestAnimationFrame(stepFrame);
        } else {
          curX = targetX;
          curW = targetW;
          vx = 0;
          vw = 0;
          applyIndicatorRect(targetX, targetW);
          rafId = 0;
        }
      };

      rafId = requestAnimationFrame(stepFrame);
    }

    function syncIndicator(animate) {
      const matched = tabs.find((b) => b.dataset.val === String(current));
      if (allowUnselected && !matched) {
        indicator.style.opacity = '0';
        return;
      }
      indicator.style.opacity = '';
      const active = matched || tabs[0];
      if (!active || !active.offsetWidth) return;
      targetX = active.offsetLeft;
      targetW = active.offsetWidth;

      if (!mountedAnimated) {
        mountedAnimated = true;
        const saved = lastPillPositions.get(label);
        if (saved && saved.w > 0 && saved.val !== String(current)) {
          curX = saved.x;
          curW = saved.w;
          applyIndicatorRect(curX, curW);
          animateIndicator();
          return;
        }
        curX = targetX;
        curW = targetW;
        applyIndicatorRect(targetX, targetW);
        return;
      }

      if (!animate) {
        if (rafId) return;
        curX = targetX;
        curW = targetW;
        vx = 0;
        vw = 0;
        applyIndicatorRect(targetX, targetW);
        return;
      }

      if (curX === null || curW === null) {
        curX = targetX;
        curW = targetW;
      }
      animateIndicator();
    }

    function setValue(nextVal, animate = true, emit = false) {
      current = nextVal;
      let anySelected = false;
      tabs.forEach((b) => {
        const selected = b.dataset.val === String(current);
        if (selected) anySelected = true;
        b.setAttribute('aria-selected', String(selected));
        b.tabIndex = selected ? 0 : -1;
      });
      if (!anySelected && tabs[0]) tabs[0].tabIndex = 0;
      syncIndicator(animate);
      if (emit && typeof onChange === 'function') onChange(current);
    }

    let tabResizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      if (tablist._bfResizeObserver) tablist._bfResizeObserver.disconnect();
      tabResizeObserver = new ResizeObserver(() => syncIndicator(false));
      tabResizeObserver.observe(tablist);
      tablist._bfResizeObserver = tabResizeObserver;
    }

    setValue(value, false, false);
    // One frame is enough: widths are stable (local font, no swap) and the
    // ResizeObserver above corrects any later shift.
    requestAnimationFrame(() => syncIndicator(true));

    const ctrlApi = {
      element: root,
      setValue(v) {
        if (String(v) === String(current)) return;
        setValue(v, true, false);
      },
      snap() { syncIndicator(false); },
      destroy() {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (tabResizeObserver) {
          tabResizeObserver.disconnect();
          tabResizeObserver = null;
        }
        if (tablist._bfResizeObserver) delete tablist._bfResizeObserver;
      }
    };
    if (registerDynamic) host.onRegisterTabApi(ctrlApi);
    return ctrlApi;
  }

  // === SECTION: Number Flow ===

  function createNumberFlow(container, unit = '') {
    const digitsWrap = document.createElement('span');
    digitsWrap.className = 'nf-digits';
    digitsWrap.setAttribute('aria-hidden', 'true');

    const unitSpan = document.createElement('span');
    unitSpan.className = 'nf-unit';
    unitSpan.setAttribute('aria-hidden', 'true');
    unitSpan.textContent = unit;

    container.append(digitsWrap, unitSpan);

    let lastPattern = '';
    let slots = [];

    function buildStrip(digit) {
      const col = document.createElement('span');
      col.className = 'nf-col';
      const strip = document.createElement('span');
      strip.className = 'nf-strip';
      strip.style.setProperty('--d', digit);
      for (let i = 0; i <= 9; i++) {
        const s = document.createElement('span');
        s.textContent = String(i);
        strip.appendChild(s);
      }
      col.appendChild(strip);
      return { col, strip };
    }

    return function setNumber(str) {
      container.setAttribute('aria-label', `${str}${unit}`);
      const pattern = str.replace(/\d/g, '#');
      if (pattern === lastPattern && slots.length === str.length) {
        for (let i = 0; i < str.length; i++) {
          if (slots[i].strip) slots[i].strip.style.setProperty('--d', str[i]);
        }
        return;
      }

      lastPattern = pattern;
      slots = [];
      digitsWrap.replaceChildren();
      for (const ch of str) {
        if (ch >= '0' && ch <= '9') {
          const prevDigit = Math.max(0, Number(ch) - 1);
          const item = buildStrip(prevDigit);
          digitsWrap.appendChild(item.col);
          slots.push(item);
          requestAnimationFrame(() => item.strip.style.setProperty('--d', ch));
        } else {
          const dot = document.createElement('span');
          dot.className = 'nf-dot';
          dot.textContent = ch;
          digitsWrap.appendChild(dot);
          slots.push({ col: dot, strip: null });
        }
      }
    };
  }

  // === SECTION: Wake Slider ===

  /* Wake slider (bencho.dev/blocks/wake-slider, MIT): each bar holds energy
     from the drag speed when crossed; energy decays every frame so the wake
     tails off behind the hand. Heights go straight to transforms. */
  function createWakeSlider({ label, iconHtml, min, max, step = 1, value, defaultVal, unit = '', bars, wake = 60, onChange }) {
    const H = 20;
    const totalSteps = Math.max(1, Math.round((max - min) / step));
    const barCount = typeof bars === 'number' ? bars : totalSteps + 1;
    const resetTarget = typeof defaultVal === 'number' ? defaultVal : Number(value);
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

    const row = document.createElement('div');
    row.className = 'row stacked';

    const header = document.createElement('div');
    header.className = 'wks-header';

    const mainLeft = document.createElement('div');
    mainLeft.className = 'row-main';
    if (iconHtml) {
      const iconSpan = document.createElement('span');
      iconSpan.className = 'row-icon';
      iconSpan.setAttribute('aria-hidden', 'true');
      host.replaceSvgContent(iconSpan, iconHtml);
      mainLeft.appendChild(iconSpan);
    }
    const title = document.createElement('span');
    title.className = 'row-label';
    title.textContent = label;
    mainLeft.appendChild(title);
    header.appendChild(mainLeft);

    const wks = document.createElement('div');
    wks.className = 'wks';

    const track = document.createElement('div');
    track.className = 'wks-track';
    track.setAttribute('role', 'slider');
    track.setAttribute('tabindex', '0');
    track.setAttribute('aria-label', label);
    track.setAttribute('aria-valuemin', String(min));
    track.setAttribute('aria-valuemax', String(max));
    track.style.height = `${Math.round(H * 2.6)}px`;

    const barEls = [];
    const energy = new Float32Array(barCount);
    const barAtRest = new Uint8Array(barCount);
    barAtRest.fill(1);
    let down = false;
    let pointerId = null;
    let trackRect = null;
    let lastX = 0;
    let lastT = 0;
    let speed = 0;
    let raf = 0;
    let at = clamp((Number(value) - min) / Math.max(1e-9, max - min), 0, 1);
    let current = Number(value);
    let lastEmitted = current;
    let emitTimer = 0;
    let resetPulseTimer = 0;

    for (let i = 0; i < barCount; i++) {
      const b = document.createElement('span');
      b.className = 'wks-bar';
      b.setAttribute('aria-hidden', 'true');
      track.appendChild(b);
      barEls.push(b);
    }

    const valBtn = document.createElement('button');
    valBtn.type = 'button';
    valBtn.className = 'wks-value';
    valBtn.title = `Click to reset to ${formatNum(resetTarget)}${unit}`;
    const setFlowNumber = createNumberFlow(valBtn, unit);

    wks.append(track, valBtn);
    row.append(header, wks);

    function formatNum(n) {
      return Number.isInteger(step) ? String(Math.round(n)) : n.toFixed(1);
    }

    function emitChange(val, immediate = false) {
      if (immediate) {
        clearTimeout(emitTimer);
        emitTimer = 0;
        if (val !== lastEmitted) {
          lastEmitted = val;
          onChange(val);
        }
        return;
      }
      if (emitTimer) return;
      emitTimer = setTimeout(() => {
        emitTimer = 0;
        if (current !== lastEmitted) {
          lastEmitted = current;
          onChange(current);
        }
      }, 45);
    }

    function flushPendingEmit() {
      if (!emitTimer) return;
      clearTimeout(emitTimer);
      emitTimer = 0;
      if (current !== lastEmitted) {
        lastEmitted = current;
        onChange(current);
      }
    }

    // Closing the popup mid-drag must not lose the pending debounced value:
    // flush synchronously when the page hides. (destroy() also flushes, but
    // popup teardown never calls it.)
    function flushOnHide() {
      flushPendingEmit();
    }
    function flushOnVisibilityChange() {
      if (document.visibilityState === 'hidden') flushPendingEmit();
    }
    window.addEventListener('pagehide', flushOnHide);
    document.addEventListener('visibilitychange', flushOnVisibilityChange);

    function paintBars() {
      const lit = Math.round(at * (barCount - 1));
      for (let i = 0; i < barEls.length; i++) {
        if (current > min && i <= lit) barEls[i].setAttribute('data-on', 'true');
        else barEls[i].removeAttribute('data-on');
      }
      track.setAttribute('aria-valuenow', String(current));
      setFlowNumber(formatNum(current));
    }

    function loop() {
      if (raf || host.prefersReducedMotion()) return;
      let prev = performance.now();
      const run = (now) => {
        const dt = Math.min(0.05, (now - prev) / 1000);
        prev = now;
        let live = false;
        const fall = Math.exp(-dt * 6.5);
        for (let i = 0; i < energy.length; i++) {
          energy[i] *= fall;
          if (energy[i] < 0.002) energy[i] = 0;
          else live = true;
          const b = barEls[i];
          if (b) {
            const e = energy[i];
            if (e === 0) {
              if (!barAtRest[i]) {
                b.style.transform = 'translateZ(0) scale3d(1, 1, 1)';
                barAtRest[i] = 1;
              }
            } else {
              barAtRest[i] = 0;
              /* up to 2.6 times as tall at full energy */
              const sy = (1 + e * 1.6).toFixed(3);
              b.style.transform = `translateZ(0) scale3d(1, ${sy}, 1)`;
            }
          }
        }
        raf = live || down ? requestAnimationFrame(run) : 0;
      };
      raf = requestAnimationFrame(run);
    }

    /* move the value to a fraction, waking every bar it passes */
    function to(f, speed, immediateEmit = false) {
      f = clamp(f, 0, 1);
      const fromBar = Math.round(at * (barCount - 1));
      at = f;
      const toBar = Math.round(at * (barCount - 1));

      /* how hard: drag speed through a saturating curve, scaled by the knob */
      const push = (1 - Math.exp(-speed / 900)) * (wake / 60);
      const lo = Math.min(fromBar, toBar), hi = Math.max(fromBar, toBar);
      for (let i = lo; i <= hi; i++) energy[i] = Math.max(energy[i], push);

      const rawVal = min + f * (max - min);
      const snapped = Math.round(rawVal / step) * step;
      current = Number(clamp(snapped, min, max).toFixed(2));
      paintBars();
      emitChange(current, immediateEmit);
      loop();
    }

    function frac(clientX) {
      const r = trackRect || track.getBoundingClientRect();
      return clamp((clientX - r.left) / Math.max(1, r.width), 0, 1);
    }

    track.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      try { track.setPointerCapture(e.pointerId); } catch {}
      trackRect = track.getBoundingClientRect();
      pointerId = e.pointerId;
      down = true;
      host.onSliderSweepChange(true);
      lastX = e.clientX;
      lastT = performance.now();
      speed = 0;

      to(frac(e.clientX), 0, false);
      loop();
    });

    track.addEventListener('pointermove', (e) => {
      if (!down || pointerId !== e.pointerId) return;
      const now = performance.now();
      const dt = Math.max(0.008, (now - lastT) / 1000);
      /* speed smoothed so one jittery frame cannot fake a fling */
      const v = Math.abs(e.clientX - lastX) / dt;
      speed = speed * 0.5 + v * 0.5;
      lastX = e.clientX;
      lastT = now;

      to(frac(e.clientX), speed, false);
    });

    function stopSweep(e) {
      if (pointerId !== null && e && e.pointerId !== pointerId) return;
      down = false;
      host.onSliderSweepChange(false);
      pointerId = null;
      trackRect = null;
      if (e && typeof e.pointerId === 'number') {
        try { track.releasePointerCapture(e.pointerId); } catch {}
      }
      emitChange(current, true);
      loop();
    }

    track.addEventListener('pointerup', stopSweep);
    track.addEventListener('pointercancel', stopSweep);

    track.addEventListener('keydown', (e) => {
      const mult = e.shiftKey ? 10 : 1;
      const delta = step * mult;
      let next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = current + delta;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = current - delta;
      if (e.key === 'Home') next = min;
      if (e.key === 'End') next = max;
      if (next === null) return;
      e.preventDefault();
      const clampedNext = Number(clamp(next, min, max).toFixed(2));
      /* a key press is a small, quick step: a little wake */
      to((clampedNext - min) / Math.max(1e-9, max - min), 600, true);
    });

    valBtn.addEventListener('click', () => {
      if (current === resetTarget) return;
      const clampedReset = Number(clamp(resetTarget, min, max).toFixed(2));
      to((clampedReset - min) / Math.max(1e-9, max - min), 600, true);
      valBtn.classList.add('just-reset');
      clearTimeout(resetPulseTimer);
      resetPulseTimer = setTimeout(() => valBtn.classList.remove('just-reset'), 240);
      host.showFeedback(`Reset to ${formatNum(clampedReset)}${unit}`);
    });

    paintBars();

    return {
      element: row,
      setValue(v) {
        const nextVal = Number(clamp(Number(v), min, max).toFixed(2));
        if (nextVal === current) return;
        const nextAt = (nextVal - min) / Math.max(1e-9, max - min);
        if (down) {
          current = nextVal;
          at = nextAt;
          paintBars();
        } else {
          at = nextAt;
          current = nextVal;
          lastEmitted = nextVal;
          paintBars();
        }
      },
      destroy() {
        cancelAnimationFrame(raf);
        raf = 0;
        clearTimeout(resetPulseTimer);
        resetPulseTimer = 0;
        window.removeEventListener('pagehide', flushOnHide);
        document.removeEventListener('visibilitychange', flushOnVisibilityChange);
        flushPendingEmit();
      }
    };
  }

  // === SECTION: Rolling Counter ===

  /* Rolling counter (bencho.dev/blocks/rolling-counter): odometer digit roll,
     tap/hold-to-accelerate +/- steppers, click-to-reset, and bound bump. */
  function createRollingCounter({ label, iconHtml, min, max, step = 1, value, defaultVal, unit = '', onChange }) {
    const clamp = (v) => Math.min(max, Math.max(min, v));
    const snap = (v) => {
      const n = Math.round((clamp(v) - min) / step) * step + min;
      return Number(n.toFixed(4));
    };
    const formatNum = (n) => (Number.isInteger(step) ? String(Math.round(n)) : n.toFixed(1));
    const resetTarget = typeof defaultVal === 'number' ? snap(defaultVal) : snap(min);

    const row = document.createElement('div');
    row.className = 'row';

    const mainLeft = document.createElement('div');
    mainLeft.className = 'row-main';
    if (iconHtml) {
      const iconSpan = document.createElement('span');
      iconSpan.className = 'row-icon';
      iconSpan.setAttribute('aria-hidden', 'true');
      host.replaceSvgContent(iconSpan, iconHtml);
      mainLeft.appendChild(iconSpan);
    }
    const title = document.createElement('span');
    title.className = 'row-label';
    title.textContent = label;
    mainLeft.appendChild(title);

    const counter = document.createElement('div');
    counter.className = 'bf-counter';

    const decBtn = document.createElement('button');
    decBtn.type = 'button';
    decBtn.className = 'bf-counter-btn';
    decBtn.setAttribute('aria-label', `Decrease ${label}`);
    decBtn.textContent = '−';

    const readout = document.createElement('button');
    readout.type = 'button';
    readout.className = 'bf-counter-readout';
    readout.setAttribute('role', 'spinbutton');
    readout.setAttribute('aria-label', label);
    readout.setAttribute('aria-valuemin', String(min));
    readout.setAttribute('aria-valuemax', String(max));
    readout.title = `Click to reset to ${formatNum(resetTarget)}${unit}`;

    const setFlowNumber = createNumberFlow(readout, unit);

    const incBtn = document.createElement('button');
    incBtn.type = 'button';
    incBtn.className = 'bf-counter-btn';
    incBtn.setAttribute('aria-label', `Increase ${label}`);
    incBtn.textContent = '+';

    counter.append(decBtn, readout, incBtn);
    row.append(mainLeft, counter);

    let current = snap(Number(value));
    let lastEmitted = current;
    let holdTimer = 0;
    let holdStart = 0;
    let emitTimer = 0;
    let bumpTimer = 0;

    function triggerBump(dir) {
      if (host.prefersReducedMotion()) return;
      counter.style.setProperty('--bump-x', `${dir * 3}px`);
      counter.classList.add('is-bumping');
      clearTimeout(bumpTimer);
      bumpTimer = setTimeout(() => counter.classList.remove('is-bumping'), 140);
    }

    function paint() {
      const txt = formatNum(current);
      setFlowNumber(txt);
      readout.setAttribute('aria-valuenow', String(current));
      readout.setAttribute('aria-valuetext', `${txt}${unit}`);
      decBtn.disabled = current <= min;
      incBtn.disabled = current >= max;
    }

    function emitChange(immediate = false) {
      clearTimeout(emitTimer);
      if (immediate) {
        if (current !== lastEmitted) {
          lastEmitted = current;
          onChange(current);
        }
        return;
      }
      emitTimer = setTimeout(() => {
        if (current !== lastEmitted) {
          lastEmitted = current;
          onChange(current);
        }
      }, 60);
    }

    function stepBy(delta, immediate = true) {
      const next = snap(current + delta);
      if (next === current) {
        triggerBump(delta > 0 ? 1 : -1);
        return false;
      }
      current = next;
      paint();
      emitChange(immediate);
      return true;
    }

    function stopHold() {
      clearTimeout(holdTimer);
      holdTimer = 0;
    }

    function bindHoldButton(btn, dir) {
      let didStep = false;
      const tick = () => {
        if (!stepBy(dir * step, false)) {
          stopHold();
          return;
        }
        const elapsed = performance.now() - holdStart;
        const interval = Math.max(55, 130 - Math.floor(elapsed / 120) * 12);
        holdTimer = setTimeout(tick, interval);
      };

      btn.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || btn.disabled) return;
        e.preventDefault();
        stopHold();
        didStep = true;
        stepBy(dir * step, false);
        holdStart = performance.now();
        holdTimer = setTimeout(tick, 340);
      });

      const endHold = () => {
        if (!didStep) return;
        didStep = false;
        stopHold();
        emitChange(true);
      };
      btn.addEventListener('pointerup', endHold);
      btn.addEventListener('pointercancel', endHold);
      btn.addEventListener('pointerleave', endHold);

      btn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          stepBy(dir * step, true);
        }
      });
    }

    bindHoldButton(decBtn, -1);
    bindHoldButton(incBtn, 1);

    readout.addEventListener('click', () => {
      if (current === resetTarget) return;
      current = resetTarget;
      paint();
      emitChange(true);
    });

    readout.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); stepBy(step, true); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); stepBy(-step, true); }
      else if (e.key === 'Home') { e.preventDefault(); current = min; paint(); emitChange(true); }
      else if (e.key === 'End') { e.preventDefault(); current = max; paint(); emitChange(true); }
    });

    const flushOnHide = () => emitChange(true);
    const flushOnVis = () => { if (document.visibilityState === 'hidden') emitChange(true); };
    window.addEventListener('pagehide', flushOnHide);
    document.addEventListener('visibilitychange', flushOnVis);

    paint();

    return {
      element: row,
      setValue(v) {
        const nextVal = snap(Number(v));
        if (nextVal !== current) {
          current = nextVal;
          lastEmitted = nextVal;
          paint();
        }
      },
      destroy() {
        stopHold();
        clearTimeout(emitTimer);
        clearTimeout(bumpTimer);
        window.removeEventListener('pagehide', flushOnHide);
        document.removeEventListener('visibilitychange', flushOnVis);
        emitChange(true);
      }
    };
  }

  // === SECTION: Public API ===

  globalThis.BarefeedPopupUI = {
    init,
    createToggle,
    createBeuiTabs,
    createNumberFlow,
    createWakeSlider,
    createRollingCounter
  };
})();
