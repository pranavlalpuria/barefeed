/* Popup JSON backup import, export, and Layout Diagnostics helpers. */
(() => {
  'use strict';

  const S = globalThis.BarefeedSchema;
  if (!S) return;

  const api = S.extApi;

  function downloadTextFile(content, mimeType, filename) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /**
   * Wires Backup & Restore and Layout Diagnostics controls; expects `{ getSettings,
   * applyImportedSettings, getDetectedNav, getDetectedSidebar, getActiveNavKeySet, showFeedback }`.
   */
  function setupBackupAndDiagnostics(ctx) {
    const {
      getSettings,
      applyImportedSettings,
      getDetectedNav,
      getDetectedSidebar,
      getActiveNavKeySet,
      showFeedback
    } = ctx;

    document.getElementById('exportJsonBtn')?.addEventListener('click', () => {
      downloadTextFile(JSON.stringify(getSettings(), null, 2), 'application/json', 'barefeed-settings.json');
      showFeedback('Exported barefeed-settings.json');
    });

    document.getElementById('copyJsonBtn')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(JSON.stringify(getSettings(), null, 2));
        showFeedback('Settings copied');
      } catch {
        showFeedback('Clipboard unavailable — use Export Settings');
      }
    });

    const jsonInput = document.getElementById('jsonInput');
    const importStatus = document.getElementById('importStatus');
    const RECOGNIZED_IMPORT_KEYS = new Set(Object.keys(S.DEFAULT_SETTINGS));

    function isJsonFile(file) {
      if (!file) return false;
      const name = (file.name || '').toLowerCase();
      const type = (file.type || '').toLowerCase();
      return name.endsWith('.json') || type === 'application/json' || type === 'text/json';
    }

    function showImportError(statusText, toastText) {
      if (importStatus) {
        importStatus.textContent = statusText;
        importStatus.classList.add('visible');
      }
      if (toastText) showFeedback(toastText);
    }

    function importJsonString(text) {
      const trimmed = String(text || '').trim();
      if (!trimmed) {
        showImportError('Paste settings JSON or choose a .json file first.', 'Nothing to import');
        return;
      }
      let parsed;
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        showImportError('Invalid JSON — check formatting and try again.', 'Invalid JSON');
        return;
      }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        showImportError('Expected a JSON settings object, not a list or value.', 'Invalid settings format');
        return;
      }
      const migrated = typeof S.migrateSettings === 'function' ? S.migrateSettings(parsed) : parsed;
      const matchedKeys = Object.keys(migrated).filter((k) => k !== 'schemaVersion' && RECOGNIZED_IMPORT_KEYS.has(k));
      if (matchedKeys.length === 0) {
        showImportError('No recognized Barefeed settings found in this JSON.', 'No Barefeed settings found');
        return;
      }

      const current = getSettings();
      const prevSettings = typeof structuredClone === 'function'
        ? structuredClone(current)
        : JSON.parse(JSON.stringify(current));
      // Merge over current settings so a partial backup preserves untouched keys.
      // Omit activeMode when the imported JSON did not declare one so sanitizeSettings
      // recomputes it accurately instead of keeping a stale preset label.
      const base = { ...current };
      if (!Object.prototype.hasOwnProperty.call(migrated, 'activeMode')) {
        delete base.activeMode;
      }
      const nextClean = S.sanitizeSettings({ ...base, ...migrated });
      applyImportedSettings(nextClean);
      const validImportedCount = matchedKeys.filter(
        (k) => Object.prototype.hasOwnProperty.call(nextClean, k) &&
          JSON.stringify(nextClean[k]) !== JSON.stringify(current[k])
      ).length;
      if (jsonInput) jsonInput.value = '';
      if (importStatus) {
        const displayCount = validImportedCount || matchedKeys.length;
        importStatus.textContent = validImportedCount
          ? `Imported ${displayCount} updated setting${displayCount === 1 ? '' : 's'}.`
          : `Settings already match (${matchedKeys.length} checked).`;
        importStatus.classList.add('visible');
      }
      showFeedback('Settings imported', {
        actionLabel: 'Undo',
        onAction: () => {
          applyImportedSettings(S.sanitizeSettings(prevSettings));
          if (importStatus) {
            importStatus.textContent = 'Reverted imported settings.';
            importStatus.classList.add('visible');
          }
          showFeedback('Previous settings restored');
        }
      });
    }

    const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

    function importJsonFile(file) {
      if (!isJsonFile(file)) {
        showImportError('Please choose a valid .json file.', 'Please choose a .json file');
        return;
      }
      if (file.size > MAX_IMPORT_BYTES) {
        showImportError('Backup file is too large (max 2 MB).', 'File too large');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const content = String(reader.result || '');
        if (jsonInput) jsonInput.value = content;
        importJsonString(content);
      };
      reader.onerror = () => {
        showImportError('Could not read file — try again.', 'File read failed');
      };
      reader.readAsText(file);
    }

    if (jsonInput) {
      for (const evt of ['dragenter', 'dragover']) {
        jsonInput.addEventListener(evt, (e) => {
          e.preventDefault();
          jsonInput.classList.add('is-dragover');
        });
      }
      jsonInput.addEventListener('dragleave', () => {
        jsonInput.classList.remove('is-dragover');
      });
      jsonInput.addEventListener('drop', (e) => {
        e.preventDefault();
        jsonInput.classList.remove('is-dragover');
        const file = e.dataTransfer?.files?.[0];
        if (file) {
          importJsonFile(file);
          return;
        }
        const droppedText = e.dataTransfer?.getData('text/plain');
        if (droppedText) {
          jsonInput.value = droppedText;
          importJsonString(droppedText);
        }
      });
    }

    document.getElementById('applyJsonBtn')?.addEventListener('click', () => {
      importJsonString(jsonInput?.value || '');
    });

    const fileInput = document.getElementById('fileInput');
    document.getElementById('pickFileBtn')?.addEventListener('click', () => fileInput?.click());
    fileInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      importJsonFile(file);
      fileInput.value = '';
    });

    function buildOfflineDiagnostics(reason) {
      const ver = api?.runtime?.getManifest?.()?.version || 'unknown';
      const current = getSettings();
      const customized = [];
      for (const [k, defVal] of Object.entries(S.DEFAULT_SETTINGS)) {
        if (JSON.stringify(current[k]) !== JSON.stringify(defVal)) {
          customized.push(`${k}=${JSON.stringify(current[k])}`);
        }
      }
      const navKeys = (getDetectedNav()?.items || []).map((i) => i.key);
      const sbKeys = (getDetectedSidebar()?.items || []).map((c) => c.key);
      return [
        `Barefeed Popup Diagnostics v${ver} | ${new Date().toISOString()}`,
        `Note=${reason}`,
        `CustomizedCount=${S.countCustomized(current, getActiveNavKeySet())}`,
        `CustomizedSettings=${customized.join(' | ') || 'Default'}`,
        `DetectedNav (${navKeys.length})=${navKeys.join(', ') || 'none'}`,
        `DetectedSidebar (${sbKeys.length})=${sbKeys.join(', ') || 'none'}`
      ].join('\n');
    }

    async function collectDiagnosticsReport() {
      const diagDesc = document.getElementById('diagSourceDesc');
      try {
        if (api?.tabs?.query && api?.tabs?.sendMessage) {
          const activeTabs = await api.tabs.query({ active: true, currentWindow: true });
          const candidates = [...(activeTabs || [])];
          const xTabs = await api.tabs.query({ url: ['https://x.com/*', 'https://twitter.com/*'] });
          for (const t of xTabs || []) {
            if (!candidates.some((c) => c.id === t.id)) candidates.push(t);
          }
          const probes = candidates.filter((tab) => tab?.id).map((tab) => (async () => {
            let diagTimer = 0;
            try {
              const timeoutPromise = new Promise((resolve) => {
                diagTimer = setTimeout(() => resolve(null), 1500);
              });
              const sendPromise = Promise.resolve()
                .then(() => api.tabs.sendMessage(tab.id, { type: 'BF_GET_DIAGNOSTICS' }))
                .catch(() => null);
              const res = await Promise.race([sendPromise, timeoutPromise]);
              return res?.ok && res.diagnostics ? res.diagnostics : null;
            } catch {
              return null;
            } finally {
              clearTimeout(diagTimer);
            }
          })());
          const results = await Promise.all(probes);
          const liveDiag = results.find(Boolean);
          if (liveDiag) {
            if (diagDesc) diagDesc.textContent = 'Live x.com tab';
            return { text: liveDiag, live: true };
          }
        }
      } catch {}
      if (diagDesc) diagDesc.textContent = 'Popup snapshot · open X for live';
      return { text: buildOfflineDiagnostics('No active x.com content script reachable'), live: false };
    }

    const diagPreview = document.getElementById('diagPreview');
    const refreshDiagBtn = document.getElementById('refreshDiagBtn');
    const downloadDiagBtn = document.getElementById('downloadDiagBtn');
    const copyDiagDetailsBtn = document.getElementById('copyDiagDetailsBtn');

    let diagPopulatePromise = null;
    let diagLastLive = false;

    function populateDiagPreview() {
      if (!diagPreview) return Promise.resolve('');
      // Deduplicate concurrent collections so open/refresh/Save share one report.
      if (diagPopulatePromise) return diagPopulatePromise;
      diagPopulatePromise = (async () => {
        diagPreview.value = 'Collecting diagnostics...';
        const { text, live } = await collectDiagnosticsReport();
        diagLastLive = live;
        diagPreview.value = text;
        return text;
      })().finally(() => { diagPopulatePromise = null; });
      return diagPopulatePromise;
    }

    async function resolveDiagText() {
      const currentText = diagPreview?.value?.trim() || '';
      if (!diagPopulatePromise && currentText && currentText !== 'Collecting diagnostics...') {
        return diagPreview.value;
      }
      return populateDiagPreview();
    }

    refreshDiagBtn?.addEventListener('click', async () => {
      await populateDiagPreview();
      showFeedback('Diagnostics refreshed');
    });

    downloadDiagBtn?.addEventListener('click', async () => {
      const text = await resolveDiagText();
      downloadTextFile(text, 'text/plain;charset=utf-8', 'barefeed-diagnostics.txt');
      showFeedback('Saved barefeed-diagnostics.txt');
    });

    copyDiagDetailsBtn?.addEventListener('click', async () => {
      try {
        const text = await resolveDiagText();
        await navigator.clipboard.writeText(text);
        showFeedback(diagLastLive ? 'Live x.com diagnostics copied' : 'Popup diagnostics copied');
      } catch {
        showFeedback('Clipboard unavailable — save .txt instead');
      }
    });

    return { populateDiagPreview };
  }

  globalThis.BarefeedPopupTools = Object.freeze({ setupBackupAndDiagnostics });
})();
