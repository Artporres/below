/**
 * stats.js — diving statistics, drawn with plain DOM bars (no chart library).
 */

import * as store from '../store.js';
import { go } from '../router.js';
import {
  el, icon, frag, emptyState, statCard, fmtDate, fmtHours,
  round1, MONTHS_SHORT, metric,
} from '../ui.js';

let selectedYear = null;

export default function statsView() {
  const dives = store.getDives();
  const chrome = { title: 'Stats', subtitle: dives.length ? `Across ${dives.length} ${dives.length === 1 ? 'dive' : 'dives'}` : null };

  if (!dives.length) {
    return {
      chrome,
      node: emptyState({
        iconName: 'chart',
        title: 'Nothing to measure yet',
        body: 'Your statistics are calculated from the dives you log. Record a few and this screen fills up.',
        action: el('button', { class: 'btn btn-primary', type: 'button', onclick: () => go('/dive/new') },
          [icon('plus'), el('span', { text: 'Log a dive' })]),
      }),
    };
  }

  const s = store.summary();
  const { deepest, longest } = store.records();
  const years = store.activeYears();
  if (selectedYear === null || !years.includes(selectedYear)) selectedYear = years[0];

  const hours = fmtHours(s.totalMinutes);
  const monthChart = el('div', {});

  function renderMonths() {
    const counts = store.divesByMonth(selectedYear);
    const max = Math.max(1, ...counts);
    monthChart.replaceChildren(el('div', { class: 'bars' }, counts.map((n, i) =>
      el('div', { class: 'bar-col' }, [
        el('div', { class: 'bar-track' }, [
          el('div', {
            class: 'bar',
            dataset: { zero: n === 0 ? '1' : '0' },
            style: { height: `${n === 0 ? 3 : Math.max(8, (n / max) * 100)}%` },
          }, [n > 0 ? el('span', { class: 'bval', text: String(n) }) : null]),
        ]),
        el('div', { class: 'blabel', text: MONTHS_SHORT[i] }),
      ])
    )));
  }
  renderMonths();

  const yearSwitch = years.length > 1
    ? el('div', { class: 'year-switch' }, years.map(y => el('button', {
        class: 'pill', type: 'button', text: String(y),
        'data-on': y === selectedYear ? '1' : '0',
        onclick: (e) => {
          selectedYear = y;
          [...e.currentTarget.parentElement.children].forEach(c => { c.dataset.on = c.textContent === String(y) ? '1' : '0'; });
          renderMonths();
        },
      })))
    : null;

  const byYear = store.divesByYear();
  const byCountry = store.divesByCountry();
  const byType = store.divesByType();
  const depths = store.depthDistribution();
  const topSites = store.divesBySite().slice(0, 5);

  return {
    chrome,
    node: frag([
      el('div', { class: 'section', style: { marginTop: '12px' } }, [
        el('div', { class: 'stat-grid' }, [
          statCard({ label: 'Total dives', value: s.count, iconName: 'book', accent: 'aqua' }),
          statCard({ label: 'Underwater', value: hours.value, unit: hours.unit, iconName: 'clock', accent: 'azure',
                     sub: `${s.totalMinutes.toLocaleString()} min` }),
          statCard({ label: 'Avg duration', value: s.avgDuration ? Math.round(s.avgDuration) : null, unit: 'min',
                     iconName: 'gauge', accent: 'violet' }),
          statCard({ label: 'Avg depth', value: round1(s.avgDepth), unit: 'm', iconName: 'down', accent: 'coral' }),
          statCard({ label: 'Sites', value: s.siteCount, iconName: 'pin', accent: 'aqua' }),
          statCard({ label: 'Countries', value: s.countryCount, iconName: 'globe', accent: 'sun' }),
        ]),
      ]),

      recordCard(deepest, longest),

      chartCard('Dives per month', String(selectedYear), [yearSwitch, monthChart]),

      byYear.length > 1
        ? chartCard('Dives per year', 'Your diving history', [
            el('div', { class: 'hbars' }, hbars(byYear.map(r => ({ label: String(r.year), count: r.count })), 0)),
          ])
        : null,

      chartCard('Depth distribution', 'Max depth per dive, in 10 m bands', [
        el('div', { class: 'hbars' }, hbars(depths.map(b => ({ label: `${b.label} m`, count: b.count })), 1, true)),
      ]),

      byType.length
        ? chartCard('Dives by type', `${byType.length} ${byType.length === 1 ? 'type' : 'types'} recorded`, [
            el('div', { class: 'hbars' }, hbars(byType, 2)),
          ])
        : null,

      byCountry.length
        ? chartCard('Dives by country', `${byCountry.length} ${byCountry.length === 1 ? 'country' : 'countries'}`, [
            el('div', { class: 'hbars' }, hbars(byCountry, 0)),
          ])
        : null,

      topSites.length > 1
        ? chartCard('Most dived sites', 'Your top five', [
            el('div', { class: 'hbars' }, hbars(topSites, 3)),
          ])
        : null,
    ]),
  };
}

function hbars(rows, tone = 0, keepZeros = false) {
  const visible = keepZeros ? rows : rows.filter(r => r.count > 0);
  const max = Math.max(1, ...visible.map(r => r.count));
  const cls = ['', 'c1', 'c2', 'c3'][tone] || '';
  return visible.map(r => el('div', { class: `hbar ${cls}`.trim(), 'data-zero': r.count === 0 ? '1' : null }, [
    el('div', { class: 'hb-top' }, [
      el('span', { class: 'n', text: r.label }),
      el('span', { class: 'v', text: String(r.count) }),
    ]),
    el('div', { class: 'hb-track' }, [
      el('div', { class: 'hb-fill', style: { width: `${r.count === 0 ? 0 : Math.max(3, (r.count / max) * 100)}%` } }),
    ]),
  ]));
}

function chartCard(title, sub, children) {
  return el('div', { class: 'card chart-card' }, [
    el('h3', { text: title }),
    sub ? el('div', { class: 'csub', text: sub }) : null,
    ...children.filter(Boolean),
  ]);
}

function recordCard(deepest, longest) {
  if (!deepest && !longest) return null;
  const item = (dive, value, unit, label, iconName) => {
    if (!dive) return null;
    const site = store.getSite(dive.siteId);
    return el('button', {
      class: 'dive-row', type: 'button', style: { width: '100%' },
      onclick: () => go(`/dive/${dive.id}`),
    }, [
      el('div', { class: 'site-pin' }, [icon(iconName)]),
      el('div', { class: 'dive-main' }, [
        el('div', { class: 'site', text: site ? site.name : 'Unknown site' }),
        el('div', { class: 'meta' }, [el('span', { text: `${label} · ${fmtDate(dive.date)}` })]),
      ]),
      el('div', { class: 'dive-stats' }, [el('div', { class: 'depth' }, [metric(value, unit)])]),
    ]);
  };

  return el('div', { class: 'section' }, [
    el('div', { class: 'section-head' }, [el('h2', { text: 'Personal records' })]),
    el('div', { class: 'dive-list' }, [
      item(deepest, round1(deepest?.maxDepth), 'm', 'Deepest dive', 'down'),
      item(longest, longest?.duration ? Math.round(longest.duration) : null, 'min', 'Longest dive', 'clock'),
    ]),
  ]);
}
