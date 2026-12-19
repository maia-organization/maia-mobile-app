const mockDb = { select: jest.fn(), transaction: jest.fn(), delete: jest.fn() };
jest.mock('../db', () => ({ db: mockDb }));
const { buildApp } = require('../app');

const userId = '892ed587-cd78-46d4-8810-8f85e84c6310';
const initial = {
  periodLength: null,
  cycleRegularity: null,
  cycleConsentAt: null,
  cycleConsentVersion: null
};
const lookup = (result) => ({ from: () => ({ where: () => ({ for: async () => result }) }) });

describe('cycle context API', () => {
  let app;
  beforeAll(async () => {
    app = buildApp({ logger: false });
    await app.ready();
  });
  afterAll(async () => {
    await app.close();
  });
  beforeEach(() => jest.resetAllMocks());
  const request = (method, url, payload) =>
    app.inject({
      method,
      url,
      payload,
      headers: { authorization: `Bearer ${app.jwt.sign({ sub: userId })}` }
    });

  test('requires authentication and rejects invalid input', async () => {
    expect((await app.inject({ method: 'GET', url: '/cycle/context' })).statusCode).toBe(401);
    expect(
      (await request('PUT', '/cycle/context', { consent: true, period_length: 11 })).statusCode
    ).toBe(400);
    expect(
      (await request('PUT', '/cycle/context', { consent: false, regularity: 'regular' })).statusCode
    ).toBe(400);
    expect((await request('PUT', '/cycle/moods/2099-01-01', { mood: 4 })).statusCode).toBe(400);
    expect((await request('PUT', '/cycle/moods/2026-01-01', { mood: 6 })).statusCode).toBe(400);
    expect(mockDb.transaction).not.toHaveBeenCalled();
  });

  test('returns private context and sorted history for an opted-in account', async () => {
    mockDb.select.mockReturnValueOnce({
      from: () => ({
        where: async () => [{ ...initial, cycleConsentAt: new Date(), periodLength: 7 }]
      })
    });
    const orderBy = jest.fn().mockResolvedValue([
      { date: '2026-01-02', mood: 5 },
      { date: '2026-01-01', mood: 2 }
    ]);
    mockDb.select.mockReturnValueOnce({ from: () => ({ where: () => ({ orderBy }) }) });
    const response = await request('GET', '/cycle/context');
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(response.json().data).toEqual({
      consent: true,
      period_length: 7,
      regularity: null,
      entries: [
        { date: '2026-01-02', mood: 5 },
        { date: '2026-01-01', mood: 2 }
      ]
    });
    expect(orderBy).toHaveBeenCalled();
  });

  test('returns empty history for a user without consent', async () => {
    mockDb.select.mockReturnValue({ from: () => ({ where: async () => [initial] }) });
    expect((await request('GET', '/cycle/context')).json().data).toEqual({
      consent: false,
      period_length: null,
      regularity: null,
      entries: []
    });
    expect(mockDb.select).toHaveBeenCalledTimes(1);
  });

  test('returns 404 for a deleted account', async () => {
    mockDb.select.mockReturnValue({ from: () => ({ where: async () => [] }) });
    expect((await request('GET', '/cycle/context')).statusCode).toBe(404);
    mockDb.transaction.mockImplementation((fn) =>
      fn({ select: jest.fn().mockReturnValue(lookup([])) })
    );
    expect((await request('PUT', '/cycle/context', { consent: true })).statusCode).toBe(404);
  });

  test('deletes an entry idempotently and validates its date', async () => {
    const where = jest.fn().mockResolvedValue();
    mockDb.delete.mockReturnValue({ where });
    expect((await request('DELETE', '/cycle/moods/invalid')).statusCode).toBe(400);
    expect((await request('DELETE', '/cycle/moods/2026-01-01')).json().data).toEqual({
      date: '2026-01-01'
    });
    expect(where).toHaveBeenCalledTimes(1);
  });

  test('requires consent before storing a mood', async () => {
    const transaction = {
      select: jest.fn().mockReturnValue(lookup([{ consent: null }])),
      insert: jest.fn()
    };
    mockDb.transaction.mockImplementation((fn) => fn(transaction));
    expect((await request('PUT', '/cycle/moods/2026-01-01', { mood: 4 })).statusCode).toBe(403);
    expect(transaction.insert).not.toHaveBeenCalled();
  });

  test('does not regrant consent when characteristics are edited after withdrawal', async () => {
    const transaction = { select: jest.fn().mockReturnValue(lookup([initial])), update: jest.fn() };
    mockDb.transaction.mockImplementation((fn) => fn(transaction));
    expect(
      (await request('PUT', '/cycle/context', { period_length: 6, regularity: 'regular' }))
        .statusCode
    ).toBe(403);
    expect(transaction.update).not.toHaveBeenCalled();
  });

  test('upserts the authenticated user’s mood for the chosen day', async () => {
    const upsert = jest.fn().mockResolvedValue();
    const values = jest.fn().mockReturnValue({ onConflictDoUpdate: upsert });
    const transaction = {
      select: jest.fn().mockReturnValue(lookup([{ consent: new Date() }])),
      insert: jest.fn().mockReturnValue({ values })
    };
    mockDb.transaction.mockImplementation((fn) => fn(transaction));
    expect((await request('PUT', '/cycle/moods/2026-01-01', { mood: 4 })).json().data).toEqual({
      date: '2026-01-01',
      mood: 4
    });
    expect(values).toHaveBeenCalledWith({ userId, recordedOn: '2026-01-01', mood: 4 });
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ set: { mood: 4 } }));
  });

  test('withdraws consent and deletes mood history in the same transaction', async () => {
    const set = jest.fn().mockReturnValue({ where: () => ({ returning: async () => [initial] }) });
    const remove = jest.fn().mockReturnValue({ where: async () => {} });
    const transaction = {
      select: jest.fn().mockReturnValue(lookup([{ ...initial, cycleConsentAt: new Date() }])),
      update: jest.fn().mockReturnValue({ set }),
      delete: remove
    };
    mockDb.transaction.mockImplementation((fn) => fn(transaction));
    expect((await request('PUT', '/cycle/context', { consent: false })).json().data).toEqual({
      consent: false,
      period_length: null,
      regularity: null
    });
    expect(set).toHaveBeenCalledWith(initial);
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
