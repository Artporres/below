/**
 * store.js — the single source of truth for the app.
 * Keeps an in-memory mirror of IndexedDB, exposes CRUD + derived statistics,
 * and notifies subscribers so every open view re-renders after a change.
 */

import { db, newId } from './db.js';

export const DIVE_TYPES = ['Shore', 'Boat', 'Drift', 'Night', 'Wreck', 'Deep', 'Reef', 'Other'];
export const SUIT_TYPES = ['Shorty', '3mm', '5mm', '7mm', 'Drysuit', 'Other'];
export const TANK_TYPES = ['Air', 'Nitrox'];

const DEFAULT_SETTINGS = {
  key: 'app',
  preferredUnits: 'metric',
  preferredTheme: 'dark',
  diverName: '',
  certificationLevel: '',
};

const state = {
  dives: [],
  sites: [],
  settings: { ...DEFAULT_SETTINGS },
  ready: false,
};

const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function emit() {
  for (const fn of listeners) {
    try { fn(); } catch (err) { console.error('[store] listener failed', err); }
  }
}

/* ---------------------------------------------------------- load */

export async function init() {
  const [dives, sites, settings] = await Promise.all([
    db.getAll('dives'),
    db.getAll('sites'),
    db.get('settings', 'app'),
  ]);
  state.dives = dives.map(normaliseDive);
  state.sites = sites;
  state.settings = { ...DEFAULT_SETTINGS, ...(settings || {}) };
  state.ready = true;
  sortDives();
}

function normaliseDive(d) {
  // Defensive: photos arrived as blobs/strings from imports of other versions.
  if (!Array.isArray(d.photos)) d.photos = [];
  return d;
}

function sortDives() {
  state.dives.sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    const at = a.startTime || '', bt = b.startTime || '';
    if (at !== bt) return at < bt ? 1 : -1;
    return (b.diveNumber || 0) - (a.diveNumber || 0);
  });
}

/* ---------------------------------------------------------- reads */

export const getDives = () => state.dives;
export const getSites = () => state.sites;
export const getSettings = () => state.settings;
export const isReady = () => state.ready;

export const getDive = (id) => state.dives.find(d => d.id === id) || null;
export const getSite = (id) => state.sites.find(s => s.id === id) || null;

export function divesAtSite(siteId) {
  return state.dives.filter(d => d.siteId === siteId);
}

export function nextDiveNumber() {
  if (!state.dives.length) return 1;
  return Math.max(0, ...state.dives.map(d => Number(d.diveNumber) || 0)) + 1;
}

export function siteLabel(siteId) {
  const s = getSite(siteId);
  return s ? s.name : 'Unknown site';
}

export function siteWhere(site) {
  if (!site) return '';
  return [site.region, site.country].filter(Boolean).join(', ');
}

/* ---------------------------------------------------------- writes */

export async function saveSite(input) {
  const now = new Date().toISOString();
  if (input.id) {
    const existing = getSite(input.id);
    const merged = { ...existing, ...input };
    await db.put('sites', merged);
    const i = state.sites.findIndex(s => s.id === input.id);
    if (i >= 0) state.sites[i] = merged; else state.sites.push(merged);
    emit();
    return merged;
  }
  const site = {
    id: newId('site'),
    name: (input.name || '').trim(),
    country: (input.country || '').trim(),
    region: (input.region || '').trim(),
    description: input.description || '',
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
    notes: input.notes || '',
    createdAt: now,
  };
  await db.put('sites', site);
  state.sites.push(site);
  emit();
  return site;
}

/** Find a site by name (case-insensitive), optionally scoped to a country. */
export function findSiteByName(name, country) {
  const n = (name || '').trim().toLowerCase();
  if (!n) return null;
  return state.sites.find(s =>
    s.name.trim().toLowerCase() === n &&
    (!country || !s.country || s.country.trim().toLowerCase() === country.trim().toLowerCase())
  ) || null;
}

export async function saveDive(input) {
  const now = new Date().toISOString();
  if (input.id && getDive(input.id)) {
    const existing = getDive(input.id);
    const merged = { ...existing, ...input, updatedAt: now };
    await db.put('dives', merged);
    const i = state.dives.findIndex(d => d.id === input.id);
    state.dives[i] = merged;
    sortDives();
    emit();
    return merged;
  }
  const dive = {
    ...input,
    id: input.id || newId('dive'),
    createdAt: now,
    updatedAt: now,
  };
  await db.put('dives', dive);
  state.dives.push(normaliseDive(dive));
  sortDives();
  emit();
  return dive;
}

export async function deleteDive(id) {
  await db.deleteDive(id);
  state.dives = state.dives.filter(d => d.id !== id);
  emit();
}

export async function deleteSite(id) {
  await db.del('sites', id);
  state.sites = state.sites.filter(s => s.id !== id);
  emit();
}

export async function updateSettings(patch) {
  const next = { ...state.settings, ...patch, key: 'app' };
  await db.put('settings', next);
  state.settings = next;
  emit();
  return next;
}

/* ---------------------------------------------------------- derived stats */

const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
const defined = (arr) => arr.filter(v => v !== null && !Number.isNaN(v));

export function summary() {
  const dives = state.dives;
  const depths = defined(dives.map(d => num(d.maxDepth)));
  const durations = defined(dives.map(d => num(d.duration)));
  const siteIds = new Set(dives.map(d => d.siteId).filter(Boolean));

  return {
    count: dives.length,
    totalMinutes: durations.reduce((a, b) => a + b, 0),
    maxDepth: depths.length ? Math.max(...depths) : null,
    avgDepth: depths.length ? depths.reduce((a, b) => a + b, 0) / depths.length : null,
    avgDuration: durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null,
    latest: dives[0] || null,
    siteCount: siteIds.size,
    countryCount: new Set(
      dives.map(d => getSite(d.siteId)?.country).filter(Boolean).map(c => c.toLowerCase())
    ).size,
  };
}

/** Deepest / longest dives, for the stats screen. */
export function records() {
  let deepest = null, longest = null;
  for (const d of state.dives) {
    const depth = num(d.maxDepth), dur = num(d.duration);
    if (depth !== null && (!deepest || depth > num(deepest.maxDepth))) deepest = d;
    if (dur !== null && (!longest || dur > num(longest.duration))) longest = d;
  }
  return { deepest, longest };
}

/** Dives per month for a given year → array of 12 counts. */
export function divesByMonth(year) {
  const out = new Array(12).fill(0);
  for (const d of state.dives) {
    if (!d.date) continue;
    const [y, m] = d.date.split('-');
    if (Number(y) === year) out[Number(m) - 1]++;
  }
  return out;
}

export function divesByYear() {
  const map = new Map();
  for (const d of state.dives) {
    if (!d.date) continue;
    const y = Number(d.date.slice(0, 4));
    if (!Number.isFinite(y)) continue;
    map.set(y, (map.get(y) || 0) + 1);
  }
  return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([year, count]) => ({ year, count }));
}

export function activeYears() {
  return divesByYear().map(r => r.year).sort((a, b) => b - a);
}

function tally(keyFn) {
  const map = new Map();
  for (const d of state.dives) {
    const k = keyFn(d);
    if (!k) continue;
    map.set(k, (map.get(k) || 0) + 1);
  }
  return [...map.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export const divesByCountry = () => tally(d => getSite(d.siteId)?.country || null);
export const divesByType    = () => tally(d => d.diveType || null);
export const divesBySite    = () => tally(d => getSite(d.siteId)?.name || null);

/** Depth histogram in 10 m bands. */
export function depthDistribution() {
  const bands = [
    { label: '0–10',  min: 0,  max: 10 },
    { label: '10–20', min: 10, max: 20 },
    { label: '20–30', min: 20, max: 30 },
    { label: '30–40', min: 30, max: 40 },
    { label: '40+',   min: 40, max: Infinity },
  ].map(b => ({ ...b, count: 0 }));

  for (const d of state.dives) {
    const depth = num(d.maxDepth);
    if (depth === null || Number.isNaN(depth)) continue;
    const band = bands.find(b => depth > b.min && depth <= b.max) || (depth <= 0 ? bands[0] : bands[4]);
    band.count++;
  }
  return bands;
}

/** Per-site aggregates used by the Sites screen. */
export function siteStats(siteId) {
  const dives = divesAtSite(siteId);
  const depths = defined(dives.map(d => num(d.maxDepth)));
  const durations = defined(dives.map(d => num(d.duration)));
  return {
    count: dives.length,
    maxDepth: depths.length ? Math.max(...depths) : null,
    totalMinutes: durations.reduce((a, b) => a + b, 0),
    lastDate: dives.length ? dives.map(d => d.date).sort().pop() : null,
    dives,
  };
}

/* ---------------------------------------------------------- export / import */

export function exportPayload() {
  return {
    format: 'below-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: state.settings,
    sites: state.sites,
    dives: state.dives,
  };
}

/**
 * Import a backup. mode 'replace' wipes existing data; 'merge' keeps it and
 * adds records whose ids are new, remapping site ids where they collide.
 * Returns a report of what happened.
 */
export async function importPayload(payload, mode = 'replace') {
  if (!payload || typeof payload !== 'object') throw new Error('That file is not valid JSON.');
  const dives = Array.isArray(payload.dives) ? payload.dives : null;
  const sites = Array.isArray(payload.sites) ? payload.sites : null;
  if (!dives || !sites) throw new Error('That file does not look like a Below backup.');

  const cleanSites = sites.filter(s => s && s.id && typeof s.name === 'string');
  const cleanDives = dives.filter(d => d && d.id && d.date);

  if (mode === 'replace') {
    const settings = payload.settings
      ? { ...DEFAULT_SETTINGS, ...payload.settings, key: 'app' }
      : state.settings;
    await db.replaceAll({ dives: cleanDives, sites: cleanSites, settings });
    state.sites = cleanSites;
    state.dives = cleanDives.map(normaliseDive);
    state.settings = settings;
    sortDives();
    emit();
    return { sites: cleanSites.length, dives: cleanDives.length, skipped: 0, mode };
  }

  // merge
  const siteIdMap = new Map();
  const addedSites = [];
  for (const s of cleanSites) {
    const twin = findSiteByName(s.name, s.country);
    if (twin) { siteIdMap.set(s.id, twin.id); continue; }
    if (getSite(s.id)) {
      const copy = { ...s, id: newId('site') };
      siteIdMap.set(s.id, copy.id);
      addedSites.push(copy);
    } else {
      siteIdMap.set(s.id, s.id);
      addedSites.push(s);
    }
  }

  const addedDives = [];
  let skipped = 0;
  let nextNum = nextDiveNumber();
  for (const d of cleanDives) {
    if (getDive(d.id)) { skipped++; continue; }
    const copy = { ...d, siteId: siteIdMap.get(d.siteId) || d.siteId };
    if (!Array.isArray(copy.photos)) copy.photos = [];
    if (state.dives.some(x => Number(x.diveNumber) === Number(copy.diveNumber))) {
      copy.diveNumber = nextNum++;
    }
    addedDives.push(copy);
  }

  if (addedSites.length) await db.putMany('sites', addedSites);
  if (addedDives.length) await db.putMany('dives', addedDives);
  state.sites.push(...addedSites);
  state.dives.push(...addedDives.map(normaliseDive));
  sortDives();
  emit();
  return { sites: addedSites.length, dives: addedDives.length, skipped, mode };
}

export async function wipeAll() {
  await db.clear(['dives', 'sites']);
  state.dives = [];
  state.sites = [];
  emit();
}
