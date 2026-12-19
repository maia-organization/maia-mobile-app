const DAY = 86400000;
const round = (value) => Math.round(value * 1000) / 1000;

function monday(value) {
  const date = new Date(value);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date;
}

function periodStart(value, period) {
  const date = new Date(value);
  date.setUTCHours(0, 0, 0, 0);
  if (period === 'week') return monday(date);
  date.setUTCDate(1);
  if (period === 'year') date.setUTCMonth(0);
  return date;
}

function nextPeriod(value, period, amount = 1) {
  const date = new Date(value);
  if (period === 'week') date.setUTCDate(date.getUTCDate() + 7 * amount);
  if (period === 'month') date.setUTCMonth(date.getUTCMonth() + amount);
  if (period === 'year') date.setUTCFullYear(date.getUTCFullYear() + amount);
  return date;
}

function summarize(rows) {
  return {
    total_sessions: rows.length,
    total_distance: round(rows.reduce((sum, row) => sum + (row.distance ?? 0), 0)),
    total_duration: rows.reduce((sum, row) => sum + (row.duration ?? 0), 0)
  };
}

function record(rows, field, smallest = false) {
  const eligible = rows.filter((row) => Number.isFinite(row[field]) && row[field] > 0);
  const best = eligible.reduce(
    (best, row) =>
      !best || (smallest ? row[field] < best[field] : row[field] > best[field]) ? row : best,
    null
  );
  return best ? { session_id: best.id, date: best.startTime, value: round(best[field]) } : null;
}

function buildProgress(rows, period, now = new Date()) {
  // Only past, completed sessions are supplied by the route. No inferred GPS or cycle measures.
  const start = periodStart(now, period);
  const end = nextPeriod(start, period);
  const previousStart = nextPeriod(start, period, -1);
  const inRange = (from, to) =>
    rows.filter((row) => new Date(row.startTime) >= from && new Date(row.startTime) < to);
  const current = summarize(inRange(start, end));
  const previous = summarize(inRange(previousStart, start));
  const buckets = [];
  for (let cursor = new Date(start); cursor < end;) {
    const next = new Date(cursor);
    if (period === 'year') next.setUTCMonth(next.getUTCMonth() + 1);
    else next.setUTCDate(next.getUTCDate() + 1);
    buckets.push({ start: cursor.toISOString(), ...summarize(inRange(cursor, next)) });
    cursor = next;
  }
  const regularity = Array.from({ length: 8 }, (_, index) => {
    const from = new Date(monday(now).getTime() - (7 - index) * 7 * DAY);
    return {
      start: from.toISOString(),
      ...summarize(inRange(from, new Date(from.getTime() + 7 * DAY)))
    };
  });
  return {
    period,
    start: start.toISOString(),
    end: end.toISOString(),
    current,
    previous,
    distance_change:
      previous.total_sessions && current.total_sessions
        ? round(current.total_distance - previous.total_distance)
        : null,
    buckets,
    regularity,
    records: {
      longest_distance: record(rows, 'distance'),
      longest_duration: record(rows, 'duration'),
      fastest_average_pace: record(
        rows.filter((row) => row.distance > 0 && row.duration > 0),
        'averagePace',
        true
      )
    }
  };
}

module.exports = { buildProgress };
