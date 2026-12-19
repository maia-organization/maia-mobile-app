const { buildProgress } = require('./progress');

const now = new Date('2026-12-19T12:00:00Z');
const session = (id, date, distance, duration, averagePace) => ({
  id,
  startTime: new Date(date),
  distance,
  duration,
  averagePace
});

test('buckets real sessions at UTC boundaries, includes empty days and compares calendar periods', () => {
  const result = buildProgress(
    [
      session('old', '2026-12-13T23:59:59Z', 10, 3600, 6),
      session('new', '2026-12-14T00:00:00Z', 5, 1500, 5),
      session('missing', '2026-12-18T10:00:00Z', null, null, null)
    ],
    'week',
    now
  );
  expect(result.buckets).toHaveLength(7);
  expect(result.current).toEqual({ total_sessions: 2, total_distance: 5, total_duration: 1500 });
  expect(result.previous.total_distance).toBe(10);
  expect(result.distance_change).toBe(-5);
  expect(result.buckets[0].total_sessions).toBe(1);
  expect(result.buckets[1].total_sessions).toBe(0);
  expect(result.regularity).toHaveLength(8);
  expect(result.regularity.slice(-2).map((week) => week.total_sessions)).toEqual([1, 2]);
  expect(result.records.longest_distance.session_id).toBe('old');
  expect(result.records.longest_duration.value).toBe(3600);
  expect(result.records.fastest_average_pace.session_id).toBe('new');
});

test('supports leap months and year boundaries with records beyond the visible period', () => {
  const rows = [session('historic', '2020-01-01', 42, 15000, 5.95)];
  expect(buildProgress(rows, 'month', new Date('2024-02-20')).buckets).toHaveLength(29);
  const result = buildProgress(rows, 'year', new Date('2026-01-05'));
  expect(result.buckets).toHaveLength(12);
  expect(result.previous.total_sessions).toBe(0);
  expect(result.records.longest_distance.value).toBe(42);
});

test('does not invent records or comparisons without eligible data', () => {
  const result = buildProgress([], 'week', now);
  expect(result.current.total_sessions).toBe(0);
  expect(result.distance_change).toBeNull();
  expect(Object.values(result.records)).toEqual([null, null, null]);
  const incomplete = buildProgress([session('zero', now, 0, 0, 3)], 'week', now);
  expect(incomplete.records.fastest_average_pace).toBeNull();
});
