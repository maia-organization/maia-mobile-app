import { stepResults } from './workoutSteps';
const steps = [{ target_duration: 60 }, { target_distance: 1 }, { target_duration: 30 }];
it('calculates independent results from cumulative boundaries and marks interruption', () => {
  expect(stepResults(steps, [{ duration: 60, distance: 0.2 }], 90, 0.4)).toEqual([
    { duration: 60, distance: 0.2, completed: true },
    { duration: 30, distance: 0.2, completed: false }
  ]);
});
it('recognises completion of the final stage without requiring another transition', () => {
  expect(
    stepResults(
      steps,
      [
        { duration: 60, distance: 0.2 },
        { duration: 300, distance: 1.2 }
      ],
      330,
      1.3
    )[2]
  ).toMatchObject({ duration: 30, completed: true });
});
