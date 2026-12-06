/**
 * settings.js — diver profile, appearance, and backup / restore.
 */

import * as store from '../store.js';
import { go } from '../router.js';
import { el, frag, toast, confirmDialog, downloadFile } from '../ui.js';
import { buildCSV, buildJSON, csvFilename, jsonFilename } from '../exporters.js';

export default function settingsView() {
  const settings = store.getSettings();
  const dives = store.getDives();
  const sites = store.getSites();

  const nameInput = el('input', { type: 'text', value: settings.diverName || '', placeholder: 'Your name' });
  const certInput = el('input', { type: 'text', value: settings.certificationLevel || '', placeholder: 'e.g. Rescue Diver' });

  const saveProfile = debounce(() => {
    store.updateSettings({
      diverName: nameInput.value.trim(),
      certificationLevel: certInput.value.trim(),
    });
  }, 500);
  nameInput.addEventListener('input', saveProfile);
  certInput.addEventListener('input', saveProfile);

  const themePills = el('div', { class: 'pills' }, ['dark', 'light'].map(t => el('button', {
    class: 'pill', type: 'button', text: t === 'dark' ? 'Deep ocean' : 'Daylight',
    'aria-pressed': String(settings.preferredTheme === t),
    onclick: () => store.updateSettings({ preferredTheme: t }),
  })));

  const importInput = el('input', {
    type: 'file', accept: 'application/json,.json', style: { display: 'none' },
    onchange: (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (file) handleImport(file);
    },
  });

  return {
    chrome: { title: 'Settings', back: true, backTo: '/' },

    node: frag([
      el('div', { class: 'fieldset', style: { marginTop: '12px' } }, [
        el('div', { class: 'legend', text: 'Diver' }),
        el('div', { class: 'field' }, [el('span', { class: 'label', text: 'Name' }), nameInput]),
        el('div', { class: 'field' }, [
          el('span', { class: 'label', text: 'Certification level' }), certInput,
          el('div', { class: 'hint', text: 'Used as the default when logging a new dive.' }),
        ]),
      ]),

      el('div', { class: 'fieldset' }, [
        el('div', { class: 'legend', text: 'Appearance' }),
        el('div', { class: 'field' }, [el('span', { class: 'label', text: 'Theme' }), themePills]),
        el('div', { class: 'field' }, [
          el('span', { class: 'label', text: 'Units' }),
          el('div', { class: 'pills' }, [
            el('button', { class: 'pill', type: 'button', text: 'Metric (m, min, kg, °C)', 'aria-pressed': 'true' }),
          ]),
          el('div', { class: 'hint', text: 'Below records everything in metric units.' }),
        ]),
      ]),

      el('div', { class: 'fieldset' }, [
        el('div', { class: 'legend', text: 'Backup & data' }),

        settingRow('Export backup (JSON)',
          `${dives.length} ${dives.length === 1 ? 'dive' : 'dives'} and ${sites.length} ${sites.length === 1 ? 'site' : 'sites'}, photos included.`,
          'Export', () => exportJSON()),

        settingRow('Export logbook (CSV)',
          'One row per dive, for spreadsheets.',
          'Export', () => exportCSV()),

        settingRow('Restore from backup',
          'Import a Below JSON file (older DiveLog exports work too). You choose whether to merge or replace.',
          'Import', () => importInput.click()),

        settingRow('Delete everything',
          'Removes every dive and site from this device.',
          'Delete', async () => {
            const yes = await confirmDialog({
              title: 'Delete all your data?',
              body: `This deletes ${dives.length} dives and ${sites.length} sites from this device. Export a backup first if you want to keep them. This cannot be undone.`,
              confirmLabel: 'Delete everything', danger: true,
            });
            if (!yes) return;
            await store.wipeAll();
            toast('All data deleted.');
            go('/', { replace: true });
          }, true),

        importInput,
      ]),

      el('div', { class: 'fieldset' }, [
        el('div', { class: 'legend', text: 'About' }),
        el('div', { class: 'field' }, [
          el('div', { class: 'sr-desc', style: { fontSize: '.82rem', lineHeight: '1.55', color: 'var(--text-faint)' },
            text: 'Below keeps your logbook on this device only — nothing is uploaded and no account is needed. Add it to your home screen to use it offline, and export a backup now and then so your history is safe.' }),
        ]),
      ]),

      el('div', { style: { height: '10px' } }),
    ]),
  };

  async function handleImport(file) {
    let payload;
    try {
      payload = JSON.parse(await file.text());
    } catch (err) {
      toast('That file is not valid JSON.', 'err');
      return;
    }
    const incoming = Array.isArray(payload?.dives) ? payload.dives.length : 0;
    if (!incoming && !Array.isArray(payload?.sites)) {
      toast('That file does not look like a Below backup.', 'err');
      return;
    }

    const hasData = store.getDives().length > 0;
    let mode = 'replace';
    if (hasData) {
      const replace = await confirmDialog({
        title: `Import ${incoming} ${incoming === 1 ? 'dive' : 'dives'}?`,
        body: `You already have ${store.getDives().length} dives logged. Replace your logbook with the backup, or cancel and keep both by merging.`,
        confirmLabel: 'Replace my logbook', danger: true,
      });
      if (!replace) {
        const merge = await confirmDialog({
          title: 'Merge instead?',
          body: 'Dives from the backup that you do not already have will be added. Nothing is removed.',
          confirmLabel: 'Merge',
        });
        if (!merge) return;
        mode = 'merge';
      }
    }

    try {
      const report = await store.importPayload(payload, mode);
      const parts = [`${report.dives} ${report.dives === 1 ? 'dive' : 'dives'}`];
      if (report.sites) parts.push(`${report.sites} ${report.sites === 1 ? 'site' : 'sites'}`);
      toast(`Imported ${parts.join(' and ')}${report.skipped ? ` · ${report.skipped} already present` : ''}.`);
      go('/', { replace: true });
    } catch (err) {
      console.error('[settings] import failed', err);
      toast(err.message || 'Could not import that file.', 'err');
    }
  }
}

/* ---------------------------------------------------------- exports */

function exportJSON() {
  const count = store.getDives().length;
  downloadFile(jsonFilename(), buildJSON(), 'application/json');
  toast(`Backed up ${count} ${count === 1 ? 'dive' : 'dives'}.`);
}

function exportCSV() {
  const count = store.getDives().length;
  if (!count) { toast('There are no dives to export yet.', 'err'); return; }
  downloadFile(csvFilename(), buildCSV(), 'text/csv;charset=utf-8');
  toast(`Exported ${count} ${count === 1 ? 'dive' : 'dives'}.`);
}

/* ---------------------------------------------------------- helpers */

function settingRow(title, desc, action, onClick, danger = false) {
  return el('div', { class: 'setting-row' }, [
    el('div', { class: 'sr-body' }, [
      el('div', { class: 'sr-title', text: title }),
      el('div', { class: 'sr-desc', text: desc }),
    ]),
    el('button', {
      class: `btn btn-sm ${danger ? 'btn-danger' : 'btn-ghost'}`,
      type: 'button', text: action, onclick: onClick,
    }),
  ]);
}

function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

