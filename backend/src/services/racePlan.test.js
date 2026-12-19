const { buildRacePlan, validRaceGoal } = require('./racePlan');
const now = new Date('2027-01-01T12:00:00Z');
const payload = {
  name: 'Mon 10 km',
  distance: 10,
  race_date: '2027-03-01',
  available_days: [2, 4, 7]
};
const goal = {
  name: payload.name,
  distance: 10,
  raceDate: payload.race_date,
  availableDays: [2, 4, 7],
  targetTime: null,
  createdAt: now
};

test('validates dates, availability and optional time without coercion', () => {
  expect(validRaceGoal(payload, now)).toBe(true);
  for (const change of [
    { race_date: '2027-02-30' },
    { race_date: '2026-01-01' },
    { available_days: [] },
    { available_days: [1, 1] },
    { available_days: [0] },
    { target_time: -1 },
    { distance: '10' },
    { name: ' ' }
  ]) {
    expect(validRaceGoal({ ...payload, ...change }, now)).toBe(false);
  }
});
test('plans only available days before the race with a final taper and no invented estimate', () => {
  const { plan } = buildRacePlan(goal, [], now);
  expect(plan.workouts.length).toBeGreaterThan(0);
  for (const workout of plan.workouts) {
    expect(goal.availableDays).toContain(new Date(workout.date).getUTCDay() || 7);
    expect(workout.date < goal.raceDate).toBe(true);
  }
  expect(new Set(plan.workouts.map((workout) => workout.stage))).toEqual(
    new Set(['Fondations', 'Progression', 'Allègement'])
  );
  expect(plan.estimate_seconds).toBeNull();
  expect(plan.completed_sessions).toBe(0);
});
test('estimates only from at least three recent comparable runs, ignoring future and old data', () => {
  const run = { startTime: '2026-12-30', distance: 10, duration: 3600 };
  expect(buildRacePlan(goal, [run, run], now).plan.estimate_seconds).toBeNull();
  expect(
    buildRacePlan(goal, [run, run, { ...run, startTime: '2027-01-02' }], now).plan.estimate_seconds
  ).toBeNull();
  expect(
    buildRacePlan(goal, [run, run, { ...run, startTime: '2026-01-01' }], now).plan.estimate_seconds
  ).toBeNull();
  expect(buildRacePlan(goal, [run, run, run], now).plan.estimate_seconds).toBe(3600);
  expect(
    buildRacePlan(goal, [run, run, { ...run, distance: 2 }], now).plan.estimate_seconds
  ).toBeNull();
});
test('handles a same-day race and elapsed dates without future preparation', () => {
  const result = buildRacePlan({ ...goal, raceDate: '2027-01-01' }, [], new Date('2027-01-03'));
  expect(result.plan.workouts).toEqual([]);
  expect(result.plan.progress_percent).toBe(100);
});
