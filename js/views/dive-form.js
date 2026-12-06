/**
 * dive-form.js — create or edit a dive.
 * Only site, date, depth and duration are required; everything else is optional
 * so that logging a dive stays a sub-minute job.
 */

import * as store from '../store.js';
import { go, back } from '../router.js';
import {
  el, icon, frag, toast, todayISO, confirmDialog, round1,
} from '../ui.js';

const MAX_PHOTO_EDGE = 1400;
const PHOTO_QUALITY = 0.72;

export default function diveFormView({ mode, id, query = {} }) {
  const editing = mode === 'edit';
  const existing = editing ? store.getDive(id) : null;

  if (editing && !existing) {
    return {
      chrome: { title: 'Dive not found', back: true },
      node: el('div', { class: 'empty' }, [
        el('h3', { text: 'That dive is no longer in your logbook' }),
        el('button', { class: 'btn btn-primary', type: 'button', text: 'Back to logbook', onclick: () => go('/log') }),
      ]),
    };
  }

  const settings = store.getSettings();
  const preset = store.getSite(query.site || '') || null;

  // Working copy of the form's state.
  const draft = existing ? { ...existing } : {
    diveNumber: store.nextDiveNumber(),
    date: todayISO(),
    startTime: '',
    siteId: preset ? preset.id : '',
    diveType: '',
    maxDepth: '', averageDepth: '', duration: '',
    waterTemperature: '', visibility: '',
    tankType: '', nitroxPercentage: '', weight: '', suitType: '',
    buddy: '', diveCenter: '',
    certification: settings.certificationLevel || '',
    marineLife: '', notes: '',
    photos: [],
  };
  const photos = Array.isArray(draft.photos) ? [...draft.photos] : [];

  // Site fields are edited inline; they resolve to a site record on save.
  const siteSeed = store.getSite(draft.siteId) || preset;
  const siteDraft = {
    id: siteSeed ? siteSeed.id : '',
    name: siteSeed ? siteSeed.name : '',
    country: siteSeed ? siteSeed.country : '',
    region: siteSeed ? siteSeed.region : '',
  };

  const form = el('form', { class: 'form', novalidate: true });
  let saving = false;

  /* ---------------------------------------------------- site picker */

  const siteNameInput = el('input', {
    type: 'text', id: 'f-site', value: siteDraft.name, autocomplete: 'off',
    placeholder: 'e.g. Blue Hole', required: true,
  });
  const countryInput = el('input', { type: 'text', value: siteDraft.country, placeholder: 'Country', autocomplete: 'off' });
  const regionInput  = el('input', { type: 'text', value: siteDraft.region, placeholder: 'Region or island', autocomplete: 'off' });
  const suggestBox = el('div', { class: 'site-suggest', role: 'listbox' });

  function chooseSite(site) {
    siteDraft.id = site.id;
    siteDraft.name = site.name;
    siteNameInput.value = site.name;
    countryInput.value = site.country || '';
    regionInput.value = site.region || '';
    suggestBox.replaceChildren();
    clearError(siteField);
  }

  function refreshSuggestions() {
    const q = siteNameInput.value.trim().toLowerCase();
    suggestBox.replaceChildren();
    // Typing a new name detaches the draft from the previously chosen site.
    if (siteDraft.id) {
      const chosen = store.getSite(siteDraft.id);
      if (!chosen || chosen.name.toLowerCase() !== q) siteDraft.id = '';
    }
    if (!q) return;
    const matches = store.getSites()
      .filter(s => s.name.toLowerCase().includes(q) ||
                   (s.country || '').toLowerCase().includes(q))
      .slice(0, 6);
    for (const s of matches) {
      if (s.name.toLowerCase() === q && s.id === siteDraft.id) continue;
      suggestBox.append(el('button', {
        type: 'button', onclick: () => chooseSite(s),
      }, [
        el('div', { class: 's-name', text: s.name }),
        el('div', { class: 's-where', text: store.siteWhere(s) || `${store.siteStats(s.id).count} dives` }),
      ]));
    }
    if (!matches.some(s => s.name.toLowerCase() === q)) {
      suggestBox.append(el('button', { type: 'button', onclick: () => suggestBox.replaceChildren() }, [
        el('div', { class: 's-name s-new', text: `Create "${siteNameInput.value.trim()}"` }),
        el('div', { class: 's-where', text: 'A new site will be added to your directory' }),
      ]));
    }
  }

  siteNameInput.addEventListener('input', refreshSuggestions);
  siteNameInput.addEventListener('focus', refreshSuggestions);
  siteNameInput.addEventListener('blur', () => setTimeout(() => suggestBox.replaceChildren(), 180));

  const siteField = field('Dive site', el('div', { class: 'site-picker' }, [siteNameInput, suggestBox]),
    { for: 'f-site', error: 'Give the dive site a name.' });

  /* ---------------------------------------------------- essential fields */

  const dateInput  = el('input', { type: 'date', id: 'f-date', value: draft.date || todayISO(), required: true, max: '2100-12-31' });
  const numInput   = el('input', { type: 'number', id: 'f-num', value: draft.diveNumber ?? '', min: '1', step: '1', inputmode: 'numeric' });
  const depthInput = el('input', { type: 'number', id: 'f-depth', value: draft.maxDepth ?? '', min: '0', max: '350', step: '0.1', inputmode: 'decimal', placeholder: '0' });
  const durInput   = el('input', { type: 'number', id: 'f-dur', value: draft.duration ?? '', min: '1', max: '1440', step: '1', inputmode: 'numeric', placeholder: '0' });

  const dateField  = field('Date', dateInput, { for: 'f-date', error: 'Choose the date of the dive.' });
  const depthField = field('Max depth', withUnit(depthInput, 'm'), { for: 'f-depth', error: 'Enter a depth between 0 and 350 m.' });
  const durField   = field('Duration', withUnit(durInput, 'min'), { for: 'f-dur', error: 'Enter a duration between 1 and 1440 min.' });
  const numField   = field('Dive number', numInput, { for: 'f-num', error: 'Dive number must be 1 or more.' });

  const typePills = pillGroup(store.DIVE_TYPES, draft.diveType, (v) => { draft.diveType = v; });

  /* ---------------------------------------------------- optional fields */

  const avgDepthInput = el('input', { type: 'number', value: draft.averageDepth ?? '', min: '0', max: '350', step: '0.1', inputmode: 'decimal', placeholder: '—' });
  const tempInput     = el('input', { type: 'number', value: draft.waterTemperature ?? '', min: '-5', max: '45', step: '0.1', inputmode: 'decimal', placeholder: '—' });
  const visInput      = el('input', { type: 'number', value: draft.visibility ?? '', min: '0', max: '100', step: '1', inputmode: 'numeric', placeholder: '—' });
  const timeInput     = el('input', { type: 'time', value: draft.startTime || '' });
  const weightInput   = el('input', { type: 'number', value: draft.weight ?? '', min: '0', max: '40', step: '0.5', inputmode: 'decimal', placeholder: '—' });
  const nitroxInput   = el('input', { type: 'number', value: draft.nitroxPercentage ?? '', min: '21', max: '100', step: '1', inputmode: 'numeric', placeholder: '32' });
  const buddyInput    = el('input', { type: 'text', value: draft.buddy || '', placeholder: 'Who you dived with' });
  const centerInput   = el('input', { type: 'text', value: draft.diveCenter || '', placeholder: 'Dive centre or boat' });
  const certInput     = el('input', { type: 'text', value: draft.certification || '', placeholder: 'e.g. Advanced Open Water' });
  const marineInput   = el('textarea', { placeholder: 'Turtles, a reef shark, two octopus…' });
  const notesInput    = el('textarea', { placeholder: 'How the dive went, conditions, anything worth remembering.' });
  marineInput.value = draft.marineLife || '';
  notesInput.value = draft.notes || '';

  const nitroxField = field('Nitrox', withUnit(nitroxInput, '%'));
  const tankPills = pillGroup(store.TANK_TYPES, draft.tankType, (v) => {
    draft.tankType = v;
    nitroxField.style.display = v === 'Nitrox' ? '' : 'none';
    if (v !== 'Nitrox') nitroxInput.value = '';
  });
  nitroxField.style.display = draft.tankType === 'Nitrox' ? '' : 'none';

  const suitPills = pillGroup(store.SUIT_TYPES, draft.suitType, (v) => { draft.suitType = v; });

  /* ---------------------------------------------------- photos */

  const photoGrid = el('div', { class: 'photo-grid' });
  const fileInput = el('input', {
    type: 'file', accept: 'image/*', multiple: true,
    style: { display: 'none' },
    onchange: async (e) => {
      const files = [...e.target.files];
      e.target.value = '';
      for (const file of files) {
        if (photos.length >= 12) { toast('Up to 12 photos per dive.', 'err'); break; }
        try {
          photos.push(await compressImage(file));
        } catch (err) {
          console.error(err);
          toast(`Could not read ${file.name}.`, 'err');
        }
      }
      renderPhotos();
    },
  });

  function renderPhotos() {
    photoGrid.replaceChildren(
      ...photos.map((src, i) => el('div', { class: 'photo-thumb' }, [
        el('img', { src, alt: `Dive photo ${i + 1}`, loading: 'lazy' }),
        el('button', {
          class: 'rm', type: 'button', 'aria-label': `Remove photo ${i + 1}`,
          onclick: () => { photos.splice(i, 1); renderPhotos(); },
        }, [icon('close')]),
      ])),
      el('button', { class: 'photo-add', type: 'button', onclick: () => fileInput.click() }, [
        icon('photo'), el('span', { text: 'Add' }),
      ]),
    );
  }
  renderPhotos();

  /* ---------------------------------------------------- assembly */

  form.append(
    fieldset('The dive', [
      siteField,
      el('div', { class: 'field' }, [
        el('span', { class: 'label', text: 'Location' }),
        el('div', { class: 'row' }, [countryInput, regionInput]),
        el('div', { class: 'hint', text: 'Used to group your dives by country and to build your site directory.' }),
      ]),
      el('div', { class: 'row' }, [dateField, numField]),
      el('div', { class: 'row' }, [depthField, durField]),
      el('div', { class: 'field' }, [
        el('span', { class: 'label', text: 'Dive type' }),
        typePills,
      ]),
    ]),

    fieldset('Profile & conditions', [
      el('div', { class: 'row-3 row' }, [
        field('Avg depth', withUnit(avgDepthInput, 'm')),
        field('Water', withUnit(tempInput, '°C')),
        field('Visibility', withUnit(visInput, 'm')),
      ]),
      field('Start time', timeInput),
    ]),

    fieldset('Equipment', [
      el('div', { class: 'field' }, [el('span', { class: 'label', text: 'Tank' }), tankPills]),
      nitroxField,
      el('div', { class: 'field' }, [el('span', { class: 'label', text: 'Suit' }), suitPills]),
      field('Weight', withUnit(weightInput, 'kg')),
    ]),

    fieldset('People', [
      field('Buddy', buddyInput),
      field('Dive centre', centerInput),
      field('Certification at the time', certInput),
    ]),

    fieldset('Notes', [
      field('Marine life', marineInput),
      field('Personal notes', notesInput),
    ]),

    fieldset('Photos', [
      el('div', { class: 'field' }, [photoGrid, fileInput,
        el('div', { class: 'hint', text: 'Photos are resized and stored on this device only.' })]),
    ]),

    el('div', { class: 'fab-row' }, [
      el('button', { class: 'btn btn-ghost', type: 'button', text: 'Cancel', onclick: () => back(editing ? `/dive/${id}` : '/') }),
      el('button', { class: 'btn btn-primary', type: 'submit', style: { flex: '1' } }, [
        icon('check'), el('span', { text: editing ? 'Save changes' : 'Save dive' }),
      ]),
    ]),
  );

  /* ---------------------------------------------------- validation & save */

  function validate() {
    let ok = true;
    const req = (f, input, test) => {
      const good = test(input.value.trim());
      setError(f, !good);
      if (!good && ok) { input.focus(); ok = false; }
      return good;
    };
    req(siteField, siteNameInput, v => v.length > 0);
    req(dateField, dateInput, v => /^\d{4}-\d{2}-\d{2}$/.test(v));
    req(depthField, depthInput, v => v !== '' && Number(v) >= 0 && Number(v) <= 350);
    req(durField, durInput, v => v !== '' && Number(v) >= 1 && Number(v) <= 1440);
    req(numField, numInput, v => v === '' || Number(v) >= 1);
    return ok;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (saving) return;
    if (!validate()) { toast('Check the highlighted fields.', 'err'); return; }
    saving = true;

    try {
      const siteName = siteNameInput.value.trim();
      const country = countryInput.value.trim();
      const region = regionInput.value.trim();

      let site = siteDraft.id ? store.getSite(siteDraft.id) : null;
      if (site && site.name.toLowerCase() !== siteName.toLowerCase()) site = null;
      if (!site) site = store.findSiteByName(siteName, country);
      if (site) {
        // Fill in location details the site did not have yet.
        const patch = {};
        if (country && !site.country) patch.country = country;
        if (region && !site.region) patch.region = region;
        if (Object.keys(patch).length) site = await store.saveSite({ id: site.id, ...patch });
      } else {
        site = await store.saveSite({ name: siteName, country, region });
      }

      const numberValue = numInput.value.trim();
      const payload = {
        id: editing ? id : undefined,
        diveNumber: numberValue === '' ? store.nextDiveNumber() : Number(numberValue),
        date: dateInput.value,
        startTime: timeInput.value || '',
        siteId: site.id,
        diveType: draft.diveType || '',
        maxDepth: numberOrNull(depthInput.value),
        averageDepth: numberOrNull(avgDepthInput.value),
        duration: numberOrNull(durInput.value),
        waterTemperature: numberOrNull(tempInput.value),
        visibility: numberOrNull(visInput.value),
        tankType: draft.tankType || '',
        nitroxPercentage: draft.tankType === 'Nitrox' ? numberOrNull(nitroxInput.value) : null,
        weight: numberOrNull(weightInput.value),
        suitType: draft.suitType || '',
        buddy: buddyInput.value.trim(),
        diveCenter: centerInput.value.trim(),
        certification: certInput.value.trim(),
        marineLife: marineInput.value.trim(),
        notes: notesInput.value.trim(),
        photos,
      };

      const saved = await store.saveDive(payload);
      toast(editing ? 'Dive updated.' : `Dive #${saved.diveNumber} logged.`);
      go(`/dive/${saved.id}`, { replace: true });
    } catch (err) {
      console.error('[dive-form] save failed', err);
      toast('Could not save the dive. Your storage may be full.', 'err');
      saving = false;
    }
  });

  const chrome = {
    title: editing ? `Edit dive #${existing.diveNumber ?? ''}`.trim() : 'Log a dive',
    subtitle: editing ? null : 'Only four fields are required',
    back: true,
  };

  if (editing) {
    chrome.actions = [{
      label: 'Delete dive', iconName: 'trash',
      onClick: async () => {
        const yes = await confirmDialog({
          title: `Delete dive #${existing.diveNumber ?? ''}?`.replace(' #?', '?'),
          body: 'This removes the dive from your logbook. It cannot be undone.',
          confirmLabel: 'Delete', danger: true,
        });
        if (!yes) return;
        await store.deleteDive(id);
        toast('Dive deleted.');
        go('/log', { replace: true });
      },
    }];
  }

  return { chrome, node: frag([form]) };
}

/* ---------------------------------------------------------- helpers */

function field(labelText, control, opts = {}) {
  const wrap = el('div', { class: 'field' }, [
    opts.for
      ? el('label', { for: opts.for, text: labelText })
      : el('span', { class: 'label', text: labelText }),
    control,
    opts.hint ? el('div', { class: 'hint', text: opts.hint }) : null,
    opts.error ? el('div', { class: 'err', text: opts.error }) : null,
  ]);
  return wrap;
}

/** Puts the unit inside the input, so the label stays a plain noun. */
function withUnit(input, unit) {
  return el('span', { class: 'with-unit' }, [input, el('span', { class: 'u', text: unit })]);
}

function fieldset(legend, children) {
  return el('div', { class: 'fieldset' }, [
    el('div', { class: 'legend', text: legend }),
    ...children,
  ]);
}

function pillGroup(options, initial, onPick) {
  let value = initial || '';
  const wrap = el('div', { class: 'pills' });
  const buttons = options.map(opt => {
    const b = el('button', {
      class: 'pill', type: 'button', 'aria-pressed': String(value === opt), text: opt,
      onclick: () => {
        value = value === opt ? '' : opt;
        buttons.forEach(x => x.setAttribute('aria-pressed', String(x.textContent === value)));
        onPick(value);
      },
    });
    return b;
  });
  wrap.append(...buttons);
  return wrap;
}

const setError = (f, on) => f.classList.toggle('has-error', !!on);
const clearError = (f) => f.classList.remove('has-error');

function numberOrNull(v) {
  const s = String(v).trim();
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? round1(n) : null;
}

/** Downscale a picked image to a data URL so backups stay portable. */
function compressImage(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) { reject(new Error('Not an image')); return; }
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode the image'));
      img.onload = () => {
        const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', PHOTO_QUALITY));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
