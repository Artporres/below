# Below

A personal scuba diving logbook, built as an offline-first Progressive Web App.
No backend, no account, no dependencies — plain HTML, CSS and ES modules, with
everything stored in IndexedDB on the device.

**Live: <https://artporres.github.io/below/>** — open it on a phone and use
"Add to home screen"; after the first load it runs with no network.

## Running it

Any static file server will do. The service worker needs `http://localhost`
or HTTPS; opening `index.html` straight from the filesystem will work for the
UI but not for offline support or installation.

```bash
python3 -m http.server 4178
```

Then open <http://localhost:4178>. On a phone, use "Add to Home Screen" to
install it; after the first load it runs with no network.

## What it does

- **Home** — total dives, accumulated bottom time, maximum and average depth,
  sites visited, the latest dive, and recent activity.
- **Logbook** — the full history, newest first, with free-text search and
  filters by country, dive type and date range; sortable by newest, oldest,
  deepest or longest.
- **Dive detail** — everything recorded about one dive, grouped into overview,
  profile, conditions, equipment, people, marine life, notes and photos. Empty
  fields are left out rather than shown blank.
- **Sites** — a directory built automatically from the dives you log, with per-site
  dive counts, depth records and an editor for coordinates, description and notes.
- **Stats** — dives per month and per year, depth distribution, dives by type and
  by country, most-dived sites, and personal records.
- **Settings** — diver name and certification, theme, JSON backup and restore,
  CSV export, and a way to delete everything.

Logging a dive requires only four fields: site, date, maximum depth and duration.
Everything else is optional.

## Project layout

```
index.html              App shell: top bar, view slot, tab bar
manifest.webmanifest    PWA manifest (icons, shortcuts, display mode)
sw.js                   Service worker: pre-caches the shell, cache-first
css/styles.css          Design system and every component style
icons/                  App icons (SVG source plus rendered PNGs)
js/
  app.js                Boots the store, wires routes to views, renders chrome
  router.js             Hash router with :params and query strings
  db.js                 Promise wrapper over IndexedDB
  store.js              Single source of truth: CRUD, derived stats, import/export
  ui.js                 DOM helpers, icons, formatters, toasts, dialogs
  exporters.js          JSON backup and CSV builders
  views/
    components.js       Pieces shared between screens (dive row, site card)
    dashboard.js        Home
    logbook.js          Dive history with search, filters and sorting
    dive-form.js        Create and edit a dive
    dive-detail.js      One dive in full
    sites.js            Site directory
    site-detail.js      One site, plus its inline editor
    stats.js            Statistics and charts
    settings.js         Profile, appearance, backup and data
```

Views are plain functions that return `{ chrome, node, teardown? }`. `app.js`
renders the returned node into the view slot and builds the top bar from
`chrome`. Any write through `store.js` notifies subscribers, so the open screen
re-renders itself — that is why the dashboard and statistics stay in step with
the logbook without any wiring between them.

## Design system

Every visual decision lives in `css/styles.css` as a custom property, so the
whole look is retuned from one block at the top of the file. There is no CSS
framework and nothing is fetched from a CDN: the app ships only its own files,
which is what keeps it installable and genuinely offline.

- **Typefaces** — Hubot Sans for headings and every number, Commissioner for
  body and UI. Both are self-hosted in `fonts/` and pre-cached by the service
  worker, so the app looks the same online and offline and makes no
  third-party request. See `fonts/README.md` for sizes, subsets and licences.
  The system stack remains the fallback while a face is still loading.

- **Type** — eight steps, `--fs-display` (30px) down to `--fs-overline` (12px).
  No rule in the stylesheet sets a font size any other way. The single
  exception is `--fs-tick` (10px), used only for the twelve month labels on the
  bar chart, which cannot hold 12px at 375px and are redundant anyway because
  each bar prints its own value.
- **Colour** — deep-ocean navy surfaces with an aqua accent, plus a Daylight
  theme on `[data-theme="light"]`. Aqua as *text* (`--aqua-ink`) and aqua as a
  *fill* (`--accent-fill` / `--on-aqua`) are separate roles, because the value
  that passes contrast on a surface is not the value that passes on a button.
  All body text clears WCAG AA 4.5:1 and all large text 3:1, in both themes.
- **Two accent roles, not one** — `--ink-action` marks what you can touch
  (links, the current tab, a focused field); `--ink-data` marks a measurement
  (depth, chart values, tags). In the default palette both are aqua, so they
  look identical — but keeping them apart is what lets a palette give actions
  their own colour without repainting every number on the screen.
- **Colour: Graphite (default)** — neutral graphite surfaces with signal-buoy
  orange for actions and aqua kept for telemetry, with a warm-paper daylight
  theme. It is set by `data-palette="graphite"` on `<html>` in `index.html`;
  remove that attribute and the original Ocean palette (navy with an aqua
  accent) comes back. Both palettes clear WCAG AA across all eight routes in
  both light and dark — four combinations, checked against the live DOM.
  Two things had to move for Graphite to work: danger goes from coral (6°) to
  `#ff6b8a` (347°), because with orange actions at 16° the delete button sat
  ten degrees from the save button, and `--sun` goes from amber to yellow
  (36° → 47°) so chart series stay clear of the action colour.
- **The icon** — graphite ground, orange descent mark, aqua waterline: the
  same two accent roles the app uses, condensed. `icons/icon.svg` is the only
  source; the four PNGs are rendered from it and should be re-rendered, never
  edited. Its background gradient is vertical rather than diagonal for a
  mundane reason: a tilted gradient gives every pixel row a different value,
  which PNG cannot predict, and the identical artwork weighs 208 KB diagonal
  against 70 KB vertical — at 60–180px on a home screen the tilt was not
  visible. The in-app mark in the topbar reads `--accent-flat` and
  `--ink-data` rather than fixed colours, so it follows whichever palette is
  active instead of drifting away from the installed icon.
- **Tap targets** — every interactive control is at least `--tap` (44×44px),
  including option pills, icon buttons and the photo remove button, which has a
  44px hit area behind a smaller visible chip.
- **Motion** — `--mo-state` (100ms) for state changes, `--mo-enter` (200ms) for
  surfaces arriving, `--mo-exit` (150ms) for surfaces leaving, `--mo-chart`
  (500ms) for bars growing. Nothing loops and nothing bounces.
- **Numbers** — depth, duration and temperature use tabular figures so a value
  does not shift as it changes, with the unit as a smaller dimmer suffix. This
  matters more than it sounds: Hubot Sans is strongly proportional by default,
  where at 30px `1111` measures 50px and `0000` measures 84px, so a depth
  going from 11.1 to 30.0 would jump the whole row sideways without it. In
  forms the unit sits inside the field, so labels stay plain nouns
  ("Max depth", not "Max depth (m)").

`icons/preview.html` is a development aid, not part of the app: it shows each
icon under the mask iOS and Android actually apply, which is the only thing a
home screen ever shows. Nothing links to it and the service worker does not
cache it; delete it freely.

The system was drafted in Stitch from `design-system-prompt.md`, which still
calls the app DiveLog because that is the name it was written under. The tokens
were reviewed and applied by hand; the generated HTML was not used, because it
depended on a Tailwind CDN build and on Google Fonts served at runtime.

## Data

Three object stores: `dives`, `sites` and `settings`. Units are always metric —
metres, minutes, kilograms, Celsius. Photos are downscaled to 1400 px on the
long edge and kept as JPEG data URLs, so a JSON backup is self-contained.

**Back up your logbook.** Everything lives in this browser's storage on this
device. Clearing site data, or deleting the installed app, deletes the dives
with it. Settings → *Export backup (JSON)* writes a file that Settings →
*Restore from backup* can read back, either replacing your logbook or merging
into it. The CSV export is for spreadsheets and is not a backup: it has no
photos and cannot be imported.

## Browser support

Current Chrome, Safari, Firefox and Edge, on desktop and mobile. Requires
IndexedDB, ES modules and `color-mix()`. Private browsing can block IndexedDB;
Below says so rather than losing data silently.
