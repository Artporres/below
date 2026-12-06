/**
 * dashboard.js — Home: headline statistics, the most recent dive and a
 * short list of recent activity.
 */

import * as store from '../store.js';
import { go } from '../router.js';
import {
  el, icon, frag, statCard, emptyState, fmtDate,
  fmtHours, round1, relativeDay, metric,
} from '../ui.js';
import { diveRow, logDiveButton, sectionHead } from './components.js';

export default function dashboardView() {
  const dives = store.getDives();
  const s = store.summary();
  const settings = store.getSettings();

  const chrome = {
    brand: true,
    subtitle: settings.diverName ? `Welcome back, ${settings.diverName}` : null,
    actions: [{ label: 'Settings', iconName: 'gear', onClick: () => go('/settings') }],
  };

  if (!dives.length) {
    return {
      chrome,
      node: frag([
        emptyState({
          iconName: 'anchor',
          title: 'Your logbook is empty',
          body: 'Record your first dive and Below will start building your history, your sites and your statistics.',
          action: logDiveButton('Log your first dive'),
        }),
      ]),
    };
  }

  const hours = fmtHours(s.totalMinutes);
  const recent = dives.slice(0, 5);

  return {
    chrome,
    node: frag([
      heroCard(s.latest),

      el('div', { class: 'section' }, [
        el('div', { class: 'stat-grid' }, [
          statCard({ label: 'Dives', value: s.count, iconName: 'book', accent: 'aqua',
                     sub: s.count === 1 ? 'logged' : 'logged so far' }),
          statCard({ label: 'Bottom time', value: hours.value, unit: hours.unit, iconName: 'clock', accent: 'azure',
                     sub: `${s.totalMinutes.toLocaleString()} minutes` }),
          statCard({ label: 'Max depth', value: round1(s.maxDepth), unit: 'm', iconName: 'down', accent: 'coral',
                     sub: 'personal record' }),
          statCard({ label: 'Avg depth', value: round1(s.avgDepth), unit: 'm', iconName: 'gauge', accent: 'violet',
                     sub: s.avgDuration ? `${Math.round(s.avgDuration)} min average` : null }),
          statCard({ label: 'Dive sites', value: s.siteCount, iconName: 'pin', accent: 'aqua',
                     sub: s.countryCount ? `${s.countryCount} ${s.countryCount === 1 ? 'country' : 'countries'}` : null }),
          statCard({ label: 'Last dive', value: s.latest ? fmtDate(s.latest.date, 'short') : '—',
                     iconName: 'calendar', accent: 'sun', sub: s.latest ? relativeDay(s.latest.date) : null }),
        ]),
      ]),

      el('div', { class: 'fab-row' }, [logDiveButton('Log a dive', 'btn-block')]),

      el('div', { class: 'section' }, [
        sectionHead('Recent dives', dives.length > 5 ? 'See all' : null, () => go('/log')),
        el('div', { class: 'dive-list' }, recent.map(d => diveRow(d))),
      ]),
    ]),
  };
}

function heroCard(dive) {
  if (!dive) return null;
  const site = store.getSite(dive.siteId);
  const where = site ? [site.region, site.country].filter(Boolean).join(', ') : '';

  return el('div', { class: 'section', style: { marginTop: '14px' } }, [
    el('div', { class: 'hero' }, [
      el('div', { class: 'hero-top' }, [
        el('div', { style: { flex: '1', minWidth: '0' } }, [
          el('div', { class: 'eyebrow', text: `Latest · dive #${dive.diveNumber ?? '–'}` }),
          el('h2', { text: site ? site.name : 'Unknown site' }),
          el('div', { class: 'hero-loc', text: [fmtDate(dive.date), where].filter(Boolean).join(' · ') }),
        ]),
        el('button', {
          class: 'icon-btn', type: 'button', 'aria-label': 'Open this dive',
          onclick: () => go(`/dive/${dive.id}`),
        }, [icon('back', 'flip')]),
      ]),
      el('div', { class: 'hero-metrics' }, [
        heroMetric(round1(dive.maxDepth), 'm', 'Max depth'),
        heroMetric(dive.duration ? Math.round(dive.duration) : null, 'min', 'Duration'),
        heroMetric(round1(dive.waterTemperature), '°C', 'Water'),
      ]),
    ]),
  ]);
}

function heroMetric(value, unit, label) {
  return el('div', { class: 'hero-metric' }, [
    el('div', { class: 'k' }, [metric(value, unit)]),
    el('div', { class: 'l', text: label }),
  ]);
}
