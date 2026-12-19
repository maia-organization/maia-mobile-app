const { getCycleView, getPhaseRanges } = require('./cycle');

describe('cycle calculation', () => {
  test.each([
    ['2026-09-01', 'menstrual', 1],
    ['2026-09-06', 'follicular', 6],
    ['2026-09-14', 'ovulatory', 14],
    ['2026-09-18', 'luteal', 18],
    ['2026-09-29', 'menstrual', 1]
  ])('maps %s to the expected phase', (today, phase, cycleDay) => {
    const result = getCycleView('2026-09-01', 28, new Date(`${today}T12:00:00Z`));

    expect(result.current_phase).toBe(phase);
    expect(result.cycle_day).toBe(cycleDay);
  });

  test('covers every day for supported cycle lengths', () => {
    for (let cycleLength = 21; cycleLength <= 40; cycleLength += 1) {
      const ranges = getPhaseRanges(cycleLength);
      const coveredDays = ranges.flatMap(({ endDay, startDay }) =>
        Array.from({ length: endDay - startDay + 1 }, (_, index) => startDay + index)
      );

      expect(coveredDays).toEqual(Array.from({ length: cycleLength }, (_, index) => index + 1));
    }
  });
  test('uses the optional period length and flags irregular projections', () => {
    const view = getCycleView('2026-09-01', 28, new Date('2026-09-07T12:00:00Z'), {
      periodLength: 7,
      cycleRegularity: 'irregular'
    });
    expect(view.current_phase).toBe('menstrual');
    expect(view.phase_projections[0].end_date).toBe('2026-09-07');
    expect(view.projection_uncertainty).toBe('higher');
  });

  test('keeps projected phases contiguous for each supported period and cycle length', () => {
    for (let cycleLength = 21; cycleLength <= 40; cycleLength += 1) {
      for (let periodLength = 1; periodLength <= 10; periodLength += 1) {
        const days = getPhaseRanges(cycleLength, periodLength).flatMap(({ startDay, endDay }) =>
          Array.from({ length: endDay - startDay + 1 }, (_, index) => startDay + index)
        );
        expect(days).toEqual(Array.from({ length: cycleLength }, (_, index) => index + 1));
      }
    }
  });
});
