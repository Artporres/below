/**
 * dive-detail.js — everything recorded about one dive.
 * Empty fields are omitted rather than shown as blanks.
 */

import * as store from '../store.js';
import { go } from '../router.js';
import {
  el, icon, frag, kv, infoCard, metric, fmtDate, fmtDuration,
  round1, relativeDay, lightbox, confirmDialog, toast,
} from '../ui.js';

export default function diveView(id) {
  const dive = store.getDive(id);
  if (!dive) {
    return {
      chrome: { title: 'Dive not found', back: true },
      node: el('div', { class: 'empty' }, [
        el('div', { class: 'ic' }, [icon('alert')]),
        el('h3', { text: 'That dive is no longer in your logbook' }),
        el('button', { class: 'btn btn-primary', type: 'button', text: 'Back to logbook', onclick: () => go('/log') }),
      ]),
    };
  }

  const site = store.getSite(dive.siteId);
  const where = site ? [site.region, site.country].filter(Boolean).join(', ') : '';
  const photos = Array.isArray(dive.photos) ? dive.photos : [];

  const tags = [];
  if (dive.diveType) tags.push(el('span', { class: 'chip chip-aqua' }, [icon('wave'), el('span', { text: dive.diveType })]));
  if (dive.tankType) {
    const label = dive.tankType === 'Nitrox' && dive.nitroxPercentage
      ? `Nitrox ${dive.nitroxPercentage}%` : dive.tankType;
    tags.push(el('span', { class: 'chip chip-azure' }, [icon('tank'), el('span', { text: label })]));
  }
  if (dive.suitType) tags.push(el('span', { class: 'chip', text: dive.suitType }));
  if (dive.buddy) tags.push(el('span', { class: 'chip' }, [icon('user'), el('span', { text: dive.buddy })]));

  const chrome = {
    title: `Dive #${dive.diveNumber ?? ''}`.trim(),
    subtitle: relativeDay(dive.date),
    back: true,
    backTo: '/log',
    actions: [
      { label: 'Edit dive', iconName: 'edit', onClick: () => go(`/dive/${id}/edit`) },
      {
        label: 'Delete dive', iconName: 'trash',
        onClick: async () => {
          const yes = await confirmDialog({
            title: `Delete dive #${dive.diveNumber ?? ''}?`.replace(' #?', '?'),
            body: 'This removes the dive from your logbook. It cannot be undone.',
            confirmLabel: 'Delete', danger: true,
          });
          if (!yes) return;
          await store.deleteDive(id);
          toast('Dive deleted.');
          go('/log', { replace: true });
        },
      },
    ],
  };

  return {
    chrome,
    node: frag([
      el('div', { class: 'detail-hero', style: { marginTop: '10px' } }, [
        el('div', { class: 'dnum', text: `DIVE #${dive.diveNumber ?? '–'}` }),
        el('h2', { text: site ? site.name : 'Unknown site' }),
        el('div', { class: 'where', text: [fmtDate(dive.date, 'long'), where].filter(Boolean).join(' · ') }),
        tags.length ? el('div', { class: 'tags' }, tags) : null,
      ]),

      el('div', { class: 'big-metrics' }, [
        bigMetric(round1(dive.maxDepth), 'm', 'Max depth'),
        bigMetric(dive.duration ? Math.round(dive.duration) : null, 'min', 'Duration'),
        bigMetric(round1(dive.averageDepth), 'm', 'Avg depth'),
      ]),

      infoCard('Conditions', [
        kv('Water temperature', dive.waterTemperature !== null && dive.waterTemperature !== '' ? `${round1(dive.waterTemperature)} °C` : null),
        kv('Visibility', dive.visibility !== null && dive.visibility !== '' ? `${round1(dive.visibility)} m` : null),
        kv('Start time', dive.startTime || null),
        kv('Bottom time', dive.duration ? fmtDuration(dive.duration) : null),
      ]),

      infoCard('Equipment', [
        kv('Tank', dive.tankType || null),
        kv('Gas mixture', dive.tankType === 'Nitrox' && dive.nitroxPercentage ? `Nitrox ${dive.nitroxPercentage}%` : (dive.tankType === 'Air' ? 'Air (21%)' : null)),
        kv('Weight', dive.weight !== null && dive.weight !== '' ? `${round1(dive.weight)} kg` : null),
        kv('Suit', dive.suitType || null),
      ]),

      infoCard('People', [
        kv('Buddy', dive.buddy || null),
        kv('Dive centre', dive.diveCenter || null),
        kv('Certification', dive.certification || null),
      ]),

      site ? el('div', { class: 'card info-card' }, [
        el('div', { class: 'legend', text: 'Dive site' }),
        kv('Site', site.name),
        kv('Country', site.country || null),
        kv('Region', site.region || null),
        el('div', { class: 'kv' }, [
          el('div', { class: 'k', text: 'Directory' }),
          el('div', { class: 'v' }, [
            el('button', {
              class: 'btn btn-sm btn-ghost', type: 'button', text: 'Open site',
              onclick: () => go(`/site/${site.id}`),
            }),
          ]),
        ]),
      ]) : null,

      dive.marineLife ? proseCard('Marine life', dive.marineLife) : null,
      dive.notes ? proseCard('Notes', dive.notes) : null,

      photos.length ? el('div', { class: 'card info-card' }, [
        el('div', { class: 'legend', text: `Photos (${photos.length})` }),
        el('div', { class: 'gallery', style: { padding: '4px 0 14px' } },
          photos.map((src, i) => el('img', {
            src, alt: `Dive photo ${i + 1}`, loading: 'lazy',
            onclick: () => lightbox(src),
          }))),
      ]) : null,

      el('div', { class: 'fab-row' }, [
        el('button', { class: 'btn btn-ghost btn-block', type: 'button', onclick: () => go(`/dive/${id}/edit`) },
          [icon('edit'), el('span', { text: 'Edit this dive' })]),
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
