(() => {
  'use strict';

  if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') return;

  function cleanXUrl(text) {
    if (!text || !/^https?:\/\/(x|twitter)\.com\//i.test(text.trim())) return text;
    try {
      const u = new URL(text.trim());
      u.searchParams.delete('s');
      u.searchParams.delete('t');
      return u.toString();
    } catch {
      return text;
    }
  }

  const origWriteText = navigator.clipboard.writeText.bind(navigator.clipboard);
  navigator.clipboard.writeText = (text) => {
    const root = document.documentElement;
    const enabled = root?.getAttribute('data-bf-enabled') === 'true';
    const strip = root?.getAttribute('data-bf-strip-tracking') === 'true';
    const finalText = (enabled && strip && typeof text === 'string') ? cleanXUrl(text) : text;
    return origWriteText(finalText);
  };
})();
