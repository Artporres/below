/**
 * exporters.js — turns the logbook into files the diver can keep:
 * a full JSON backup (restorable) and a CSV of the dive table (for spreadsheets).
 */

import * as store from './store.js';
import { csvEscape, todayISO } from './ui.js';

export const CSV_COLUMNS = [
  ['Dive number',    d => d.diveNumber],
  ['Date',           d => d.date],
  ['Start time',     d => d.startTime],
  ['Site',           d => store.getSite(d.siteId)?.name || ''],
  ['Country',        d => store.getSite(d.siteId)?.country || ''],
  ['Region',         d => store.getSite(d.siteId)?.region || ''],
  ['Dive type',      d => d.diveType],
  ['Max depth (m)',  d => d.maxDepth],
  ['Avg depth (m)',  d => d.averageDepth],
  ['Duration (min)', d => d.duration],
  ['Water temp (C)', d => d.waterTemperature],
  ['Visibility (m)', d => d.visibility],
  ['Tank',           d => d.tankType],
  ['Nitrox (%)',     d => d.nitroxPercentage],
  ['Weight (kg)',    d => d.weight],
  ['Suit',           d => d.suitType],
  ['Buddy',          d => d.buddy],
  ['Dive centre',    d => d.diveCenter],
  ['Certification',  d => d.certification],
  ['Marine life',    d => d.marineLife],
  ['Notes',          d => d.notes],
  ['Photos',         d => (Array.isArray(d.photos) ? d.photos.length : 0)],
];

/** Oldest first: a logbook reads forwards. */
function chronological() {
  return store.getDives().slice().sort((a, b) =>
    (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.diveNumber || 0) - (b.diveNumber || 0)));
}

export function buildCSV() {
  const rows = [CSV_COLUMNS.map(c => csvEscape(c[0])).join(',')];
  for (const d of chronological()) {
    rows.push(CSV_COLUMNS.map(([, read]) => {
      const v = read(d);
      return csvEscape(v === null || v === undefined ? '' : v);
    }).join(','));
  }
  // A BOM keeps accented place names readable in Excel.
  return '﻿' + rows.join('\r\n');
}

export function buildJSON() {
  return JSON.stringify(store.exportPayload(), null, 2);
}

export const jsonFilename = () => `below-backup-${todayISO()}.json`;
export const csvFilename  = () => `below-${todayISO()}.csv`;
