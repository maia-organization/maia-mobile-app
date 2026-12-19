const { isValidRunningPreferences, programFor } = require('./runningPreferences');
const valid = { days: [1, 3, 6], frequency: 2, duration: 30 };
test('validates availability, frequency, duration and optional reference times', () => {
  expect(isValidRunningPreferences(valid)).toBe(true);
  for (const change of [
    { days: [] },
    { days: [1, 1] },
    { days: [7] },
    { frequency: 4 },
    { duration: 0 },
    { five_k: -1 },
    { ten_k: '30' }
  ])
    expect(isValidRunningPreferences({ ...valid, ...change })).toBeFalsy();
});
test('prepares the requested frequency only on available days', () => {
  expect(programFor(valid, new Date('2026-12-19T10:00:00Z'))).toEqual(['2026-12-19', '2026-12-21']);
});
