const { buildWorkoutSteps } = require('../services/workoutSteps');
const mockDb = {
  insert: jest.fn(),
  select: jest.fn(),
  update: jest.fn()
};

jest.mock('../db', () => ({ db: mockDb }));

const { buildApp } = require('../app');

const userId = '892ed587-cd78-46d4-8810-8f85e84c6310';

function limitedLookup(result) {
  return {
    from: () => ({
      where: () => ({ limit: jest.fn().mockResolvedValue(result) })
    })
  };
}

function feedbackLookup(result) {
  return {
    from: () => ({
      innerJoin: () => ({
        where: () => ({
          orderBy: () => ({ limit: jest.fn().mockResolvedValue(result) })
        })
      })
    })
  };
}

function orderedLookup(result) {
  return {
    from: () => ({
      where: () => ({ orderBy: () => ({ limit: jest.fn().mockResolvedValue(result) }) })
    })
  };
}

describe('workout routes', () => {
  let app;

  beforeAll(async () => {
    app = buildApp({ logger: false });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.resetAllMocks();
  });

  test("requires a JWT to view today's workout", async () => {
    const response = await app.inject({ method: 'GET', url: '/workouts/today' });

    expect(response.statusCode).toBe(401);
  });

  function mockTodayWorkout(completedSessions, symptomEntries = [], runningPreferences = null) {
    mockDb.select
      .mockReturnValueOnce(
        limitedLookup([
          {
            cycleLength: 28,
            cycleStartDate: '2026-10-01',
            goal: 'endurance',
            level: 'intermediaire',
            runningPreferences
          }
        ])
      )
      .mockReturnValueOnce(feedbackLookup([]))
      .mockReturnValueOnce(orderedLookup([]))
      .mockReturnValueOnce(limitedLookup(symptomEntries));
    if (symptomEntries.length || runningPreferences) {
      mockDb.select.mockReturnValueOnce(limitedLookup(completedSessions));
    }
    mockDb.select
      .mockReturnValueOnce(
        limitedLookup([
          {
            adaptation: null,
            date: '2026-10-02',
            duration: 35,
            intensity: 'progressive',
            manuallyAdapted: false,
            phase: 'follicular',
            title: 'Course progressive',
            type: 'run'
          }
        ])
      )
      .mockReturnValueOnce(limitedLookup(completedSessions));
    const insert = {
      onConflictDoNothing: jest.fn().mockResolvedValue(),
      onConflictDoUpdate: jest.fn().mockResolvedValue()
    };
    mockDb.insert.mockReturnValue({ values: jest.fn().mockReturnValue(insert) });

    return insert;
  }

  function requestTodayWorkout() {
    return app.inject({
      headers: { authorization: `Bearer ${app.jwt.sign({ sub: userId })}` },
      method: 'GET',
      url: '/workouts/today'
    });
  }

  test('refreshes an uncompleted recommendation when preferences change and keeps steps consistent', async () => {
    const insert = mockTodayWorkout([], [], {
      days: [1, 3],
      frequency: 2,
      duration: 35,
      five_k: 1800
    });
    const response = await requestTodayWorkout();
    expect(response.statusCode).toBe(200);
    expect(insert.onConflictDoUpdate).toHaveBeenCalled();
    const data = response.json().data;
    expect(data.reference_pace).toBe(6);
    expect(data.steps.reduce((sum, step) => sum + step.target_duration, 0)).toBe(
      data.duration * 60
    );
  });

  test('updates an automatic daily recommendation after symptoms are recorded', async () => {
    const insert = mockTodayWorkout([], [{ symptoms: ['fatigue'] }]);

    const response = await requestTodayWorkout();

    expect(response.statusCode).toBe(200);
    expect(insert.onConflictDoUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        setWhere: expect.anything(),
        target: expect.any(Array)
      })
    );
    expect(response.json()).toEqual({
      data: {
        steps: buildWorkoutSteps(35),
        adaptation: null,
        completed: false,
        date: '2026-10-02',
        duration: 35,
        encouragement: expect.any(String),
        intensity: 'progressive',
        manuallyAdapted: false,
        phase: 'follicular',
        title: 'Course progressive',
        type: 'run'
      },
      success: true
    });
  });

  test('identifies the daily workout as completed once a session of the day is completed', async () => {
    const insert = mockTodayWorkout(
      [{ id: '5b0f6f43-8b4e-4c39-9a3e-2f7d4c1a9e11' }],
      [{ symptoms: ['fatigue'] }]
    );

    const response = await requestTodayWorkout();

    expect(response.statusCode).toBe(200);
    expect(response.json().data.completed).toBe(true);
    expect(insert.onConflictDoNothing).toHaveBeenCalledTimes(1);
    expect(insert.onConflictDoUpdate).not.toHaveBeenCalled();
  });

  test('reports a missing user when loading the daily workout', async () => {
    mockDb.select.mockReturnValueOnce(limitedLookup([]));

    const response = await requestTodayWorkout();

    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe('USER_NOT_FOUND');
  });

  test('persists a manual adaptation for the next recommendations to use', async () => {
    mockTodayWorkout([]);
    const updatedWorkout = {
      adaptation: 'Modifiée selon ton choix. Tes prochaines recommandations en tiendront compte.',
      date: '2026-10-02',
      duration: 35,
      intensity: 'low',
      manuallyAdapted: true,
      phase: 'follicular',
      title: 'Marche adaptée',
      type: 'walk'
    };
    const returning = jest.fn().mockResolvedValue([updatedWorkout]);
    mockDb.update.mockReturnValue({
      set: jest.fn().mockReturnValue({ where: jest.fn().mockReturnValue({ returning }) })
    });

    const response = await app.inject({
      headers: { authorization: `Bearer ${app.jwt.sign({ sub: userId })}` },
      method: 'PUT',
      payload: { intensity: 'low', type: 'walk' },
      url: '/workouts/today'
    });

    expect(response.statusCode).toBe(200);
    expect(mockDb.update).toHaveBeenCalledTimes(1);
    expect(response.json()).toEqual({
      data: { ...updatedWorkout, steps: buildWorkoutSteps(updatedWorkout.duration) },
      success: true
    });
  });

  test('rejects an invalid manual adaptation', async () => {
    const response = await app.inject({
      headers: { authorization: `Bearer ${app.jwt.sign({ sub: userId })}` },
      method: 'PUT',
      payload: { intensity: 'maximum', type: 'run' },
      url: '/workouts/today'
    });

    expect(response.statusCode).toBe(400);
  });

  test.each([
    ['high', 'run', 'Séance dynamique'],
    ['low', 'run', 'Footing récupération']
  ])('persists the %s running choice', async (intensity, type, title) => {
    mockTodayWorkout([]);
    const returning = jest
      .fn()
      .mockResolvedValue([{ intensity, manuallyAdapted: true, title, type }]);
    mockDb.update.mockReturnValue({
      set: jest.fn().mockReturnValue({ where: jest.fn().mockReturnValue({ returning }) })
    });

    const response = await app.inject({
      headers: { authorization: `Bearer ${app.jwt.sign({ sub: userId })}` },
      method: 'PUT',
      payload: { intensity, type },
      url: '/workouts/today'
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().data.title).toBe(title);
  });

  test('reports a missing user when adapting the daily workout', async () => {
    mockDb.select.mockReturnValueOnce(limitedLookup([]));

    const response = await app.inject({
      headers: { authorization: `Bearer ${app.jwt.sign({ sub: userId })}` },
      method: 'PUT',
      payload: { intensity: 'low', type: 'run' },
      url: '/workouts/today'
    });

    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe('USER_NOT_FOUND');
  });
});
