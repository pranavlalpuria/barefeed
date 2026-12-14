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
    requestAnimationFrame(() => {
      syncIndicator(true);
      requestAnimationFrame(() => syncIndicator(true));
    });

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

  // === SECTION: Rolling Counter ===
  /* Odometer-style stepper: minus / rolling digits / plus. The real number
     input stays the model (typed values, Enter/Escape, aria) and only hides
     while focused, so typing shows plain text but stepping and dragging
     show digits rolling column by column (45ms stagger, like the wake
     slider's NumberFlow). Hold +/− to repeat faster; drag the number up
     or down (with a fling) to scrub. Stepping clamps to [min, max];
     typing is left alone here and validated by the caller on Start. */

  function createRollingCounter({
    label = 'Minutes',
    min = 1,
    max = 480,
    initial = null,
    unit = 'min',
    inputId = '',
    describedBy = '',
    onChange
  } = {}) {
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const clampStep = (v) => clamp(Math.round(v), min, max);

    const root = document.createElement('div');
    root.className = 'rc';
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', `Custom session length in ${label.toLowerCase()}`);

    const minusBtn = document.createElement('button');
    minusBtn.type = 'button';
    minusBtn.className = 'rc-btn rc-minus';
    minusBtn.setAttribute('aria-label', `Decrease ${label.toLowerCase()}`);
    minusBtn.textContent = '−';

    const display = document.createElement('div');
    display.className = 'rc-display';

    const face = document.createElement('span');
    face.className = 'rc-face';
    face.setAttribute('aria-hidden', 'true');

    const digitsWrap = document.createElement('span');
    digitsWrap.className = 'nf-digits rc-digits';

    const emptySpan = document.createElement('span');
    emptySpan.className = 'rc-empty';
    emptySpan.textContent = '–';

    const unitSpan = document.createElement('span');
    unitSpan.className = 'rc-unit';
    unitSpan.textContent = unit;

    face.append(digitsWrap, emptySpan, unitSpan);

    const input = document.createElement('input');
    input.type = 'number';
    input.className = 'rc-input session-custom-input';
    input.inputMode = 'numeric';
    input.min = String(min);
    input.max = String(max);
    input.step = '1';
    input.placeholder = 'e.g. 20';
    input.setAttribute('aria-label', label);
    if (inputId) input.id = inputId;
    if (describedBy) input.setAttribute('aria-describedby', describedBy);

    const plusBtn = document.createElement('button');
    plusBtn.type = 'button';
    plusBtn.className = 'rc-btn rc-plus';
    plusBtn.setAttribute('aria-label', `Increase ${label.toLowerCase()}`);
    plusBtn.textContent = '+';

    display.append(face, input);
    root.append(minusBtn, display, plusBtn);

    // Three fixed columns (hundreds, tens, ones) so the box never jumps
    // width; leading columns hide below 100 / 10. Each strip holds 0-9
    // three times so a column can roll either way from its middle copy.
    const cols = [];
    const initNum = initial === null || !Number.isFinite(Number(initial))
      ? 0
      : clamp(Math.round(Number(initial)), 0, 999);
    const initDigits = [Math.floor(initNum / 100) % 10, Math.floor(initNum / 10) % 10, initNum % 10];
    for (let c = 0; c < 3; c++) {
      const col = document.createElement('span');
      col.className = 'nf-col rc-col';
      const strip = document.createElement('span');
      strip.className = 'nf-strip rc-strip';
      strip.style.transitionDelay = `${(2 - c) * 45}ms`;
      strip.style.setProperty('--p', String(10 + initDigits[c]));
      for (let r = 0; r < 3; r++) {
        for (let d = 0; d <= 9; d++) {
          const s = document.createElement('span');
          s.textContent = String(d);
          strip.appendChild(s);
        }
      }
      col.appendChild(strip);
      digitsWrap.appendChild(col);
      cols.push({ el: col, strip, digit: initDigits[c], pos: 10 + initDigits[c] });
    }

    let lastValid = initial !== null && Number.isFinite(Number(initial)) && clampStep(Number(initial)) === Math.round(Number(initial))
      ? Math.round(Number(initial))
      : null;
    let scrubbing = false;
    let holdTimer = 0;
    let holdDelay = 0;
    let pointerSteppedAt = 0;

    function parseTyped() {
      if (!input.value.trim()) return null;
      const n = Number(input.value);
      return Number.isFinite(n) ? Math.round(n) : null;
    }

    function steppedBase() {
      const typed = parseTyped();
      if (typed !== null) return clampStep(typed);
      return lastValid !== null ? lastValid : clampStep(20);
    }

    function syncDisplay(n) {
      root.classList.toggle('is-empty', n === null);
      if (n === null) return;
      const digits = [Math.floor(n / 100) % 10, Math.floor(n / 10) % 10, n % 10];
      for (let i = 0; i < 3; i++) {
        const colState = cols[i];
        const target = digits[i];
        const delta = ((target - colState.digit + 15) % 10) - 5;
        let nextPos = colState.pos + delta;
        let recentered = false;
        while (nextPos > 20) { nextPos -= 10; recentered = true; }
        while (nextPos < 2) { nextPos += 10; recentered = true; }
        if (recentered) {
          colState.strip.style.transition = 'none';
          colState.strip.style.setProperty('--p', String(nextPos));
          void colState.strip.offsetWidth;
          colState.strip.style.transition = '';
        } else {
          colState.strip.style.setProperty('--p', String(nextPos));
        }
        colState.pos = nextPos;
        colState.digit = target;
        const hidden = (i === 0 && n < 100) || (i === 1 && n < 10);
        colState.el.classList.toggle('is-hidden', hidden);
      }
    }

    function updateButtons() {
      const base = steppedBase();
      minusBtn.disabled = base <= min;
      plusBtn.disabled = base >= max;
    }

    function setValue(n, { dispatchInput = false } = {}) {
      const rounded = Math.round(Number(n));
      if (!Number.isFinite(rounded)) return;
      input.value = String(rounded);
      if (rounded >= min && rounded <= max) lastValid = rounded;
      syncDisplay(clamp(rounded, 0, 999));
      updateButtons();
      if (dispatchInput) input.dispatchEvent(new Event('input', { bubbles: true }));
      if (typeof onChange === 'function') onChange(rounded);
    }

    function stepBy(delta) {
      if (!delta) return;
      setValue(clampStep(steppedBase() + delta), { dispatchInput: true });
    }

    function stopHold() {
      clearTimeout(holdTimer);
      holdTimer = 0;
    }

    function armHold(btn, dir) {
      btn.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || btn.disabled) return;
        e.preventDefault();
        try { btn.setPointerCapture(e.pointerId); } catch {}
        stepBy(dir);
        pointerSteppedAt = Date.now();
        holdDelay = 380;
        stopHold();
        const tick = () => {
          stepBy(dir);
          pointerSteppedAt = Date.now();
          holdDelay = Math.max(45, holdDelay * 0.85);
          holdTimer = setTimeout(tick, holdDelay);
        };
        holdTimer = setTimeout(tick, holdDelay);
      });
      const endHold = () => stopHold();
      btn.addEventListener('pointerup', endHold);
      btn.addEventListener('pointercancel', endHold);
      btn.addEventListener('lostpointercapture', endHold);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
      btn.addEventListener('click', () => {
        if (Date.now() - pointerSteppedAt < 600) return;
        stepBy(dir);
      });
    }
    armHold(minusBtn, -1);
    armHold(plusBtn, 1);

    // Drag the number: up increases, down decreases (14px per minute);
    // releasing with speed flings the value on with momentum.
    let drag = null;
    display.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      drag = {
        id: e.pointerId,
        startY: e.clientY,
        startVal: steppedBase(),
        applied: 0,
        moved: false,
        lastY: e.clientY,
        lastT: performance.now(),
        vel: 0
      };
      try { display.setPointerCapture(e.pointerId); } catch {}
    });
    display.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const now = performance.now();
      const dt = Math.max(1, now - drag.lastT);
      const instVel = (drag.lastY - e.clientY) / dt;
      drag.vel = drag.vel * 0.6 + instVel * 0.4;
      drag.lastY = e.clientY;
      drag.lastT = now;
      const dy = drag.startY - e.clientY;
      if (!drag.moved && Math.abs(dy) > 7) {
        drag.moved = true;
        scrubbing = true;
        if (document.activeElement === input) input.blur();
      }
      if (!drag.moved) return;
      e.preventDefault();
      const steps = Math.round(dy / 14);
      if (steps !== drag.applied) {
        drag.applied = steps;
        setValue(clampStep(drag.startVal + steps), { dispatchInput: true });
      }
    });
    function endDrag(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const wasScrub = drag.moved;
      const vel = drag.vel;
      drag = null;
      scrubbing = false;
      if (wasScrub && Math.abs(vel) > 0.35) {
        const extra = clamp(Math.round(vel * 9), -40, 40);
        if (extra) stepBy(extra);
      }
    }
    display.addEventListener('pointerup', endDrag);
    display.addEventListener('pointercancel', endDrag);

    input.addEventListener('input', () => {
      const typed = parseTyped();
      if (typed === null) {
        syncDisplay(null);
      } else {
        if (typed >= min && typed <= max) lastValid = typed;
        syncDisplay(clamp(typed, 0, 999));
      }
      updateButtons();
    });

    input.addEventListener('keydown', (e) => {
      const mult = e.shiftKey ? 5 : 1;
      let delta = 0;
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') delta = mult;
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') delta = -mult;
      else if (e.key === 'PageUp') delta = 10;
      else if (e.key === 'PageDown') delta = -10;
      if (!delta) return;
      e.preventDefault();
      stepBy(delta);
    });

    input.addEventListener('blur', () => {
      if (scrubbing) return;
      const typed = parseTyped();
      syncDisplay(typed !== null ? clamp(typed, 0, 999) : null);
      updateButtons();
    });

    if (initial !== null && Number.isFinite(Number(initial))) {
      input.value = String(Math.round(Number(initial)));
      syncDisplay(clamp(Math.round(Number(initial)), 0, 999));
    } else {
      syncDisplay(null);
    }
    updateButtons();

    return {
      element: root,
      input,
      setValue,
      stepBy,
      getValue: () => input.value,
      focus: () => { try { input.focus({ preventScroll: true }); } catch {} },
      destroy: () => stopHold()
    };
  }

  // === SECTION: Wake Slider ===

  /* Wake slider: GPU scale3d transforms, Gaussian neighbor envelope, throttled writes during drag */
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
    track.style.height = `${Math.round(H * 2.5)}px`;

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
        const dt = Math.min(0.033, Math.max(0.001, (now - prev) / 1000));
        prev = now;
        let live = false;
        const fall = Math.exp(-dt * 7.4);
        for (let i = 0; i < energy.length; i++) {
          energy[i] *= fall;
          if (energy[i] < 0.0015) energy[i] = 0;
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
              const sy = (1 + e * 1.45).toFixed(3);
              b.style.transform = `translateZ(0) scale3d(1, ${sy}, 1)`;
            }
          }
        }
        raf = live || down ? requestAnimationFrame(run) : 0;
      };
      raf = requestAnimationFrame(run);
    }

    function injectWave(centerPos, strength) {
      if (host.prefersReducedMotion()) return;
      const radius = 2.5;
      const lo = Math.max(0, Math.floor(centerPos - radius * 2));
      const hi = Math.min(barCount - 1, Math.ceil(centerPos + radius * 2));
      for (let i = lo; i <= hi; i++) {
        const d = (i - centerPos) / radius;
        const gaussian = Math.exp(-0.5 * d * d);
        const val = strength * gaussian;
        if (val > energy[i]) energy[i] = val;
      }
    }

    function to(f, pxPerSec, immediateEmit = false) {
      f = clamp(f, 0, 1);
      const fromPos = at * (barCount - 1);
      at = f;
      const toPos = at * (barCount - 1);

      const speedNorm = 1 - Math.exp(-pxPerSec / 700);
      const push = Math.min(1.05, (0.36 + speedNorm * 0.69) * (wake / 60));

      const steps = Math.max(1, Math.ceil(Math.abs(toPos - fromPos)));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const pos = fromPos + (toPos - fromPos) * t;
        const trailFactor = 0.72 + 0.28 * t;
        injectWave(pos, push * trailFactor);
      }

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
      track.classList.add('is-sweeping');
      lastX = e.clientX;
      lastT = performance.now();
      speed = 0;

      const f = frac(e.clientX);
      to(f, 520, false);
      injectWave(f * (barCount - 1), Math.min(1.0, 0.85 * (wake / 60)));
      loop();
    });

    track.addEventListener('pointermove', (e) => {
      if (!down || pointerId !== e.pointerId) return;
      const now = performance.now();
      const dt = Math.max(0.004, (now - lastT) / 1000);
      const v = Math.abs(e.clientX - lastX) / dt;
      speed = speed * 0.65 + v * 0.35;
      lastX = e.clientX;
      lastT = now;

      if (!host.prefersReducedMotion()) {
        const r = trackRect || track.getBoundingClientRect();
        const overPx = e.clientX < r.left ? e.clientX - r.left : (e.clientX > r.right ? e.clientX - r.right : 0);
        if (overPx !== 0) {
          const shift = Math.sign(overPx) * 5 * (1 - Math.exp(-Math.abs(overPx) / 70));
          track.classList.add('is-overshooting');
          track.style.transform = `translate3d(${shift.toFixed(2)}px, 0, 0)`;
        } else if (track.classList.contains('is-overshooting')) {
          track.classList.remove('is-overshooting');
          track.style.transform = '';
        }
      }

      to(frac(e.clientX), speed, false);
    });

    function stopSweep(e) {
      if (pointerId !== null && e && e.pointerId !== pointerId) return;
      down = false;
      host.onSliderSweepChange(false);
      pointerId = null;
      trackRect = null;
      track.classList.remove('is-sweeping', 'is-overshooting');
      track.style.transform = '';
      if (e && typeof e.pointerId === 'number') {
        try { track.releasePointerCapture(e.pointerId); } catch {}
      }
      emitChange(current, true);
      loop();
    }

    track.addEventListener('pointerup', stopSweep);
    track.addEventListener('pointercancel', stopSweep);

    track.addEventListener('keydown', (e) => {
      const mult = e.shiftKey ? 5 : 1;
      const delta = step * mult;
      let next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = current + delta;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = current - delta;
      if (e.key === 'Home') next = min;
      if (e.key === 'End') next = max;
      if (next === null) return;
      e.preventDefault();
      const clampedNext = Number(clamp(next, min, max).toFixed(2));
      to((clampedNext - min) / Math.max(1e-9, max - min), 650, true);
    });

    valBtn.addEventListener('click', () => {
      if (current === resetTarget) return;
      const clampedReset = Number(clamp(resetTarget, min, max).toFixed(2));
      to((clampedReset - min) / Math.max(1e-9, max - min), 520, true);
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
          injectWave(at * (barCount - 1), 0.55);
          loop();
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

  // === SECTION: Public API ===

  globalThis.BarefeedPopupUI = {
    init,
    createToggle,
    createBeuiTabs,
    createNumberFlow,
    createRollingCounter,
    createWakeSlider
  };
})();
