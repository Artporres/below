/**
 * components.js — pieces shared across more than one screen.
 */

import { el, icon, fmtDate, fmtDuration, round1 } from '../ui.js';
import * as store from '../store.js';
import { go } from '../router.js';

export function diveRow(dive, { showSite = true } = {}) {
  const site = store.getSite(dive.siteId);
  // When the row's title already carries the date, the meta line omits it.
  const metaBits = showSite ? [fmtDate(dive.date)] : [];
  if (showSite && site && site.country) metaBits.push(site.country);
  if (dive.diveType) metaBits.push(dive.diveType);
  if (!showSite && dive.startTime) metaBits.push(dive.startTime);
  if (!metaBits.length) metaBits.push(fmtDate(dive.date));

  const meta = el('div', { class: 'meta' });
  metaBits.forEach((bit, i) => {
    if (i) meta.append(el('span', { class: 'dot', text: '·' }));
    meta.append(el('span', { text: bit }));
  });

  return el('button', {
    class: 'dive-row', type: 'button',
    onclick: () => go(`/dive/${dive.id}`),
  }, [
    el('div', { class: 'dive-num' }, [
      el('span', { class: 'hash', text: 'DIVE' }),
      el('span', { class: 'n', text: String(dive.diveNumber ?? '–') }),
    ]),
    el('div', { class: 'dive-main' }, [
      el('div', { class: 'site', text: showSite ? (site ? site.name : 'Unknown site') : fmtDate(dive.date, 'long') }),
      meta,
    ]),
    el('div', { class: 'dive-stats' }, [
      el('div', { class: 'depth', text: dive.maxDepth ? `${round1(dive.maxDepth)} m` : '—' }),
      el('div', { class: 'dur', text: dive.duration ? fmtDuration(dive.duration) : '—' }),
    ]),
  ]);
}

export function siteCard(site) {
  const s = store.siteStats(site.id);
  return el('button', {
    class: 'site-card', type: 'button',
    onclick: () => go(`/site/${site.id}`),
  }, [
    el('div', { class: 'site-pin' }, [icon('pin')]),
    el('div', { class: 'body' }, [
      el('div', { class: 'name', text: site.name }),
      el('div', { class: 'where', text: store.siteWhere(site) || 'No location set' }),
    ]),
    el('div', { class: 'count' }, [
      el('div', { class: 'n', text: String(s.count) }),
      el('div', { class: 'l', text: s.count === 1 ? 'dive' : 'dives' }),
    ]),
  ]);
}

export function logDiveButton(label = 'Log a dive', extraClass = '') {
  return el('button', {
    class: `btn btn-primary ${extraClass}`.trim(), type: 'button',
    onclick: () => go('/dive/new'),
  }, [icon('plus'), el('span', { text: label })]);
}

export function sectionHead(title, linkLabel, onLink) {
  return el('div', { class: 'section-head' }, [
    el('h2', { text: title }),
    linkLabel ? el('button', { class: 'link', type: 'button', text: linkLabel, onclick: onLink }) : null,
  ]);
}
