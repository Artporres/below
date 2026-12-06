/**
 * ui.js — DOM helpers, icons, formatters, toasts and dialogs.
 * No framework: `el` builds elements, `html` is used only for static icon markup.
 */

/* ---------------------------------------------------------- DOM */

export function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'html') node.innerHTML = v;
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else if (k === 'style') Object.assign(node.style, v);
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (k in node && k !== 'list' && typeof v !== 'object') node[k] = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  const kids = Array.isArray(children) ? children : [children];
  for (const c of kids.flat()) {
    if (c === null || c === undefined || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

export const frag = (children) => {
  const f = document.createDocumentFragment();
  for (const c of children.flat()) if (c) f.append(c);
  return f;
};

export const clear = (node) => { while (node.firstChild) node.firstChild.remove(); };

/* ---------------------------------------------------------- icons */

const ICONS = {
  home:   '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/>',
  book:   '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H19v18H5.5A1.5 1.5 0 0 1 4 19.5z"/><path d="M8 3v18"/>',
  pin:    '<path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/>',
  chart:  '<path d="M4 20h16"/><rect x="5.5" y="11" width="3.4" height="6" rx="1"/><rect x="10.3" y="6" width="3.4" height="11" rx="1"/><rect x="15.1" y="13.5" width="3.4" height="3.5" rx="1"/>',
  plus:   '<path d="M12 5.5v13M5.5 12h13"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  back:   '<path d="m14.5 5-7 7 7 7"/>',
  edit:   '<path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z"/>',
  trash:  '<path d="M4.5 6.5h15M9.5 6.5V4.8c0-.7.6-1.3 1.3-1.3h2.4c.7 0 1.3.6 1.3 1.3v1.7"/><path d="M6.5 6.5 7.4 20a1.3 1.3 0 0 0 1.3 1.2h6.6a1.3 1.3 0 0 0 1.3-1.2l.9-13.5"/>',
  close:  '<path d="m6 6 12 12M18 6 6 18"/>',
  check:  '<path d="m5 12.5 4.5 4.5L19 7"/>',
  alert:  '<circle cx="12" cy="12" r="8.6"/><path d="M12 8v5M12 16.2v.1"/>',
  depth:  '<path d="M12 3v15"/><path d="m7 13 5 5 5-5"/><path d="M4 21h16"/>',
  clock:  '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.3V12l3.2 2"/>',
  gauge:  '<path d="M20 15a8 8 0 1 0-16 0"/><path d="m12 15 4-4"/>',
  wave:   '<path d="M3 8.5c2.2-2 4.2-2 6.4 0s4.2 2 6.4 0 4.2-2 5.2-1"/><path d="M3 14c2.2-2 4.2-2 6.4 0s4.2 2 6.4 0 4.2-2 5.2-1"/><path d="M3 19.5c2.2-2 4.2-2 6.4 0s4.2 2 6.4 0 4.2-2 5.2-1"/>',
  globe:  '<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2"/><path d="M12 3.4c2.2 2.4 3.4 5.4 3.4 8.6S14.2 18.2 12 20.6c-2.2-2.4-3.4-5.4-3.4-8.6S9.8 5.8 12 3.4z"/>',
  calendar:'<rect x="3.6" y="5" width="16.8" height="15.4" rx="2.4"/><path d="M3.6 9.6h16.8M8.4 3.4v3.4M15.6 3.4v3.4"/>',
  fish:   '<path d="M2.8 12c2.8-3.8 6.2-5.6 9.4-5.6 3.6 0 6.6 2 8.6 5.6-2 3.6-5 5.6-8.6 5.6-3.2 0-6.6-1.8-9.4-5.6z"/><circle cx="8.6" cy="11" r=".9" fill="currentColor"/><path d="M21.2 8.4 18 12l3.2 3.6"/>',
  tank:   '<rect x="8" y="6.5" width="8" height="14.5" rx="3"/><path d="M10 6.5V4.4h4v2.1M12 3v1.4"/>',
  user:   '<circle cx="12" cy="8.4" r="3.8"/><path d="M4.8 20.4c1.3-3.6 4-5.4 7.2-5.4s5.9 1.8 7.2 5.4"/>',
  note:   '<path d="M5 4.6h14v10.2L13.8 20H5z"/><path d="M19 14.6h-5.2V20"/>',
  photo:  '<rect x="3.6" y="5.2" width="16.8" height="13.6" rx="2.4"/><circle cx="9" cy="10" r="1.6"/><path d="m4.6 17 4.6-4.4 3.4 3 3-2.6 3.8 3.4"/>',
  down:   '<path d="M12 4v12"/><path d="m6.5 11 5.5 5.5L17.5 11"/><path d="M4.5 20h15"/>',
  up:     '<path d="M12 20V8"/><path d="m6.5 13 5.5-5.5L17.5 13"/><path d="M4.5 4h15"/>',
  gear:   '<circle cx="12" cy="12" r="3.1"/><path d="M19.6 14.2a1.5 1.5 0 0 0 .3 1.7l.1.1a1.8 1.8 0 1 1-2.6 2.6l-.1-.1a1.5 1.5 0 0 0-2.6 1.1v.3a1.8 1.8 0 1 1-3.6 0v-.2a1.5 1.5 0 0 0-2.6-1 1.8 1.8 0 1 1-2.6-2.6l.1-.1a1.5 1.5 0 0 0-1.1-2.6h-.3a1.8 1.8 0 1 1 0-3.6h.2a1.5 1.5 0 0 0 1-2.6 1.8 1.8 0 1 1 2.6-2.6l.1.1a1.5 1.5 0 0 0 2.6-1.1v-.3a1.8 1.8 0 1 1 3.6 0v.2a1.5 1.5 0 0 0 2.6 1 1.8 1.8 0 1 1 2.6 2.6l-.1.1a1.5 1.5 0 0 0 1.1 2.6h.3a1.8 1.8 0 1 1 0 3.6h-.2a1.5 1.5 0 0 0-1.4.9z"/>',
  anchor: '<circle cx="12" cy="5.4" r="2.4"/><path d="M12 7.8V21"/><path d="M5 13.4a7 7 0 0 0 14 0"/><path d="M3.4 13.4h3.2M17.4 13.4h3.2"/>',
  layers: '<path d="m12 3.4 8.4 4.3-8.4 4.3-8.4-4.3z"/><path d="m3.6 12.2 8.4 4.3 8.4-4.3"/><path d="m3.6 16.6 8.4 4.3 8.4-4.3"/>',
};

export function icon(name, cls) {
  const d = ICONS[name] || ICONS.wave;
  const span = document.createElement('span');
  span.innerHTML =
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ` +
    `stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${cls ? ` class="${cls}"` : ''}>${d}</svg>`;
  return span.firstElementChild;
}

export const logoMark = () => {
  const span = document.createElement('span');
  // Same two roles as the home-screen icon: the descent mark takes the
  // palette's accent, the waterline takes the data colour. Hard-coding
  // --aqua here would leave the topbar reading as a different app from
  // the orange icon the user just installed.
  span.innerHTML = `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <circle cx="16" cy="16" r="14" stroke="var(--accent-flat)" stroke-width="2"/>
    <path d="M16 7.5v13" stroke="var(--accent-flat)" stroke-width="2" stroke-linecap="round"/>
    <path d="m10.5 15.5 5.5 5.5 5.5-5.5" stroke="var(--accent-flat)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M6 25c2.2-1.8 4.2-1.8 6.4 0s4.2 1.8 6.4 0 4.2-1.8 5.2-.9" stroke="var(--ink-data)" stroke-width="1.8" stroke-linecap="round" opacity=".75"/>
  </svg>`;
  return span.firstElementChild;
};

/* ---------------------------------------------------------- formatters */

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const MONTHS_SHORT = MONTHS;

export function fmtDate(iso, style = 'medium') {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  if (style === 'short') return `${d} ${MONTHS[m - 1]}`;
  if (style === 'long') {
    const date = new Date(Date.UTC(y, m - 1, d));
    const wd = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][date.getUTCDay()];
    return `${wd}, ${d} ${MONTHS[m - 1]} ${y}`;
  }
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export function fmtDuration(minutes) {
  const m = Number(minutes);
  if (!Number.isFinite(m) || m < 0) return '—';
  if (m < 60) return `${Math.round(m)} min`;
  const h = Math.floor(m / 60);
  const rem = Math.round(m % 60);
  return rem ? `${h} h ${rem} min` : `${h} h`;
}

export function fmtHours(minutes) {
  const m = Number(minutes) || 0;
  if (m < 60) return { value: String(Math.round(m)), unit: 'min' };
  const hours = m / 60;
  return { value: hours >= 100 ? String(Math.round(hours)) : hours.toFixed(1).replace(/\.0$/, ''), unit: 'h' };
}

export const round1 = (n) => (n === null || n === undefined || Number.isNaN(Number(n)))
  ? null
  : Math.round(Number(n) * 10) / 10;

export function relativeDay(iso) {
  if (!iso) return '';
  const today = new Date();
  const todayISO = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const a = Date.parse(`${iso}T00:00:00Z`), b = Date.parse(`${todayISO}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return '';
  const days = Math.round((b - a) / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 0) return 'Upcoming';
  if (days < 30) return `${days} days ago`;
  if (days < 365) { const mo = Math.round(days / 30); return `${mo} month${mo > 1 ? 's' : ''} ago`; }
  const yr = Math.round(days / 365);
  return `${yr} year${yr > 1 ? 's' : ''} ago`;
}

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Number with an optional unit, as DOM — keeps the unit visually secondary. */
export function metric(value, unit) {
  const missing = value === null || value === undefined || value === ''
    || (typeof value === 'number' && !Number.isFinite(value));
  if (missing) return frag([document.createTextNode('—')]);
  return frag([
    document.createTextNode(String(value)),
    unit ? el('span', { class: 'unit', text: ` ${unit}` }) : null,
  ]);
}

/* ---------------------------------------------------------- toasts & dialogs */

export function toast(message, kind = 'ok') {
  const stack = document.getElementById('toasts');
  if (!stack) return;
  const node = el('div', { class: `toast ${kind}` }, [
    icon(kind === 'err' ? 'alert' : 'check'),
    el('span', { text: message }),
  ]);
  stack.append(node);
  setTimeout(() => {
    node.classList.add('leaving');
    node.addEventListener('animationend', () => node.remove(), { once: true });
    setTimeout(() => node.remove(), 400);
  }, kind === 'err' ? 4200 : 2600);
}

export function confirmDialog({ title, body, confirmLabel = 'Confirm', cancelLabel, danger = false }) {
  // A destructive dialog names both outcomes: "Keep" / "Delete" beats
  // "Cancel" / "Delete", where only one button says what it does.
  const dismissLabel = cancelLabel || (danger ? 'Keep' : 'Cancel');
  return new Promise((resolve) => {
    const close = (result) => {
      scrim.remove();
      document.removeEventListener('keydown', onKey);
      resolve(result);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') close(false);
    };
    const confirmBtn = el('button', {
      class: `btn ${danger ? 'btn-danger' : 'btn-primary'}`,
      type: 'button', text: confirmLabel,
      onclick: () => close(true),
    });
    const scrim = el('div', {
      class: 'scrim', role: 'presentation',
      onclick: (e) => { if (e.target === scrim) close(false); },
    }, [
      el('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, [
        el('h3', { text: title }),
        body ? el('p', { text: body }) : null,
        el('div', { class: 'actions' }, [
          el('button', { class: 'btn btn-ghost', type: 'button', text: dismissLabel, onclick: () => close(false) }),
          confirmBtn,
        ]),
      ]),
    ]);
    document.getElementById('sheet-root').append(scrim);
    document.addEventListener('keydown', onKey);
    confirmBtn.focus();
  });
}

export function lightbox(src) {
  const box = el('div', { class: 'lightbox', onclick: () => close() }, [el('img', { src, alt: '' })]);
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  function close() {
    box.remove();
    document.removeEventListener('keydown', onKey);
  }
  document.getElementById('sheet-root').append(box);
  document.addEventListener('keydown', onKey);
}

/* ---------------------------------------------------------- building blocks */

export function statCard({ label, value, unit, sub, iconName, accent }) {
  const tones = {
    aqua:  ['var(--aqua)', 'var(--aqua-soft)'],
    azure: ['var(--azure)', 'var(--azure-soft)'],
    coral: ['var(--coral)', 'var(--coral-soft)'],
    violet:['var(--violet)', 'rgba(169,139,255,.14)'],
    sun:   ['var(--sun)', 'rgba(255,196,107,.14)'],
  };
  const [c, soft] = tones[accent] || tones.aqua;
  return el('div', { class: 'stat', style: { '--accent': c, '--accent-soft': soft } }, [
    el('div', { class: 'stat-label' }, [iconName ? icon(iconName) : null, el('span', { text: label })]),
    el('div', { class: 'stat-value' }, [metric(value, unit)]),
    sub ? el('div', { class: 'stat-sub', text: sub }) : null,
  ]);
}

export function emptyState({ iconName = 'wave', title, body, action }) {
  return el('div', { class: 'empty' }, [
    el('div', { class: 'ic' }, [icon(iconName)]),
    el('h3', { text: title }),
    body ? el('p', { text: body }) : null,
    action || null,
  ]);
}

export function kv(key, value) {
  if (value === null || value === undefined || value === '' ) return null;
  return el('div', { class: 'kv' }, [
    el('div', { class: 'k', text: key }),
    el('div', { class: 'v' }, [value instanceof Node ? value : document.createTextNode(String(value))]),
  ]);
}

/** A card of key/value rows that renders nothing when every row is empty. */
export function infoCard(legend, rows) {
  const kept = rows.filter(Boolean);
  if (!kept.length) return null;
  return el('div', { class: 'card info-card' }, [
    el('div', { class: 'legend', text: legend }),
    ...kept,
  ]);
}

export const csvEscape = (v) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function downloadFile(filename, content, mime) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime || 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
