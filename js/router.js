/**
 * router.js — hash routing. Routes are declared as patterns like
 * "/dive/:id/edit"; the matched params are handed to the view factory.
 */

const routes = [];
let current = null;
let onChange = () => {};

export function defineRoutes(defs) {
  routes.length = 0;
  for (const [pattern, handler] of Object.entries(defs)) {
    const parts = pattern.split('/').filter(Boolean);
    routes.push({ pattern, parts, handler });
  }
}

function parse(hash) {
  const raw = (hash || '').replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  const segs = pathPart.split('/').filter(Boolean);
  const query = Object.fromEntries(new URLSearchParams(queryPart || ''));

  for (const route of routes) {
    if (route.parts.length !== segs.length) continue;
    const params = {};
    let ok = true;
    for (let i = 0; i < route.parts.length; i++) {
      const p = route.parts[i];
      if (p.startsWith(':')) params[p.slice(1)] = decodeURIComponent(segs[i]);
      else if (p !== segs[i]) { ok = false; break; }
    }
    if (ok) return { route, params, query, path: '/' + segs.join('/') };
  }
  return null;
}

export function start(handler) {
  onChange = handler;
  window.addEventListener('hashchange', dispatch);
  dispatch();
}

function dispatch() {
  const match = parse(location.hash);
  current = match;
  onChange(match);
}

export const currentMatch = () => current;

export function go(path, { replace = false } = {}) {
  const target = `#${path}`;
  if (location.hash === target) { dispatch(); return; }
  if (replace) location.replace(target);
  else location.hash = target;
}

export function back(fallback = '/') {
  if (history.length > 1) history.back();
  else go(fallback, { replace: true });
}
