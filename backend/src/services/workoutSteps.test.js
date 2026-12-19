const { buildWorkoutSteps, validStepResults } = require('./workoutSteps');
test('preserves the total recommended duration', () => {
  for (const minutes of [15, 20, 35, 40]) {
    expect(buildWorkoutSteps(minutes).reduce((sum, step) => sum + step.target_duration, 0)).toBe(
      minutes * 60
    );
  }
});
test('accepts a partial prefix but rejects impossible, reordered or excess results', () => {
  const steps = buildWorkoutSteps(30);
  const result = { duration: 100, distance: 0.1, completed: false };
  const metrics = { duration: 200, distance: 0.2 };
  expect(validStepResults(steps, [result], metrics)).toBe(true);
  expect(validStepResults(steps, [result, result], metrics)).toBe(false);
  expect(validStepResults(steps, [{ ...result, completed: true }, result], metrics)).toBe(true);
  for (const change of [
    { duration: -1 },
    { duration: 500 },
    { distance: 10 },
    { distance: NaN },
    { completed: 'yes' }
  ]) {
    expect(validStepResults(steps, [{ ...result, ...change }], metrics)).toBe(false);
  }
  expect(validStepResults(steps, [null], metrics)).toBe(false);
  expect(validStepResults([], [result], metrics)).toBe(false);
});
