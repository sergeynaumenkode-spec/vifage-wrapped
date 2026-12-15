import { normalizeRecap, summarizeDays } from '../../src/core.js';

// Host contract: one user, one reporting zone, at most 366 distinct active days.
// Prefer aggregate rows to raw messages. Card counts are totals for this period.
export function fromAggregate({ period, days, received, distinct, highlights = [], allowExport = false }) {
  const { dates, ...summary } = summarizeDays(period, days);
  // Drop daily timestamps/dates; viewer gets only monthly counts and streak boundaries.
  return normalizeRecap({
    version: 1, period, ...summary, cards:{ received, distinct },
    privacy:{ export:allowExport }, highlights
  });
}

// Synchronous SQLite-style driver such as node:sqlite DatabaseSync.
// Index activity_days by (owner_id, day), and store ISO YYYY-MM-DD in your reporting zone.
// A production repository must also enforce consent, tenant boundaries and retention.
export function sqliteLoader(db, period) {
  const days = db.prepare(
    'SELECT DISTINCT day FROM activity_days WHERE owner_id = ? AND day BETWEEN ? AND ? ORDER BY day'
  );
  const totals = db.prepare(
    'SELECT count(*) AS received, count(DISTINCT card_id) AS distinct_count FROM awards ' +
    'WHERE owner_id = ? AND day BETWEEN ? AND ?'
  );
  return function loadRecap(verifiedUserId) {
    const params = [verifiedUserId, period.start, period.end];
    const rows = days.all(...params);
    const {received, distinct_count} = totals.get(...params);
    return fromAggregate({ period, days:rows.map(r => r.day), received, distinct:distinct_count });
  };
}
