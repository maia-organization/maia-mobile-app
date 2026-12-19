const mockDb = {
  select: jest.fn(),
  transaction: jest.fn(),
  update: jest.fn()
};

jest.mock('../db', () => ({ db: mockDb }));

const { buildApp } = require('../app');
const { users } = require('../db/schema');

const validProfile = {
  birthdate: '1995-04-12',
  cycleLength: 28,
  cycleStartDate: '2026-09-20',
  goal: 'regularite',
  height: 165,
  id: '892ed587-cd78-46d4-8810-8f85e84c6310',
  level: 'debutante',
  name: 'Maïa',
  weight: 60
};

const validPayload = {
  birthdate: '1995-04-12',
  cycle_length: 28,
  cycle_start_date: '2026-09-20',
  goal: 'regularite',
  height: 165,
  level: 'debutante',
  weight: 60
};

describe('profile routes', () => {
  let app;

  beforeAll(async () => {
    app = buildApp({ logger: false });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('rejects profile access without a JWT', async () => {
    const response = await app.inject({ method: 'GET', url: '/users/me' });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toMatchObject({
      error: { code: 'UNAUTHORIZED' },
      success: false
    });
  });

  test('validates an authenticated update before accessing the database', async () => {
    const token = app.jwt.sign({ sub: '892ed587-cd78-46d4-8810-8f85e84c6310' });
    const response = await app.inject({
      headers: { authorization: `Bearer ${token}` },
      method: 'PUT',
      payload: { weight: 10 },
      url: '/users/me'
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({
      error: { code: 'VALIDATION_ERROR' },
      success: false
    });
  });

  test('returns the authenticated user profile', async () => {
    mockDb.select.mockReturnValue({
      from: () => ({
        where: () => ({ limit: jest.fn().mockResolvedValue([validProfile]) })
      })
    });
    const token = app.jwt.sign({ sub: validProfile.id });

    const response = await app.inject({
      headers: { authorization: `Bearer ${token}` },
      method: 'GET',
      url: '/users/me'
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ data: { user: validProfile }, success: true });
  });

  test('returns 404 when the authenticated user no longer exists', async () => {
    mockDb.select.mockReturnValue({
      from: () => ({
        where: () => ({ limit: jest.fn().mockResolvedValue([]) })
      })
    });
    const token = app.jwt.sign({ sub: validProfile.id });

    const response = await app.inject({
      headers: { authorization: `Bearer ${token}` },
      method: 'GET',
      url: '/users/me'
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({
      error: { code: 'USER_NOT_FOUND' },
      success: false
    });
  });

  test('updates the user and cycle in the same transaction', async () => {
    const transaction = { update: jest.fn() };
    const userUpdate = {
      returning: jest.fn().mockResolvedValue([validProfile]),
      set: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis()
    };
    const cycleUpdate = {
      set: jest.fn().mockReturnThis(),
      where: jest.fn().mockResolvedValue()
    };
    transaction.update.mockReturnValueOnce(userUpdate).mockReturnValueOnce(cycleUpdate);
    mockDb.transaction.mockImplementation((callback) => callback(transaction));
    const token = app.jwt.sign({ sub: validProfile.id });

    const response = await app.inject({
      headers: { authorization: `Bearer ${token}` },
      method: 'PUT',
      payload: validPayload,
      url: '/users/me'
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ data: { user: validProfile }, success: true });
    expect(mockDb.transaction).toHaveBeenCalledTimes(1);
    expect(transaction.update).toHaveBeenCalledTimes(2);
    expect(cycleUpdate.set).toHaveBeenCalledWith(
      expect.objectContaining({
        cycleLength: 28,
        cycleStartDate: '2026-09-20',
        lastUpdated: expect.any(Date)
      })
    );
  });

  test('returns 404 when the transaction does not update a user', async () => {
    const transaction = { update: jest.fn() };
    const userUpdate = {
      returning: jest.fn().mockResolvedValue([]),
      set: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis()
    };
    transaction.update.mockReturnValue(userUpdate);
    mockDb.transaction.mockImplementation((callback) => callback(transaction));
    const token = app.jwt.sign({ sub: validProfile.id });

    const response = await app.inject({
      headers: { authorization: `Bearer ${token}` },
      method: 'PUT',
      payload: validPayload,
      url: '/users/me'
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({
      error: { code: 'USER_NOT_FOUND' },
      success: false
    });
    expect(transaction.update).toHaveBeenCalledTimes(1);
  });

  test('requires authentication to update a photo', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/users/me/photo',
      payload: { photo: null }
    });
    expect(response.statusCode).toBe(401);
  });

  test.each([{}, { photo: 'invalid' }, { photo: 'a'.repeat(350001) }])(
    'rejects invalid photo payload %#',
    async (payload) => {
      const response = await app.inject({
        method: 'PUT',
        url: '/users/me/photo',
        headers: { authorization: `Bearer ${app.jwt.sign({ sub: validProfile.id })}` },
        payload
      });
      expect(response.statusCode).toBe(400);
      expect(mockDb.update).not.toHaveBeenCalled();
    }
  );

  test('normalizes a JPEG and removes the photo on explicit request', async () => {
    const sharp = require('sharp');
    const input = await sharp({
      create: { width: 400, height: 200, channels: 3, background: 'red' }
    })
      .jpeg()
      .toBuffer();
    const update = {
      set: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      returning: jest.fn().mockImplementation(async () => [update.set.mock.lastCall[0]])
    };
    mockDb.update.mockReturnValue(update);
    const headers = { authorization: `Bearer ${app.jwt.sign({ sub: validProfile.id })}` };
    const response = await app.inject({
      method: 'PUT',
      url: '/users/me/photo',
      headers,
      payload: { photo: input.toString('base64') }
    });
    expect(response.statusCode).toBe(200);
    const photo = response.json().data.user.profilePhoto;
    expect(photo).toMatch(/^data:image\/jpeg;base64,/);
    expect(await sharp(Buffer.from(photo.split(',')[1], 'base64')).metadata()).toMatchObject({
      width: 256,
      height: 256,
      format: 'jpeg'
    });
    expect(response.headers['cache-control']).toBe('private, no-store');
    const removed = await app.inject({
      method: 'PUT',
      url: '/users/me/photo',
      headers,
      payload: { photo: null }
    });
    expect(removed.json().data.user.profilePhoto).toBeNull();
    expect(update.set).toHaveBeenLastCalledWith({ profilePhoto: null });
  });

  test('deletes the authenticated user and its cascading personal data', async () => {
    const userDelete = {
      returning: jest.fn().mockResolvedValue([{ id: validProfile.id }]),
      where: jest.fn().mockReturnThis()
    };
    mockDb.delete = jest.fn().mockReturnValue(userDelete);
    const token = app.jwt.sign({ sub: validProfile.id });

    const response = await app.inject({
      headers: { authorization: `Bearer ${token}` },
      method: 'DELETE',
      url: '/users/me'
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ data: { message: 'Compte supprimé.' }, success: true });
    expect(mockDb.delete).toHaveBeenCalledWith(users);
    expect(userDelete.where).toHaveBeenCalledTimes(1);
  });

  test('returns 404 when the account to delete no longer exists', async () => {
    const userDelete = {
      returning: jest.fn().mockResolvedValue([]),
      where: jest.fn().mockReturnThis()
    };
    mockDb.delete = jest.fn().mockReturnValue(userDelete);
    const token = app.jwt.sign({ sub: validProfile.id });

    const response = await app.inject({
      headers: { authorization: `Bearer ${token}` },
      method: 'DELETE',
      url: '/users/me'
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({
      error: { code: 'USER_NOT_FOUND' },
      success: false
    });
  });

  const preferences = { days: [1, 3], frequency: 2, duration: 40, five_k: 1800, ten_k: null };
  function preferencesRequest(method, payload) {
    return app.inject({
      method,
      url: '/users/me/running-preferences',
      payload,
      headers: { authorization: `Bearer ${app.jwt.sign({ sub: validProfile.id })}` }
    });
  }
  test('validates running preferences before updating', async () => {
    expect((await preferencesRequest('PUT', { ...preferences, frequency: 3 })).statusCode).toBe(
      400
    );
    expect(mockDb.update).not.toHaveBeenCalled();
  });
  test.each([true, false])(
    'stores normalized preferences on the authenticated account',
    async (exists) => {
      const update = {
        set: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        returning: jest.fn().mockResolvedValue(exists ? [{ id: validProfile.id }] : [])
      };
      mockDb.update.mockReturnValue(update);
      const response = await preferencesRequest('PUT', preferences);
      expect(response.statusCode).toBe(exists ? 200 : 404);
      expect(update.set).toHaveBeenCalledWith({ runningPreferences: preferences });
      if (exists) expect(response.json().data.program).toHaveLength(2);
    }
  );
  test.each([
    { records: [] },
    { records: [{ preferences: null }] },
    { records: [{ preferences }] }
  ])('reads preferences with a private cache policy', async ({ records }) => {
    mockDb.select.mockReturnValue({
      from: () => ({ where: () => ({ limit: async () => records }) })
    });
    const response = await preferencesRequest('GET');
    expect(response.statusCode).toBe(records.length ? 200 : 404);
    if (records.length) {
      expect(response.headers['cache-control']).toBe('private, no-store');
      expect(response.json().data.preferences).toEqual(records[0].preferences);
      expect(response.json().data.program).toHaveLength(records[0].preferences ? 2 : 0);
    }
  });
});
