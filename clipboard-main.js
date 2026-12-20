/* MAIN-world clipboard wrapper that strips tracking params from copied links. */
(() => {
  'use strict';

  if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') return;

  const cleanTrackingUrl = globalThis.BarefeedUrlCleaner?.cleanTrackingUrl;
  if (typeof cleanTrackingUrl !== 'function') return;

  try {
    const origWriteText = navigator.clipboard.writeText.bind(navigator.clipboard);
    navigator.clipboard.writeText = (text) => {
      const root = document.documentElement;
      const enabled = root?.getAttribute('data-bf-enabled') === 'true';
      const strip = root?.getAttribute('data-bf-strip-tracking') === 'true';
      const finalText = (enabled && strip && typeof text === 'string') ? cleanTrackingUrl(text) : text;
      return origWriteText(finalText);
    };
  } catch {}
})();
