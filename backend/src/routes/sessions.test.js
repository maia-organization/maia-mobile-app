const mockDb = {
  delete: jest.fn(),
  insert: jest.fn(),
  select: jest.fn(),
  update: jest.fn()
};

jest.mock('../db', () => ({ db: mockDb }));

const { buildApp } = require('../app');

const userId = '892ed587-cd78-46d4-8810-8f85e84c6310';
const sessionId = '5b0f6f43-8b4e-4c39-9a3e-2f7d4c1a9e11';

const storedCompletedSession = {
  averagePace: 6,
  distance: 5,
  duration: 1800,
  endTime: new Date('2026-10-02T10:30:00.000Z'),
  id: sessionId,
  intensity: 'high',
  type: 'run',
  startTime: new Date('2026-10-02T10:00:00.000Z'),
  status: 'completed',
  userId
};

const storedCompletedSessionResponse = {
  steps: [],
  step_results: [],
  average_pace: 6,
  distance: 5,
  duration: 1800,
  end_time: '2026-10-02T10:30:00.000Z',
  id: sessionId,
  intensity: 'high',
  type: 'run',
  start_time: '2026-10-02T10:00:00.000Z',
  status: 'completed'
};

function activeSession(startTime) {
  return {
    averagePace: null,
    distance: null,
    duration: null,
    endTime: null,
    id: sessionId,
    startTime,
    status: 'active',
    userId
  };
}

function sessionLookup(result) {
  return {
    from: () => ({
      where: () => ({ limit: jest.fn().mockResolvedValue(result) })
    })
  };
}

function mockSessionUpdate(result) {
  const set = jest.fn(() => ({
    where: () => ({ returning: jest.fn().mockResolvedValue(result) })
  }));
  mockDb.update.mockReturnValueOnce({ set });

  return set;
}

describe('session start route', () => {
  let app;
  let authorization;

  beforeAll(async () => {
    app = buildApp({ logger: false });
    await app.ready();
    authorization = `Bearer ${app.jwt.sign({ sub: userId })}`;
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.resetAllMocks();
    mockDb.select.mockReturnValue(sessionLookup([]));
  });

  function start(payload) {
    return app.inject({
      headers: { authorization },
      method: 'POST',
      payload,
      url: '/sessions/start'
    });
  }

  test('stores the selected type and intensity on the new session', async () => {
    const values = jest
      .fn()
      .mockReturnValue({ returning: jest.fn().mockResolvedValue([{ session_id: sessionId }]) });
    mockDb.insert.mockReturnValue({ values });
    const response = await start({ type: 'walk', intensity: 'moderate' });
    expect(response.statusCode).toBe(201);
    expect(values).toHaveBeenCalledWith({
      type: 'walk',
      intensity: 'moderate',
      steps: expect.any(Array),
      preFeedback: null,
      preAdapted: false,
      startTime: expect.any(Date),
      userId
    });
    expect(response.json().data.session_id).toBe(sessionId);
  });

  test.each([
    {},
    { type: 'run' },
    { intensity: 'low' },
    { type: 'bike', intensity: 'low' },
    { type: 'run', intensity: 'maximum' }
  ])('rejects invalid selection %j', async (payload) => {
    const response = await start(payload);
    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe('VALIDATION_ERROR');
    expect(mockDb.insert).not.toHaveBeenCalled();
  });

  test('accepts a legacy request without choices', async () => {
    const values = jest
      .fn()
      .mockReturnValue({ returning: jest.fn().mockResolvedValue([{ session_id: sessionId }]) });
    mockDb.insert.mockReturnValue({ values });
    const response = await start();
    expect(response.statusCode).toBe(201);
    expect(values).toHaveBeenCalledWith({
      type: undefined,
      intensity: undefined,
      steps: expect.any(Array),
      preFeedback: null,
      preAdapted: false,
      startTime: expect.any(Date),
      userId
    });
  });

  test.each([
    [{ fatigue: 5 }, true, 'low', 20],
    [{ fatigue: 5 }, false, 'high', 30],
    [{ energy: 5 }, true, 'high', 30]
  ])(
    'persists optional pre-run feedback and adjusts steps only on accepted recovery',
    async (feedback, accept, intensity, minutes) => {
      const values = jest
        .fn()
        .mockReturnValue({ returning: async () => [{ session_id: sessionId }] });
      mockDb.insert.mockReturnValue({ values });
      const response = await start({
        type: 'run',
        intensity: 'high',
        pre_feedback: feedback,
        accept_adaptation: accept
      });
      expect(response.statusCode).toBe(201);
      expect(response.json().data.steps.reduce((sum, step) => sum + step.target_duration, 0)).toBe(
        minutes * 60
      );
      expect(values).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'run',
          intensity,
          preFeedback: feedback,
          preAdapted: intensity === 'low'
        })
      );
    }
  );

  test.each([
    { pre_feedback: { fatigue: 6 } },
    { pre_feedback: null },
    { accept_adaptation: 'yes' },
    { accept_adaptation: true }
  ])('rejects invalid pre-run feedback %#', async (payload) => {
    expect((await start(payload)).statusCode).toBe(400);
    expect(mockDb.insert).not.toHaveBeenCalled();
  });

  test('rejects a concurrent start when the active-session constraint is violated', async () => {
    mockDb.insert.mockReturnValue({
      values: () => ({ returning: jest.fn().mockRejectedValue({ cause: { code: '23505' } }) })
    });
    const response = await start({ type: 'run', intensity: 'high' });
    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe('SESSION_ALREADY_ACTIVE');
  });
});

describe('session completion route', () => {
  let app;
  let authorization;

  beforeAll(async () => {
    app = buildApp({ logger: false });
    await app.ready();
    authorization = `Bearer ${app.jwt.sign({ sub: userId })}`;
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.resetAllMocks();
  });

  test('deletes only an owned completed session using one scoped statement', async () => {
    const where = jest.fn(() => ({ returning: jest.fn().mockResolvedValue([{ id: sessionId }]) }));
    mockDb.delete.mockReturnValueOnce({ where });
    const response = await app.inject({
      method: 'DELETE',
      url: `/sessions/${sessionId}`,
      headers: { authorization }
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().data.deleted_session_id).toBe(sessionId);
    const { PgDialect } = require('drizzle-orm/pg-core');
    const query = new PgDialect().sqlToQuery(where.mock.calls[0][0]);
    expect(query.params).toEqual([sessionId, userId, 'completed']);
  });

  test.each([
    [{}, sessionId, 401],
    [{}, 'invalid', 401]
  ])('requires authentication for deletion', async (headers, id, status) => {
    const response = await app.inject({ method: 'DELETE', url: `/sessions/${id}`, headers });
    expect(response.statusCode).toBe(status);
    expect(mockDb.delete).not.toHaveBeenCalled();
  });

  test('validates deletion ids and returns 404 for another owner, active or missing session', async () => {
    const invalid = await app.inject({
      method: 'DELETE',
      url: '/sessions/invalid',
      headers: { authorization }
    });
    expect(invalid.statusCode).toBe(400);
    expect(mockDb.delete).not.toHaveBeenCalled();
    mockDb.delete.mockReturnValueOnce({ where: () => ({ returning: async () => [] }) });
    const response = await app.inject({
      method: 'DELETE',
      url: `/sessions/${sessionId}`,
      headers: { authorization }
    });
    expect(response.statusCode).toBe(404);
  });

  test('returns stored detail and feedback only to the owner', async () => {
    mockDb.select
      .mockReturnValueOnce(sessionLookup([storedCompletedSession]))
      .mockReturnValueOnce(sessionLookup([{ energy: 4, fatigue: 2, motivation: null, pain: 1 }]));
    const response = await app.inject({
      method: 'GET',
      url: `/sessions/${sessionId}`,
      headers: { authorization }
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().data.session).toEqual({
      ...storedCompletedSessionResponse,
      feedback: { energy: 4, fatigue: 2, motivation: null, pain: 1 }
    });
    mockDb.select.mockReturnValueOnce(sessionLookup([]));
    const missing = await app.inject({
      method: 'GET',
      url: `/sessions/${sessionId}`,
      headers: { authorization }
    });
    expect(missing.statusCode).toBe(404);
  });

  function completeSession(id = sessionId, headers = { authorization }) {
    return app.inject({ headers, method: 'PUT', url: `/sessions/${id}/complete` });
  }

  test('requires a JWT to complete a session', async () => {
    const response = await completeSession(sessionId, {});

    expect(response.statusCode).toBe(401);
    expect(mockDb.select).not.toHaveBeenCalled();
  });

  test('rejects a malformed session identifier before querying the database', async () => {
    const response = await completeSession('not-a-session-id');

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe('VALIDATION_ERROR');
    expect(mockDb.select).not.toHaveBeenCalled();
  });

  test('returns 404 when the session does not belong to the user', async () => {
    mockDb.select.mockReturnValueOnce(sessionLookup([]));

    const response = await completeSession();

    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe('SESSION_NOT_FOUND');
    expect(mockDb.update).not.toHaveBeenCalled();
  });

  test('completes an active session with its final statistics', async () => {
    const startTime = new Date(Date.now() - 30 * 60 * 1000);
    mockDb.select.mockReturnValueOnce(sessionLookup([activeSession(startTime)]));
    const set = mockSessionUpdate([
      {
        average_pace: null,
        distance: 0,
        duration: 1800,
        end_time: new Date(startTime.getTime() + 1800 * 1000),
        id: sessionId,
        start_time: startTime,
        status: 'completed'
      }
    ]);

    const response = await completeSession();

    expect(response.statusCode).toBe(200);
    expect(set).toHaveBeenCalledWith({
      averagePace: null,
      distance: 0,
      route: [],
      duration: expect.any(Number),
      endTime: expect.any(Date),
      status: 'completed'
    });
    const { duration } = set.mock.calls[0][0];
    expect(duration).toBeGreaterThanOrEqual(1800);
    expect(duration).toBeLessThan(1810);
    expect(response.json().data.session).toMatchObject({
      distance: 0,
      duration: 1800,
      id: sessionId,
      status: 'completed'
    });
  });

  test('returns the stored statistics of a completed session without recomputing them', async () => {
    mockDb.select.mockReturnValueOnce(sessionLookup([storedCompletedSession]));

    const response = await completeSession();

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      data: { session: storedCompletedSessionResponse },
      success: true
    });
    expect(mockDb.update).not.toHaveBeenCalled();
  });

  test('returns the stored statistics when the session is completed concurrently', async () => {
    mockDb.select
      .mockReturnValueOnce(sessionLookup([activeSession(new Date('2026-10-02T10:00:00.000Z'))]))
      .mockReturnValueOnce(sessionLookup([storedCompletedSession]));
    mockSessionUpdate([]);

    const response = await completeSession();

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      data: { session: storedCompletedSessionResponse },
      success: true
    });
  });

  test('stops a session in pending status and returns the same metrics on retry', async () => {
    const pending = { ...storedCompletedSession, status: 'pending' };
    const pendingResponse = { ...storedCompletedSessionResponse, status: 'pending' };
    mockDb.select
      .mockReturnValueOnce(sessionLookup([activeSession(pending.startTime)]))
      .mockReturnValueOnce(sessionLookup([pending]));
    const set = mockSessionUpdate([pendingResponse]);
    const stop = () =>
      app.inject({
        headers: { authorization },
        method: 'POST',
        payload: { session_id: sessionId, coordinates: [] },
        url: '/sessions/stop'
      });

    expect((await stop()).json().data.session).toEqual(pendingResponse);
    expect(set).toHaveBeenCalledWith(expect.objectContaining({ status: 'pending' }));
    expect((await stop()).json().data.session).toEqual(pendingResponse);
    expect(mockDb.update).toHaveBeenCalledTimes(1);
  });

  test('saves a pending session without recalculating its metrics', async () => {
    mockDb.select.mockReturnValueOnce(
      sessionLookup([{ ...storedCompletedSession, status: 'pending' }])
    );
    const set = mockSessionUpdate([storedCompletedSessionResponse]);

    expect((await completeSession()).json().data.session).toEqual(storedCompletedSessionResponse);
    expect(set).toHaveBeenCalledWith({ status: 'completed' });
  });

  test('discards a pending session and accepts retry after deletion', async () => {
    mockDb.delete
      .mockReturnValueOnce({
        where: () => ({ returning: jest.fn().mockResolvedValue([{ id: sessionId }]) })
      })
      .mockReturnValueOnce({
        where: () => ({ returning: jest.fn().mockResolvedValue([]) })
      });
    mockDb.select.mockReturnValueOnce(sessionLookup([]));
    const discard = () =>
      app.inject({
        headers: { authorization },
        method: 'DELETE',
        url: `/sessions/${sessionId}/discard`
      });

    expect((await discard()).statusCode).toBe(200);
    expect((await discard()).statusCode).toBe(200);
    mockDb.select.mockReturnValueOnce(sessionLookup([]));
    expect((await completeSession()).statusCode).toBe(404);
  });

  test('rejects discarding a saved session', async () => {
    mockDb.delete.mockReturnValueOnce({
      where: () => ({ returning: jest.fn().mockResolvedValue([]) })
    });
    mockDb.select.mockReturnValueOnce(sessionLookup([storedCompletedSession]));
    const response = await app.inject({
      headers: { authorization },
      method: 'DELETE',
      url: `/sessions/${sessionId}/discard`
    });
    expect(response.statusCode).toBe(409);
  });
});

describe('session history route', () => {
  let app;
  let authorization;

  beforeAll(async () => {
    app = buildApp({ logger: false });
    await app.ready();
    authorization = `Bearer ${app.jwt.sign({ sub: userId })}`;
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.resetAllMocks();
  });

  function historyLookup(result) {
    return {
      from: () => ({
        where: () => ({
          orderBy: () => ({ limit: () => ({ offset: jest.fn().mockResolvedValue(result) }) })
        })
      })
    };
  }

  test('returns the authenticated user history ordered by its start date', async () => {
    mockDb.select.mockReturnValueOnce(historyLookup([storedCompletedSessionResponse]));

    const response = await app.inject({
      headers: { authorization },
      method: 'GET',
      url: '/sessions?limit=50&offset=0'
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      data: { limit: 50, offset: 0, sessions: [storedCompletedSessionResponse] },
      success: true
    });
  });

  test('rejects invalid pagination before querying the database', async () => {
    const response = await app.inject({
      headers: { authorization },
      method: 'GET',
      url: '/sessions?limit=51'
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe('VALIDATION_ERROR');
    expect(mockDb.select).not.toHaveBeenCalled();
  });
});

describe('structured sessions', () => {
  let app;
  let authorization;
  const { buildWorkoutSteps } = require('../services/workoutSteps');
  beforeAll(async () => {
    app = buildApp({ logger: false });
    await app.ready();
    authorization = `Bearer ${app.jwt.sign({ sub: userId })}`;
  });
  afterAll(async () => app.close());
  beforeEach(() => jest.resetAllMocks());
  test.each([20, undefined])(
    'snapshots the recommended duration %s with a compatible fallback',
    async (duration) => {
      mockDb.select.mockReturnValueOnce(sessionLookup(duration ? [{ duration }] : []));
      const values = jest.fn(() => ({ returning: async () => [{ session_id: sessionId }] }));
      mockDb.insert.mockReturnValueOnce({ values });
      const response = await app.inject({
        method: 'POST',
        url: '/sessions/start',
        headers: { authorization }
      });
      expect(response.statusCode).toBe(201);
      expect(response.json().data.steps).toEqual(buildWorkoutSteps(duration ?? 30));
      expect(values).toHaveBeenCalledWith({
        userId,
        steps: buildWorkoutSteps(duration ?? 30),
        preFeedback: null,
        preAdapted: false,
        startTime: expect.any(Date)
      });
    }
  );
  test('does not create another active session on a uniqueness conflict', async () => {
    mockDb.select.mockReturnValueOnce(sessionLookup([]));
    mockDb.insert.mockReturnValueOnce({
      values: () => ({
        returning: async () => {
          throw Object.assign(new Error('duplicate'), { code: '23505' });
        }
      })
    });
    const response = await app.inject({
      method: 'POST',
      url: '/sessions/start',
      headers: { authorization }
    });
    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe('SESSION_ALREADY_ACTIVE');
  });
  test('stores partial steps with active time and recomputed average pace', async () => {
    const steps = buildWorkoutSteps(20);
    const results = [{ duration: 30, distance: 0.1, completed: false }];
    const coordinates = [
      { lat: 48, lng: 2, timestamp: new Date(Date.now() - 60000).toISOString() },
      { lat: 48.001, lng: 2, timestamp: new Date().toISOString() }
    ];
    mockDb.select.mockReturnValueOnce(
      sessionLookup([{ ...activeSession(new Date(Date.now() - 120000)), steps }])
    );
    const set = mockSessionUpdate([
      { ...storedCompletedSessionResponse, steps, step_results: results, status: 'pending' }
    ]);
    const response = await app.inject({
      method: 'POST',
      url: '/sessions/stop',
      headers: { authorization },
      payload: { session_id: sessionId, coordinates, step_results: results }
    });
    expect(response.statusCode).toBe(200);
    expect(set).toHaveBeenCalledWith(
      expect.objectContaining({
        duration: 30,
        distance: 0.111,
        stepResults: results,
        averagePace: 4.5,
        status: 'pending'
      })
    );
    expect(response.json().data.session.step_results).toEqual(results);
  });
  test.each([{ results: [] }, { results: [{ duration: 900, distance: 0, completed: false }] }])(
    'rejects invalid results without completing the session',
    async ({ results }) => {
      mockDb.select.mockReturnValueOnce(
        sessionLookup([
          { ...activeSession(new Date(Date.now() - 120000)), steps: buildWorkoutSteps(20) }
        ])
      );
      const response = await app.inject({
        method: 'POST',
        url: '/sessions/stop',
        headers: { authorization },
        payload: { session_id: sessionId, coordinates: [], step_results: results }
      });
      expect(response.statusCode).toBe(400);
      expect(mockDb.update).not.toHaveBeenCalled();
    }
  );
});

describe('private session route', () => {
  let app;
  let authorization;
  beforeAll(async () => {
    app = buildApp({ logger: false });
    await app.ready();
    authorization = `Bearer ${app.jwt.sign({ sub: userId })}`;
  });
  afterAll(async () => app.close());
  beforeEach(() => jest.resetAllMocks());
  function request(method, id = sessionId) {
    return app.inject({ method, url: `/sessions/${id}/route`, headers: { authorization } });
  }
  test.each(['GET', 'DELETE'])('rejects an invalid identifier for %s', async (method) => {
    expect((await request(method, 'invalid')).statusCode).toBe(400);
    expect(mockDb.select).not.toHaveBeenCalled();
    expect(mockDb.update).not.toHaveBeenCalled();
  });
  test.each([{ route: null }, { route: [{ lat: 48, lng: 2, paused: true }] }])(
    'returns the owned route without caching',
    async ({ route }) => {
      mockDb.select.mockReturnValueOnce(sessionLookup([{ ...storedCompletedSession, route }]));
      const response = await request('GET');
      expect(response.statusCode).toBe(200);
      expect(response.json().data.coordinates).toEqual(route || []);
      expect(response.headers['cache-control']).toBe('private, no-store');
    }
  );
  test('does not disclose a missing or foreign route', async () => {
    mockDb.select.mockReturnValueOnce(sessionLookup([]));
    expect((await request('GET')).statusCode).toBe(404);
  });
  test.each([true, false])('deletes only an owned route', async (exists) => {
    const set = mockSessionUpdate(exists ? [{ id: sessionId }] : []);
    expect((await request('DELETE')).statusCode).toBe(exists ? 204 : 404);
    expect(set).toHaveBeenCalledWith({ route: null });
  });
});
