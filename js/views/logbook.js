/**
 * logbook.js — the full dive history with search, filters and sorting.
 * Filter state lives in module scope so it survives navigation within a session.
 */

import * as store from '../store.js';
import { go } from '../router.js';
import { el, icon, frag, emptyState } from '../ui.js';
import { diveRow, logDiveButton } from './components.js';

const SORTS = [
  { key: 'newest',  label: 'Newest',  cmp: (a, b) => cmpDate(b, a) },
  { key: 'oldest',  label: 'Oldest',  cmp: (a, b) => cmpDate(a, b) },
  { key: 'deepest', label: 'Deepest', cmp: (a, b) => (num(b.maxDepth) - num(a.maxDepth)) || cmpDate(b, a) },
  { key: 'longest', label: 'Longest', cmp: (a, b) => (num(b.duration) - num(a.duration)) || cmpDate(b, a) },
];

const filters = {
  q: '',
  country: '',
  type: '',
  from: '',
  to: '',
  sort: 'newest',
  panelOpen: false,
};

const num = (v) => (v === null || v === undefined || v === '' ? -Infinity : Number(v));
function cmpDate(a, b) {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  return (a.diveNumber || 0) - (b.diveNumber || 0);
}

export default function logbookView(query = {}) {
  if (query.site) filters.q = store.siteLabel(query.site);

  const dives = store.getDives();
  const all = applyFilters(dives);

  const listWrap = el('div', { class: 'dive-list' });
  const countEl = el('div', { class: 'result-count' });

  const searchInput = el('input', {
    type: 'search', value: filters.q, placeholder: 'Search site, country or buddy',
    'aria-label': 'Search dives',
    oninput: (e) => { filters.q = e.target.value; refresh(); },
  });

  const countries = [...new Set(
    store.getSites().map(s => s.country).filter(Boolean)
  )].sort((a, b) => a.localeCompare(b));

  const countrySelect = select(
    [{ v: '', l: 'All countries' }, ...countries.map(c => ({ v: c, l: c }))],
    filters.country, (v) => { filters.country = v; refresh(); }
  );
  const typeSelect = select(
    [{ v: '', l: 'All types' }, ...store.DIVE_TYPES.map(t => ({ v: t, l: t }))],
    filters.type, (v) => { filters.type = v; refresh(); }
  );
  const fromInput = el('input', { type: 'date', value: filters.from, oninput: (e) => { filters.from = e.target.value; refresh(); } });
  const toInput   = el('input', { type: 'date', value: filters.to,   oninput: (e) => { filters.to = e.target.value; refresh(); } });

  const panel = el('div', { class: `filter-panel${filters.panelOpen ? ' open' : ''}` }, [
    el('div', { class: 'fp-row' }, [
      el('div', {}, [el('label', { text: 'Country' }), countrySelect]),
      el('div', {}, [el('label', { text: 'Dive type' }), typeSelect]),
    ]),
    el('div', { class: 'fp-row' }, [
      el('div', {}, [el('label', { text: 'From' }), fromInput]),
      el('div', {}, [el('label', { text: 'To' }), toInput]),
    ]),
    el('button', {
      class: 'btn btn-ghost btn-sm', type: 'button', text: 'Clear filters',
      onclick: () => {
        filters.country = ''; filters.type = ''; filters.from = ''; filters.to = '';
        countrySelect.value = ''; typeSelect.value = ''; fromInput.value = ''; toInput.value = '';
        refresh();
      },
    }),
  ]);

  const filterBtn = el('button', {
    class: 'pill', type: 'button', 'data-on': activeFilterCount() ? '1' : '0',
    onclick: () => {
      filters.panelOpen = !filters.panelOpen;
      panel.classList.toggle('open', filters.panelOpen);
    },
  }, [el('span', { text: filterLabel() })]);

  const sortPills = el('div', { class: 'filter-row' }, [
    filterBtn,
    ...SORTS.map(s => el('button', {
      class: 'pill', type: 'button', text: s.label,
      'data-on': filters.sort === s.key ? '1' : '0',
      onclick: (e) => {
        filters.sort = s.key;
        [...e.currentTarget.parentElement.children].forEach(c => {
          if (c !== filterBtn) c.dataset.on = c.textContent === s.label ? '1' : '0';
        });
        refresh();
      },
    })),
  ]);

  function filterLabel() {
    const n = activeFilterCount();
    return n ? `Filters · ${n}` : 'Filters';
  }

  function refresh() {
    const rows = applyFilters(store.getDives());
    filterBtn.dataset.on = activeFilterCount() ? '1' : '0';
    filterBtn.textContent = filterLabel();
    listWrap.replaceChildren();

    if (!rows.length) {
      countEl.textContent = '';
      listWrap.append(emptyState({
        iconName: 'search',
        title: 'No dives match',
        body: 'Try a different search term, or clear the filters.',
        action: el('button', {
          class: 'btn btn-ghost', type: 'button', text: 'Clear everything',
          onclick: () => {
            filters.q = ''; filters.country = ''; filters.type = ''; filters.from = ''; filters.to = '';
            searchInput.value = ''; countrySelect.value = ''; typeSelect.value = '';
            fromInput.value = ''; toInput.value = '';
            refresh();
          },
        }),
      }));
      return;
    }

    const total = store.getDives().length;
    countEl.textContent = rows.length === total
      ? `${total} ${total === 1 ? 'dive' : 'dives'}`
      : `${rows.length} of ${total} dives`;
    listWrap.append(...rows.map(d => diveRow(d)));
  }

  const chrome = {
    title: 'Logbook',
    subtitle: dives.length ? `${dives.length} ${dives.length === 1 ? 'dive' : 'dives'} recorded` : null,
    actions: [{ label: 'Log a dive', iconName: 'plus', onClick: () => go('/dive/new') }],
  };

  if (!dives.length) {
    return {
      chrome,
      node: emptyState({
        iconName: 'book',
        title: 'No dives yet',
        body: 'Every dive you log appears here, newest first, searchable and filterable.',
        action: logDiveButton('Log your first dive'),
      }),
    };
  }

  refresh();

  return {
    chrome,
    node: frag([
      el('div', { class: 'searchbar', style: { marginTop: '10px' } }, [icon('search'), searchInput]),
      sortPills,
      panel,
      el('div', { style: { height: '12px' } }),
      countEl,
      listWrap,
    ]),
  };

  function activeFilterCount() {
    return [filters.country, filters.type, filters.from, filters.to].filter(Boolean).length;
  }
}

function applyFilters(dives) {
  const q = filters.q.trim().toLowerCase();
  let rows = dives.filter(d => {
    const site = store.getSite(d.siteId);
    if (q) {
      const hay = [
        site?.name, site?.country, site?.region,
        d.buddy, d.diveCenter, d.diveType, d.marineLife, d.notes,
      ].filter(Boolean).join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (filters.country && (site?.country || '') !== filters.country) return false;
    if (filters.type && d.diveType !== filters.type) return false;
    if (filters.from && d.date < filters.from) return false;
    if (filters.to && d.date > filters.to) return false;
    return true;
  });
  const sort = SORTS.find(s => s.key === filters.sort) || SORTS[0];
  rows = rows.slice().sort(sort.cmp);
  return rows;
}

function select(options, value, onChange) {
  const sel = el('select', { onchange: (e) => onChange(e.target.value) },
    options.map(o => el('option', { value: o.v, text: o.l, selected: o.v === value })));
  sel.value = value;
  return sel;
}
