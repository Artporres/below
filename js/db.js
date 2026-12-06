/**
 * db.js — thin promise wrapper over IndexedDB.
 * Stores: dives, sites, settings (single record, key "app").
 */

// Deliberately still 'divelog': the app was renamed to Below, but renaming
// the IndexedDB database would strand every dive already logged on a device.
const DB_NAME = 'divelog';
const DB_VERSION = 1;

let _dbPromise = null;

function openDB() {
  if (_dbPromise) return _dbPromise;
  _dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = (ev) => {
      const db = req.result;
      const tx = req.transaction;

      if (!db.objectStoreNames.contains('dives')) {
        const dives = db.createObjectStore('dives', { keyPath: 'id' });
        dives.createIndex('date', 'date');
        dives.createIndex('siteId', 'siteId');
        dives.createIndex('diveNumber', 'diveNumber');
      }
      if (!db.objectStoreNames.contains('sites')) {
        const sites = db.createObjectStore('sites', { keyPath: 'id' });
        sites.createIndex('name', 'name');
        sites.createIndex('country', 'country');
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'key' });
      }
      void tx; void ev;
    };

    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    req.onerror = () => reject(req.error || new Error('Could not open the database'));
    req.onblocked = () => reject(new Error('Database upgrade blocked by another open tab'));
  });
  return _dbPromise;
}

function run(storeNames, mode, fn) {
  return openDB().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction(storeNames, mode);
    let result;
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
    try {
      const stores = Array.isArray(storeNames)
        ? storeNames.map(n => tx.objectStore(n))
        : [tx.objectStore(storeNames)];
      const out = fn(...stores);
      if (out && typeof out.then === 'function') {
        out.then(v => { result = v; }, err => { reject(err); try { tx.abort(); } catch (_) {} });
      } else {
        result = out;
      }
    } catch (err) {
      reject(err);
      try { tx.abort(); } catch (_) {}
    }
  }));
}

const asPromise = (req) => new Promise((resolve, reject) => {
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});

export const db = {
  getAll(store) {
    return run(store, 'readonly', (s) => asPromise(s.getAll()));
  },
  get(store, key) {
    return run(store, 'readonly', (s) => asPromise(s.get(key)));
  },
  put(store, value) {
    return run(store, 'readwrite', (s) => asPromise(s.put(value)).then(() => value));
  },
  putMany(store, values) {
    return run(store, 'readwrite', (s) => Promise.all(values.map(v => asPromise(s.put(v)))));
  },
  del(store, key) {
    return run(store, 'readwrite', (s) => asPromise(s.delete(key)));
  },
  clear(stores) {
    const names = Array.isArray(stores) ? stores : [stores];
    return run(names, 'readwrite', (...ss) => Promise.all(ss.map(s => asPromise(s.clear()))));
  },
  /** Replace the full contents of dives + sites + settings in one transaction. */
  replaceAll({ dives, sites, settings }) {
    return run(['dives', 'sites', 'settings'], 'readwrite', (d, s, cfg) =>
      Promise.all([asPromise(d.clear()), asPromise(s.clear())])
        .then(() => Promise.all([
          ...sites.map(x => asPromise(s.put(x))),
          ...dives.map(x => asPromise(d.put(x))),
          settings ? asPromise(cfg.put(settings)) : Promise.resolve(),
        ]))
    );
  },
  /** Delete a dive and, if it is now orphaned and auto-created, leave the site alone. */
  deleteDive(id) {
    return run('dives', 'readwrite', (s) => asPromise(s.delete(id)));
  },
};

export function newId(prefix) {
  const rand = (crypto && crypto.randomUUID)
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
    : Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  return `${prefix}_${rand}`;
}
