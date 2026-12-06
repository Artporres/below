/**
 * site-detail.js — one dive site: where it is, what you have done there,
 * and an inline editor for its details.
 */

import * as store from '../store.js';
import { go } from '../router.js';
import {
  el, icon, frag, kv, infoCard, metric, fmtDate, fmtHours,
  round1, toast, confirmDialog, lightbox,
} from '../ui.js';
import { diveRow } from './components.js';

export default function siteView(id, { edit = false } = {}) {
  const site = store.getSite(id);
  if (!site) {
    return {
      chrome: { title: 'Site not found', back: true },
      node: el('div', { class: 'empty' }, [
        el('div', { class: 'ic' }, [icon('alert')]),
        el('h3', { text: 'That site is no longer in your directory' }),
        el('button', { class: 'btn btn-primary', type: 'button', text: 'Back to sites', onclick: () => go('/sites') }),
      ]),
    };
  }

  const s = store.siteStats(id);
  const chrome = {
    title: site.name,
    subtitle: store.siteWhere(site) || null,
    back: true,
    backTo: '/sites',
    actions: edit ? [] : [
      { label: 'Edit site', iconName: 'edit', onClick: () => go(`/site/${id}/edit`) },
      {
        label: 'Delete site', iconName: 'trash',
        onClick: async () => {
          if (s.count > 0) {
            toast(`${s.count} ${s.count === 1 ? 'dive uses' : 'dives use'} this site. Delete those first.`, 'err');
            return;
          }
          const yes = await confirmDialog({
            title: `Delete ${site.name}?`,
            body: 'This removes the site from your directory. It cannot be undone.',
            confirmLabel: 'Delete', danger: true,
          });
          if (!yes) return;
          await store.deleteSite(id);
          toast('Site deleted.');
          go('/sites', { replace: true });
        },
      },
    ],
  };

  if (edit) return { chrome: { ...chrome, title: 'Edit site', back: true, backTo: `/site/${id}` }, node: editor(site) };

  const hours = fmtHours(s.totalMinutes);
  const photos = s.dives.flatMap(d => (Array.isArray(d.photos) ? d.photos : [])).slice(0, 8);

  return {
    chrome,
    node: frag([
      el('div', { class: 'detail-hero', style: { marginTop: '10px' } }, [
        el('div', { class: 'dnum', text: 'DIVE SITE' }),
        el('h2', { text: site.name }),
        el('div', { class: 'where', text: store.siteWhere(site) || 'No location recorded' }),
        el('div', { class: 'tags' }, [
          el('span', { class: 'chip chip-aqua' }, [icon('book'), el('span', { text: `${s.count} ${s.count === 1 ? 'dive' : 'dives'}` })]),
          s.lastDate ? el('span', { class: 'chip' }, [icon('calendar'), el('span', { text: `Last ${fmtDate(s.lastDate)}` })]) : null,
        ]),
      ]),

      el('div', { class: 'big-metrics' }, [
        bigMetric(s.count, null, 'Dives'),
        bigMetric(round1(s.maxDepth), 'm', 'Max depth'),
        bigMetric(hours.value, hours.unit, 'Bottom time'),
      ]),

      infoCard('Location', [
        kv('Country', site.country || null),
        kv('Region', site.region || null),
        kv('Coordinates', (site.latitude !== null && site.latitude !== undefined && site.latitude !== '' &&
                           site.longitude !== null && site.longitude !== undefined && site.longitude !== '')
          ? `${Number(site.latitude).toFixed(5)}, ${Number(site.longitude).toFixed(5)}` : null),
      ]),

      site.description ? proseCard('Description', site.description) : null,
      site.notes ? proseCard('Notes', site.notes) : null,

      photos.length ? el('div', { class: 'card info-card' }, [
        el('div', { class: 'legend', text: 'Photos from this site' }),
        el('div', { class: 'gallery', style: { padding: '4px 0 14px' } },
          photos.map((src, i) => el('img', { src, alt: `Photo ${i + 1}`, loading: 'lazy', onclick: () => lightbox(src) }))),
      ]) : null,

      el('div', { class: 'section' }, [
        el('div', { class: 'section-head' }, [el('h2', { text: `Dives here (${s.count})` })]),
        s.count
          ? el('div', { class: 'dive-list' }, s.dives.map(d => diveRow(d, { showSite: false })))
          : el('p', { class: 'result-count', text: 'No dives logged at this site yet.' }),
      ]),

      el('div', { class: 'fab-row' }, [
        el('button', {
          class: 'btn btn-primary btn-block', type: 'button',
          onclick: () => go(`/dive/new?site=${encodeURIComponent(id)}`),
        }, [icon('plus'), el('span', { text: 'Log a dive here' })]),
      ]),
    ]),
  };
}

function bigMetric(value, unit, label) {
  return el('div', { class: 'big-metric' }, [
    el('div', { class: 'v' }, [metric(value, unit)]),
    el('div', { class: 'l', text: label }),
  ]);
}

function proseCard(legend, text) {
  return el('div', { class: 'card info-card' }, [
    el('div', { class: 'legend', text: legend }),
    el('div', { class: 'prose', text }),
  ]);
}

function editor(site) {
  const nameInput    = el('input', { type: 'text', value: site.name, required: true });
  const countryInput = el('input', { type: 'text', value: site.country || '' });
  const regionInput  = el('input', { type: 'text', value: site.region || '' });
  const latInput     = el('input', { type: 'number', value: site.latitude ?? '', step: 'any', min: '-90', max: '90', inputmode: 'decimal', placeholder: 'e.g. 28.2234' });
  const lonInput     = el('input', { type: 'number', value: site.longitude ?? '', step: 'any', min: '-180', max: '180', inputmode: 'decimal', placeholder: 'e.g. -16.7281' });
  const descInput    = el('textarea', { placeholder: 'What the site is like — topography, depth range, currents.' });
  const notesInput   = el('textarea', { placeholder: 'Your own reminders about diving here.' });
  descInput.value = site.description || '';
  notesInput.value = site.notes || '';

  const nameField = fieldWrap('Site name', nameInput, 'Give the site a name.');

  const form = el('form', { class: 'form', novalidate: true }, [
    el('div', { class: 'fieldset' }, [
      el('div', { class: 'legend', text: 'Location' }),
      nameField,
      el('div', { class: 'row' }, [fieldWrap('Country', countryInput), fieldWrap('Region', regionInput)]),
      el('div', { class: 'row' }, [fieldWrap('Latitude', latInput), fieldWrap('Longitude', lonInput)]),
    ]),
    el('div', { class: 'fieldset' }, [
      el('div', { class: 'legend', text: 'About' }),
      fieldWrap('Description', descInput),
      fieldWrap('Personal notes', notesInput),
    ]),
    el('div', { class: 'fab-row' }, [
      el('button', { class: 'btn btn-ghost', type: 'button', text: 'Cancel', onclick: () => go(`/site/${site.id}`) }),
      el('button', { class: 'btn btn-primary', type: 'submit', style: { flex: '1' } },
        [icon('check'), el('span', { text: 'Save site' })]),
    ]),
  ]);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    nameField.classList.toggle('has-error', !name);
    if (!name) { nameInput.focus(); return; }
    try {
      await store.saveSite({
        id: site.id,
        name,
        country: countryInput.value.trim(),
        region: regionInput.value.trim(),
        latitude: latInput.value === '' ? null : Number(latInput.value),
        longitude: lonInput.value === '' ? null : Number(lonInput.value),
        description: descInput.value.trim(),
        notes: notesInput.value.trim(),
      });
      toast('Site updated.');
      go(`/site/${site.id}`, { replace: true });
    } catch (err) {
      console.error(err);
      toast('Could not save the site.', 'err');
    }
  });

  return form;
}

function fieldWrap(label, control, error) {
  return el('div', { class: 'field' }, [
    el('span', { class: 'label', text: label }),
    control,
    error ? el('div', { class: 'err', text: error }) : null,
  ]);
}
