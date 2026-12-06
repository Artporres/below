/**
 * sites.js — the personal dive-site directory, built from logged dives.
 */

import * as store from '../store.js';
import { go } from '../router.js';
import { el, icon, frag, emptyState } from '../ui.js';
import { siteCard } from './components.js';

const ui = { q: '', sort: 'dives' };

export default function sitesView() {
  const sites = store.getSites();

  const chrome = {
    title: 'Sites',
    subtitle: sites.length ? `${sites.length} ${sites.length === 1 ? 'site' : 'sites'} in your directory` : null,
  };

  if (!sites.length) {
    return {
      chrome,
      node: emptyState({
        iconName: 'pin',
        title: 'No sites yet',
        body: 'Dive sites are added automatically when you log a dive. Log one and it will appear here.',
        action: el('button', { class: 'btn btn-primary', type: 'button', onclick: () => go('/dive/new') },
          [icon('plus'), el('span', { text: 'Log a dive' })]),
      }),
    };
  }

  const listWrap = el('div', { class: 'dive-list' });
  const countEl = el('div', { class: 'result-count' });

  const searchInput = el('input', {
    type: 'search', value: ui.q, placeholder: 'Search sites or countries',
    'aria-label': 'Search sites',
    oninput: (e) => { ui.q = e.target.value; refresh(); },
  });

  const sorts = [
    { key: 'dives',   label: 'Most dived' },
    { key: 'name',    label: 'A–Z' },
    { key: 'recent',  label: 'Recent' },
    { key: 'deepest', label: 'Deepest' },
  ];
  const sortRow = el('div', { class: 'filter-row' }, sorts.map(s => el('button', {
    class: 'pill', type: 'button', text: s.label,
    'data-on': ui.sort === s.key ? '1' : '0',
    onclick: (e) => {
      ui.sort = s.key;
      [...e.currentTarget.parentElement.children].forEach(c => { c.dataset.on = c.textContent === s.label ? '1' : '0'; });
      refresh();
    },
  })));

  function refresh() {
    const q = ui.q.trim().toLowerCase();
    let rows = store.getSites().filter(s =>
      !q || [s.name, s.country, s.region].filter(Boolean).join(' ').toLowerCase().includes(q)
    );

    const stat = (s) => store.siteStats(s.id);
    rows.sort((a, b) => {
      const sa = stat(a), sb = stat(b);
      if (ui.sort === 'name') return a.name.localeCompare(b.name);
      if (ui.sort === 'recent') return String(sb.lastDate || '').localeCompare(String(sa.lastDate || ''));
      if (ui.sort === 'deepest') return (sb.maxDepth ?? -1) - (sa.maxDepth ?? -1);
      return sb.count - sa.count || a.name.localeCompare(b.name);
    });

    listWrap.replaceChildren();
    if (!rows.length) {
      countEl.textContent = '';
      listWrap.append(emptyState({ iconName: 'search', title: 'No sites match', body: 'Try another search term.' }));
      return;
    }
    const total = store.getSites().length;
    countEl.textContent = rows.length === total
      ? `${total} ${total === 1 ? 'site' : 'sites'}`
      : `${rows.length} of ${total} sites`;
    listWrap.append(...rows.map(siteCard));
  }

  refresh();

  const byCountry = store.divesByCountry();

  return {
    chrome,
    node: frag([
      el('div', { class: 'searchbar', style: { marginTop: '10px' } }, [icon('search'), searchInput]),
      sortRow,
      byCountry.length > 1 ? el('div', { class: 'section' }, [
        el('div', { class: 'stat-grid stat-grid-3' }, byCountry.slice(0, 3).map(c =>
          el('div', { class: 'stat', style: { '--accent': 'var(--azure)', '--accent-soft': 'var(--azure-soft)' } }, [
            // No globe icon here, unlike the other stat cards: three of these
            // share a 375px row, and the icon costs the 20px that decides
            // whether a name like "Indonesia" fits or gets an ellipsis.
            el('div', { class: 'stat-label stat-label-wide' }, [el('span', { text: c.label })]),
            el('div', { class: 'stat-value' }, [
              el('span', { text: String(c.count) }),
              el('span', { class: 'unit', text: c.count === 1 ? ' dive' : ' dives' }),
            ]),
          ])
        )),
      ]) : null,
      el('div', { style: { height: '14px' } }),
      countEl,
      listWrap,
    ]),
  };
}
