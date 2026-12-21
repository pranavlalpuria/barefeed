/* MAIN-world per-list helper: frame-0 promoted detection + virtualizer height sync. */
(() => {
  'use strict';

  const SYNC_EVENT = 'bf:sync-virtualizer-rows';
  const LIST_SELECTOR = 'main section ul';
  const MAX_FIBER_DEPTH = 50;

  const listStates = new WeakMap();
  const activeLists = new Set();

  function isEnabled() {
    return document.documentElement?.getAttribute('data-bf-enabled') === 'true';
  }

  function shouldHidePromoted() {
    return isEnabled() && document.documentElement?.getAttribute('data-bf-hide-promoted') === 'true';
  }

  function findVirtualizer(list, state) {
    if (!list || !list.isConnected || state.unsupported) return null;
    if (state.virtualizer) return state.virtualizer;

    const fiberKey = Object.keys(list).find((key) => key.startsWith('__reactFiber$'));
    if (!fiberKey) return null;

    let virtualizer = null;
    let fiber = list[fiberKey];
    for (let depth = 0; fiber && depth < MAX_FIBER_DEPTH; fiber = fiber.return, depth++) {
      const candidate = fiber.memoizedProps?.virtualizer;
      if (
        typeof candidate?.resizeItem === 'function' &&
        typeof candidate?.options?.getItemKey === 'function' &&
        typeof candidate?.itemSizeCache?.get === 'function'
      ) {
        virtualizer = candidate;
        break;
      }
    }

    // Record only lists whose React tree exists but lacks the expected virtualizer
    // contract so changed internals fail once silently without retry loops.
    if (!virtualizer || virtualizer.options?.horizontal) {
      state.unsupported = true;
      return null;
    }
    state.virtualizer = virtualizer;
    return virtualizer;
  }

  function getRowStatusId(row) {
    const navHref = row.getAttribute('data-href') || row.querySelector('[data-navigation-stop][data-href]')?.getAttribute('data-href') || '';
    const navMatch = /\/status\/(\d+)/.exec(navHref);
    if (navMatch) return navMatch[1];
    const link = row.querySelector('a[href*="/status/"]');
    const match = /\/status\/(\d+)/.exec(link?.getAttribute('href') || '');
    return match ? match[1] : '';
  }

  function isPromotedViaFiber(row) {
    const article = row.querySelector('article');
    if (!article) return false;
    const statusId = getRowStatusId(row);
    const relayId = statusId && typeof btoa === 'function' ? btoa(`Tweet:${statusId}`) : '';
    const fiberKey = Object.keys(article).find((key) => key.startsWith('__reactFiber$'));
    if (!fiberKey) return false;

    let fiber = article[fiberKey];
    for (let depth = 0; fiber && depth < MAX_FIBER_DEPTH; fiber = fiber.return, depth++) {
      if (fiber.stateNode === row) break;
      const memoized = fiber.memoizedProps;
      if (memoized?.promotion?.type === 'promoted') {
        const tweet = memoized.tweet;
        if (!statusId || !tweet || tweet.rest_id === statusId || (relayId && tweet.__id === relayId)) {
          return true;
        }
      }
      // Only trust alternate props when the tweet ID matches this row so a
      // recycled organic row never inherits a previous promoted post's props.
      const alternate = fiber.alternate?.memoizedProps;
      if (alternate?.promotion?.type === 'promoted') {
        const tweet = alternate.tweet;
        if (statusId && tweet && (tweet.rest_id === statusId || (relayId && tweet.__id === relayId))) {
          return true;
        }
      }
    }
    return false;
  }

  function detachList(list) {
    const state = listStates.get(list);
    state?.observer?.disconnect();
    listStates.delete(list);
    activeLists.delete(list);
  }

  function syncList(list) {
    try {
      if (!list || !list.isConnected) {
        if (list) detachList(list);
        return;
      }
      const state = listStates.get(list);
      if (!state) return;

      const children = list.children;
      const checkPromoted = shouldHidePromoted();
      const hiddenRows = new Set();

      for (let i = 0; i < children.length; i++) {
        const row = children[i];
        if (row.tagName !== 'LI' || !row.hasAttribute('data-index')) continue;

        if (checkPromoted && !row.hasAttribute('data-bf-hidden')) {
          const sig = `${row.getAttribute('data-index')}|${getRowStatusId(row)}`;
          if (state.checkedRows.get(row) !== sig) {
            state.checkedRows.set(row, sig);
            if (isPromotedViaFiber(row)) {
              row.dataset.bfHidden = 'promoted';
            }
          }
        } else if (!checkPromoted && row.dataset.bfHidden === 'promoted') {
          delete row.dataset.bfHidden;
          state.checkedRows.delete(row);
        }

        if (row.hasAttribute('data-bf-hidden')) hiddenRows.add(row);
      }

      if (!hiddenRows.size && !state.previousHidden.size) return;

      const virtualizer = findVirtualizer(list, state);
      if (!virtualizer) {
        state.previousHidden = hiddenRows;
        return;
      }

      const updates = [];
      const count = virtualizer.options?.count;
      // Read all heights before resizeItem can trigger a native render or scroll adjustment.
      for (let i = 0; i < children.length; i++) {
        const row = children[i];
        if (row.tagName !== 'LI' || !row.hasAttribute('data-index')) continue;
        if (!hiddenRows.has(row) && !state.previousHidden.has(row)) continue;

        const index = Number(row.getAttribute('data-index'));
        if (!Number.isInteger(index) || index < 0 || index >= count) continue;

        const height = row.offsetHeight;
        if (!(height > 0)) continue;

        const key = virtualizer.options.getItemKey(index);
        if (virtualizer.itemSizeCache.get(key) !== height) {
          updates.push({ row, index, key, height });
        }
      }

      for (let i = 0; i < updates.length; i++) {
        if (!list.isConnected) break;
        const { row, index, key, height } = updates[i];
        if (
          row.parentElement === list &&
          Number(row.getAttribute('data-index')) === index &&
          virtualizer.options.getItemKey(index) === key
        ) {
          virtualizer.resizeItem(index, height);
        }
      }

      state.previousHidden = hiddenRows;
    } catch {
      // Fail silently if X.com changes internal React or virtualizer shapes.
    }
  }

  function attachList(list) {
    if (!list || listStates.has(list)) return;
    const state = {
      previousHidden: new Set(),
      checkedRows: new WeakMap(),
      virtualizer: null,
      unsupported: false,
      observer: null
    };
    listStates.set(list, state);
    activeLists.add(list);

    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(() => syncList(list));
      observer.observe(list, { childList: true });
      state.observer = observer;
    }
    syncList(list);
  }

  function syncAllLists() {
    if (!isEnabled()) {
      for (const list of Array.from(activeLists)) {
        detachList(list);
      }
      const remaining = document.querySelectorAll('li[data-bf-hidden="promoted"]');
      for (let i = 0; i < remaining.length; i++) {
        delete remaining[i].dataset.bfHidden;
      }
      return;
    }

    for (const list of Array.from(activeLists)) {
      if (!list.isConnected) {
        detachList(list);
        continue;
      }
      syncList(list);
    }

    const lists = document.querySelectorAll(LIST_SELECTOR);
    for (let i = 0; i < lists.length; i++) {
      const list = lists[i];
      if (!listStates.has(list)) attachList(list);
    }
  }

  document.addEventListener(SYNC_EVENT, syncAllLists);
})();
