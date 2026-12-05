/* V13 phase 1: independent rolling backup module. Classic script + Node tests. */
(function (root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.AstralysBackupV13 = api;
})(typeof globalThis === "object" ? globalThis : this, function () {
  "use strict";
  const LIMIT = 3;

  function create(storage, primaryKey, validate, now = Date.now) {
    if (!storage || typeof primaryKey !== "string" || !primaryKey || typeof validate !== "function")
      throw new TypeError("Invalid backup configuration");
    const backupKey = primaryKey + ":v13:history";
    const read = key => { try { return storage.getItem(key); } catch (_) { return null; } };
    const isValid = raw => {
      if (typeof raw !== "string") return false;
      try { return validate(JSON.parse(raw)) === true; } catch (_) { return false; }
    };
    function list() {
      try {
        const entries = JSON.parse(read(backupKey) || "[]");
        if (!Array.isArray(entries)) return [];
        const seen = new Set();
        return entries.filter(e => {
          if (!e || !Number.isFinite(e.timestamp) || !isValid(e.raw) || seen.has(e.raw)) return false;
          seen.add(e.raw);
          return true;
        }).slice(0, LIMIT).map(e => ({ timestamp: e.timestamp, raw: e.raw }));
      } catch (_) { return []; }
    }
    function record(previous, current) {
      // Only after a successful primary write; never replace the primary save.
      if (previous === current || !isValid(previous) || !isValid(current)) return false;
      try {
        const entries = [{ timestamp: now(), raw: previous },
          ...list().filter(e => e.raw !== previous && e.raw !== current)].slice(0, LIMIT);
        storage.setItem(backupKey, JSON.stringify(entries));
        return true;
      } catch (_) { return false; } // quota/blocked storage must not break gameplay
    }
    function wrap(persist) {
      if (typeof persist !== "function") throw new TypeError("Invalid persistence function");
      return function (...args) {
        const before = read(primaryKey);
        const result = persist.apply(this, args);
        const after = read(primaryKey);
        record(before, after);
        return result;
      };
    }
    return Object.freeze({ list, record, wrap, backupKey, limit: LIMIT });
  }
  return Object.freeze({ create, LIMIT });
});
