const mockDb = { delete: jest.fn(), insert: jest.fn(), select: jest.fn() };

jest.mock('../db', () => ({ db: mockDb }));

const { buildApp } = require('../app');
const { weekStart } = require('./goals');

const userId = '892ed587-cd78-46d4-8810-8f85e84c6310';
const goal = { reminderEnabled: true, targetType: 'distance', targetValue: 12 };

function selectResult(result) {
  return {
    from: () => ({ where: () => ({ limit: jest.fn().mockResolvedValue(result) }) })
  };
}

function progressResult(result) {
  return { from: () => ({ where: jest.fn().mockResolvedValue(result) }) };
}

describe('weekly goal routes', () => {
  let app;
  let authorization;

  beforeAll(async () => {
    app = buildApp({ logger: false });
    await app.ready();
    authorization = `Bearer ${app.jwt.sign({ sub: userId })}`;
  });

  afterAll(async () => app.close());

  beforeEach(() => jest.resetAllMocks());

  test('requires a JWT', async () => {
    const response = await app.inject({ method: 'GET', url: '/goals/weekly' });
    expect(response.statusCode).toBe(401);
  });

  test('returns the weekly progress for a saved distance goal', async () => {
    mockDb.select
      .mockReturnValueOnce(selectResult([goal]))
      .mockReturnValueOnce(progressResult([{ completedSessions: '2', totalDistance: '5.6789' }]));

    const response = await app.inject({
      headers: { authorization },
      method: 'GET',
      url: '/goals/weekly'
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().data.goal).toMatchObject({
      current_value: 5.679,
      reminder_enabled: true,
      target_type: 'distance',
      target_value: 12
    });
  });

  test('returns an empty goal before the first save', async () => {
    mockDb.select.mockReturnValueOnce(selectResult([]));

    const response = await app.inject({
      headers: { authorization },
      method: 'GET',
      url: '/goals/weekly'
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().data.goal).toBeNull();
  });

  test('counts completed sessions for a session goal', async () => {
    mockDb.select
      .mockReturnValueOnce(selectResult([{ ...goal, targetType: 'sessions', targetValue: 3 }]))
      .mockReturnValueOnce(progressResult([{ completedSessions: '2', totalDistance: '6' }]));

    const response = await app.inject({
      headers: { authorization },
      method: 'GET',
      url: '/goals/weekly'
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().data.goal).toMatchObject({ current_value: 2, target_value: 3 });
  });

  test('uses the preceding Monday for a Sunday', () => {
    expect(weekStart(new Date('2026-11-29T22:00:00Z')).toISOString()).toBe(
      '2026-11-23T00:00:00.000Z'
    );
  });

  test('rejects an invalid goal before writing it', async () => {
    const response = await app.inject({
      headers: { authorization },
      method: 'PUT',
      payload: { reminder_enabled: true, target_type: 'sessions', target_value: 2.5 },
      url: '/goals/weekly'
    });

    expect(response.statusCode).toBe(400);
    expect(mockDb.insert).not.toHaveBeenCalled();
  });

  test('creates or adjusts a weekly goal', async () => {
    const insert = {
      onConflictDoUpdate: jest.fn().mockReturnThis(),
      returning: jest.fn().mockResolvedValue([goal]),
      values: jest.fn().mockReturnThis()
    };
    mockDb.insert.mockReturnValue(insert);
    mockDb.select.mockReturnValueOnce(
      progressResult([{ completedSessions: '2', totalDistance: '6' }])
    );

    const response = await app.inject({
      headers: { authorization },
      method: 'PUT',
      payload: { reminder_enabled: true, target_type: 'distance', target_value: 12 },
      url: '/goals/weekly'
    });

    expect(response.statusCode).toBe(200);
    expect(insert.onConflictDoUpdate).toHaveBeenCalled();
    expect(response.json().data.goal).toMatchObject({ current_value: 6, target_value: 12 });
  });
});

describe('race goal routes', () => {
  let app;
  let authorization;
  const raceDate = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
  const stored = {
    name: 'Course cible',
    distance: 10,
    raceDate,
    targetTime: null,
    availableDays: [2, 4],
    createdAt: new Date()
  };
  beforeAll(async () => {
    app = buildApp({ logger: false });
    await app.ready();
    authorization = `Bearer ${app.jwt.sign({ sub: userId })}`;
  });
  afterAll(async () => app.close());
  beforeEach(() => jest.resetAllMocks());
  test.each(['GET', 'PUT', 'DELETE'])('requires authentication for %s', async (method) => {
    const response = await app.inject({ method, url: '/goals/race' });
    expect(response.statusCode).toBe(401);
  });
  test('returns an empty goal or a plan based on owned completed sessions', async () => {
    mockDb.select.mockReturnValueOnce(selectResult([]));
    const empty = await app.inject({
      method: 'GET',
      url: '/goals/race',
      headers: { authorization }
    });
    expect(empty.json().data.goal).toBeNull();
    const where = jest
      .fn()
      .mockResolvedValue([{ startTime: new Date(), distance: 5, duration: 1800 }]);
    mockDb.select
      .mockReturnValueOnce(selectResult([stored]))
      .mockReturnValueOnce({ from: () => ({ where }) });
    const response = await app.inject({
      method: 'GET',
      url: '/goals/race',
      headers: { authorization }
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().data.goal.plan).toMatchObject({
      completed_sessions: 1,
      estimate_seconds: null
    });
    const { PgDialect } = require('drizzle-orm/pg-core');
    expect(new PgDialect().sqlToQuery(where.mock.calls[0][0]).params).toEqual([
      userId,
      'completed'
    ]);
  });
  test('validates input before writing', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/goals/race',
      headers: { authorization },
      payload: { name: 'Course' }
    });
    expect(response.statusCode).toBe(400);
    expect(mockDb.insert).not.toHaveBeenCalled();
  });
  test.each([undefined, 3600])(
    'creates or edits the owned goal with optional target %s',
    async (targetTime) => {
      const insert = {
        values: jest.fn().mockReturnThis(),
        onConflictDoUpdate: jest.fn().mockReturnThis(),
        returning: jest.fn().mockResolvedValue([{ ...stored, targetTime: targetTime ?? null }])
      };
      mockDb.insert.mockReturnValueOnce(insert);
      mockDb.select.mockReturnValueOnce(progressResult([]));
      const response = await app.inject({
        method: 'PUT',
        url: '/goals/race',
        headers: { authorization },
        payload: {
          name: ' Course cible ',
          distance: 10,
          race_date: raceDate,
          available_days: [4, 2],
          target_time: targetTime
        }
      });
      expect(response.statusCode).toBe(200);
      expect(insert.values).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Course cible',
          userId,
          availableDays: [2, 4],
          targetTime: targetTime ?? null
        })
      );
      expect(response.json().data.goal.target_time).toBe(targetTime ?? null);
    }
  );
  test('deletes only the owned race goal and never the weekly goal', async () => {
    const where = jest.fn().mockResolvedValue(undefined);
    mockDb.delete.mockReturnValueOnce({ where });
    const response = await app.inject({
      method: 'DELETE',
      url: '/goals/race',
      headers: { authorization }
    });
    expect(response.json().data.goal).toBeNull();
    const { raceGoals } = require('../db/schema');
    expect(mockDb.delete).toHaveBeenCalledWith(raceGoals);
    const { PgDialect } = require('drizzle-orm/pg-core');
    expect(new PgDialect().sqlToQuery(where.mock.calls[0][0]).params).toEqual([userId]);
  });
});
