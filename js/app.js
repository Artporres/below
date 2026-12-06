/**
 * app.js — boots the store, wires the router to the views, renders the
 * chrome (top bar + tab bar) and registers the service worker.
 */

import * as store from './store.js';
import { defineRoutes, start, go, back, currentMatch } from './router.js';
import { el, clear, icon, logoMark, toast } from './ui.js';

import dashboardView from './views/dashboard.js';
import logbookView   from './views/logbook.js';
import sitesView     from './views/sites.js';
import statsView     from './views/stats.js';
import diveFormView  from './views/dive-form.js';
import diveView      from './views/dive-detail.js';
import siteView      from './views/site-detail.js';
import settingsView  from './views/settings.js';

const viewEl = document.getElementById('view');
const topbarEl = document.getElementById('topbar');
const tabbarEl = document.getElementById('tabbar');

const TABS = [
  { path: '/',      label: 'Home',    iconName: 'home'  },
  { path: '/log',   label: 'Logbook', iconName: 'book'  },
  { path: '/sites', label: 'Sites',   iconName: 'pin'   },
  { path: '/stats', label: 'Stats',   iconName: 'chart' },
];

/** Scroll position per route path, restored when navigating back. */
const scrollMemory = new Map();
let activeTeardown = null;
let lastPath = null;

defineRoutes({
  '/':               () => dashboardView(),
  '/log':            (p, q) => logbookView(q),
  '/sites':          () => sitesView(),
  '/stats':          () => statsView(),
  '/settings':       () => settingsView(),
  '/dive/new':       (p, q) => diveFormView({ mode: 'new', query: q }),
  '/dive/:id':       (p) => diveView(p.id),
  '/dive/:id/edit':  (p) => diveFormView({ mode: 'edit', id: p.id }),
  '/site/:id':       (p) => siteView(p.id),
  '/site/:id/edit':  (p) => siteView(p.id, { edit: true }),
});

/* ---------------------------------------------------------- chrome */

/** Detail screens belong to the tab they were opened from. */
const TAB_FOR_PREFIX = [
  ['/dive', '/log'],
  ['/site', '/sites'],
  ['/log', '/log'],
  ['/sites', '/sites'],
  ['/stats', '/stats'],
];

function renderTabs(path) {
  clear(tabbarEl);
  const owner = TAB_FOR_PREFIX.find(([prefix]) => path === prefix || path.startsWith(prefix + '/'));
  const activeTab = owner ? TABS.find(t => t.path === owner[1]) : TABS[0];
  const inner = el('div', { class: 'tabbar-inner' });
  for (const t of TABS) {
    const isActive = activeTab ? activeTab.path === t.path : t.path === '/';
    inner.append(el('button', {
      class: 'tab', type: 'button',
      'aria-current': isActive ? 'page' : null,
      onclick: () => go(t.path),
    }, [icon(t.iconName), el('span', { text: t.label })]));
  }
  tabbarEl.append(inner);
}

function renderTopbar(config) {
  clear(topbarEl);
  const inner = el('div', { class: 'topbar-inner' });

  if (config.back) {
    inner.append(el('button', {
      class: 'icon-btn', type: 'button', 'aria-label': 'Go back',
      onclick: () => back(config.backTo || '/'),
    }, [icon('back')]));
  }

  if (config.brand) {
    inner.append(el('div', { class: 'brand' }, [
      logoMark(),
      el('h1', {}, [
        el('span', { text: 'Below' }),
        config.subtitle ? el('span', { class: 'sub', text: config.subtitle }) : null,
      ]),
    ]));
  } else {
    inner.append(el('h1', {}, [
      el('span', { text: config.title || '' }),
      config.subtitle ? el('span', { class: 'sub', text: config.subtitle }) : null,
    ]));
  }

  for (const action of (config.actions || [])) {
    inner.append(el('button', {
      class: 'icon-btn', type: 'button', 'aria-label': action.label,
      title: action.label, onclick: action.onClick,
    }, [icon(action.iconName)]));
  }

  topbarEl.append(inner);
}

/* ---------------------------------------------------------- rendering */

function renderMatch(match) {
  if (!match) { go('/', { replace: true }); return; }

  if (lastPath && lastPath !== match.path) {
    scrollMemory.set(lastPath, window.scrollY);
  }

  if (typeof activeTeardown === 'function') {
    try { activeTeardown(); } catch (err) { console.error(err); }
  }
  activeTeardown = null;

  let result;
  try {
    result = match.route.handler(match.params, match.query);
  } catch (err) {
    console.error('[app] view failed', err);
    toast('Something went wrong rendering that screen.', 'err');
    result = { chrome: { brand: true }, node: el('div', { class: 'empty' }, [
      el('h3', { text: 'That screen could not be opened' }),
      el('p', { text: String(err && err.message || err) }),
    ]) };
  }

  const { chrome = {}, node, teardown } = result;
  activeTeardown = teardown || null;

  renderTopbar(chrome);
  renderTabs(match.path);
  clear(viewEl);
  viewEl.append(node);

  const restore = match.path !== lastPath ? (scrollMemory.get(match.path) || 0) : window.scrollY;
  window.scrollTo(0, restore);
  lastPath = match.path;
  updateTopbarShadow();
}

/** Re-render the current route in place (used when the store changes). */
let rerenderQueued = false;
function scheduleRerender() {
  if (rerenderQueued) return;
  rerenderQueued = true;
  queueMicrotask(() => {
    rerenderQueued = false;
    const match = currentMatch();
    if (!match) return;
    if (match.route.pattern.includes('/edit') || match.route.pattern === '/dive/new') return;
    const y = window.scrollY;
    scrollMemory.set(match.path, y);
    renderMatch(match);
    window.scrollTo(0, y);
  });
}

function updateTopbarShadow() {
  topbarEl.classList.toggle('is-scrolled', window.scrollY > 6);
}

/* ---------------------------------------------------------- boot */

function applyTheme(theme) {
  const resolved = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = resolved;
  const meta = document.querySelector('meta[name="theme-color"]');
  // Read the resolved token rather than repeating palette values here, so the
  // browser chrome follows whichever palette is active without being told.
  if (meta) {
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    if (bg) meta.content = bg;
  }
}

async function boot() {
  try {
    await store.init();
  } catch (err) {
    console.error('[app] store failed to load', err);
    clear(viewEl);
    viewEl.append(el('div', { class: 'empty' }, [
      el('h3', { text: 'Below could not open its database' }),
      el('p', { text: 'Private browsing can block local storage. Try a normal window, then reload.' }),
    ]));
    return;
  }

  applyTheme(store.getSettings().preferredTheme);
  store.subscribe(() => {
    applyTheme(store.getSettings().preferredTheme);
    scheduleRerender();
  });

  window.addEventListener('scroll', updateTopbarShadow, { passive: true });
  start(renderMatch);

  registerServiceWorker();
}

/** Registers the worker that makes Below work offline. */
function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const register = () => navigator.serviceWorker
    .register('sw.js')
    .catch(err => console.warn('[app] service worker failed to register', err));
  // boot() is async, so `load` has usually fired by the time we get here.
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

boot();
