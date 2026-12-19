const mockDb = {
  delete: jest.fn(),
  select: jest.fn(),
  transaction: jest.fn()
};

jest.mock('../db', () => ({ db: mockDb }));

const { buildApp } = require('../app');

const userId = '892ed587-cd78-46d4-8810-8f85e84c6310';
const settings = {
  cycleNotifications: true,
  preferredTime: 18,
  socialNotifications: false,
  workoutNotifications: true
};
const payload = {
  cycle_notifications: false,
  enabled: true,
  social_notifications: true,
  workout_notifications: false
};

function selectResult(result) {
  return {
    from: () => ({
      where: () => ({ limit: jest.fn().mockResolvedValue(result) })
    })
  };
}

describe('notification routes', () => {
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

  test.each([
    ['GET', '/notifications/social'],
    ['PUT', '/notifications/social/' + userId + '/read']
  ])('requires a JWT for %s %s', async (method, url) => {
    const response = await app.inject({ method, url });
    expect(response.statusCode).toBe(401);
  });

  test('rejects an invalid social notification id before querying PostgreSQL', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/notifications/social/invalid/read',
      headers: { authorization: `Bearer ${app.jwt.sign({ sub: userId })}` }
    });
    expect(response.statusCode).toBe(400);
  });

  test('lists only social notifications returned for the signed-in user and prevents caching', async () => {
    const notifications = [{ id: userId, kind: 'like', unread: true }];
    mockDb.select.mockReturnValueOnce({
      from: jest.fn().mockReturnThis(),
      innerJoin: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      orderBy: async () => notifications
    });
    const response = await app.inject({
      method: 'GET',
      url: '/notifications/social',
      headers: { authorization: `Bearer ${app.jwt.sign({ sub: userId })}` }
    });
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(response.json().data).toEqual({ notifications });
  });

  test('opens the selected post or returns the same 404 for inaccessible and missing notifications', async () => {
    const post = { id: 'post-id', message: 'Ma sortie' };
    const tx = {
      update: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
      from: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      returning: jest
        .fn()
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ post_id: post.id }]),
      select: () => ({
        from: jest.fn().mockReturnThis(),
        innerJoin: jest.fn().mockReturnThis(),
        leftJoin: jest.fn().mockReturnThis(),
        where: async () => [post]
      })
    };
    mockDb.transaction
      .mockImplementationOnce((run) => run(tx))
      .mockImplementationOnce((run) => run(tx));
    const open = () =>
      app.inject({
        method: 'PUT',
        url: `/notifications/social/${userId}/read`,
        headers: { authorization: `Bearer ${app.jwt.sign({ sub: userId })}` }
      });
    expect((await open()).statusCode).toBe(404);
    const response = await open();
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(response.json().data).toEqual({ post });
  });

  test('rejects notification settings access without a JWT', async () => {
    const response = await app.inject({ method: 'GET', url: '/notifications/settings' });

    expect(response.statusCode).toBe(401);
  });

  test('returns the saved notification settings', async () => {
    mockDb.select
      .mockReturnValueOnce(selectResult([{ notificationEnabled: true }]))
      .mockReturnValueOnce(selectResult([settings]));
    const token = app.jwt.sign({ sub: userId });

    const response = await app.inject({
      headers: { authorization: `Bearer ${token}` },
      method: 'GET',
      url: '/notifications/settings'
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      data: {
        settings: {
          cycle_notifications: true,
          enabled: true,
          preferred_time: 18,
          social_notifications: false,
          workout_notifications: true
        }
      },
      success: true
    });
  });

  test('validates each notification preference before accessing the database', async () => {
    const token = app.jwt.sign({ sub: userId });
    const response = await app.inject({
      headers: { authorization: `Bearer ${token}` },
      method: 'PUT',
      payload: { ...payload, social_notifications: 'yes' },
      url: '/notifications/settings'
    });

    expect(response.statusCode).toBe(400);
    expect(mockDb.transaction).not.toHaveBeenCalled();
  });

  test.each([-1, 24, 8.5, '8', null])('rejects invalid hour %p', async (preferred_time) => {
    const response = await app.inject({
      headers: { authorization: `Bearer ${app.jwt.sign({ sub: userId })}` },
      method: 'PUT',
      payload: { ...payload, preferred_time },
      url: '/notifications/settings'
    });
    expect(response.statusCode).toBe(400);
    expect(mockDb.transaction).not.toHaveBeenCalled();
  });

  const device = { platform: 'android', token: 'android-device-token', time_zone: 'Europe/Paris' };

  test.each([
    { platform: 'ios' },
    { platform: 'web' },
    { token: null },
    { previous_token: ' ' },
    { time_zone: 'Europe/Fake' },
    { time_zone: null },
    { token: 'ExpoPushToken[abc]' }
  ])('rejects invalid device %p', async (fields) => {
    const response = await app.inject({
      headers: { authorization: `Bearer ${app.jwt.sign({ sub: userId })}` },
      method: 'PUT',
      payload: { ...device, ...fields },
      url: '/notifications/device'
    });
    expect(response.statusCode).toBe(400);
    expect(mockDb.transaction).not.toHaveBeenCalled();
  });

  test('transfers the reservation on device rotation and binds expiry to JWT', async () => {
    const tx = {
      insert: jest.fn().mockReturnThis(),
      values: jest.fn().mockReturnThis(),
      onConflictDoUpdate: jest.fn(),
      delete: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      returning: jest.fn().mockResolvedValue([{ lastSent: '2026-03-01' }])
    };
    mockDb.transaction.mockImplementation((callback) => callback(tx));
    const token = app.jwt.sign({ sub: userId });
    const response = await app.inject({
      headers: { authorization: `Bearer ${token}` },
      method: 'PUT',
      payload: { ...device, previous_token: 'previous-device-token' },
      url: '/notifications/device'
    });
    expect(response.statusCode).toBe(204);
    expect(tx.delete).toHaveBeenCalled();
    expect(tx.values).toHaveBeenCalledWith(
      expect.objectContaining({
        userId,
        token: device.token,
        lastSent: '2026-03-01',
        expiresAt: new Date(app.jwt.decode(token).exp * 1000)
      })
    );
    expect(tx.onConflictDoUpdate.mock.calls[0][0].set).not.toHaveProperty('lastSent');
  });

  test('requires a JWT and a token before removing a device', async () => {
    const call = (headers, token) =>
      app.inject({
        method: 'DELETE',
        headers,
        payload: { token },
        url: '/notifications/device'
      });
    const headers = { authorization: `Bearer ${app.jwt.sign({ sub: userId })}` };
    mockDb.delete.mockReturnValue({ where: jest.fn() });
    expect((await call({}, device.token)).statusCode).toBe(401);
    expect((await call(headers, null)).statusCode).toBe(400);
    expect((await call(headers, device.token)).statusCode).toBe(204);
    expect(mockDb.delete).toHaveBeenCalledTimes(1);
  });

  test('saves the global and category preferences atomically', async () => {
    const transaction = { insert: jest.fn(), update: jest.fn() };
    const userUpdate = {
      returning: jest.fn().mockResolvedValue([{ notificationEnabled: true }]),
      set: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis()
    };
    const settingsInsert = {
      onConflictDoUpdate: jest.fn().mockReturnThis(),
      returning: jest.fn().mockResolvedValue([
        {
          cycleNotifications: false,
          preferredTime: 18,
          socialNotifications: true,
          workoutNotifications: false
        }
      ]),
      values: jest.fn().mockReturnThis()
    };
    transaction.update.mockReturnValue(userUpdate);
    transaction.insert.mockReturnValue(settingsInsert);
    mockDb.transaction.mockImplementation((callback) => callback(transaction));
    const token = app.jwt.sign({ sub: userId });

    const response = await app.inject({
      headers: { authorization: `Bearer ${token}` },
      method: 'PUT',
      payload: { ...payload, preferred_time: 0 },
      url: '/notifications/settings'
    });

    expect(response.statusCode).toBe(200);
    expect(transaction.update).toHaveBeenCalledTimes(1);
    expect(transaction.insert).toHaveBeenCalledTimes(1);
    expect(settingsInsert.onConflictDoUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        set: expect.objectContaining({
          preferredTime: 0,
          cycleNotifications: false,
          socialNotifications: true,
          workoutNotifications: false
        })
      })
    );
    expect(response.json().data.settings).toMatchObject(payload);
  });
});
