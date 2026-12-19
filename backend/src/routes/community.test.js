const mockDb = {
  transaction: (run) => run(mockDb),
  select: jest.fn(),
  insert: jest.fn(),
  delete: jest.fn(),
  update: jest.fn()
};
jest.mock('../db', () => ({ db: mockDb }));

const sharp = require('sharp');
const { buildApp } = require('../app');

describe('community routes', () => {
  let app;

  beforeAll(async () => {
    app = buildApp({ logger: false });
    await app.ready();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockDb.select.mockReturnValue({
      from: () => ({
        innerJoin: () => ({
          leftJoin: () => ({ where: () => ({ orderBy: jest.fn().mockResolvedValue([]) }) })
        })
      })
    });
  });

  afterAll(async () => {
    await app.close();
  });

  test('requires authentication to view the community feed', async () => {
    const response = await app.inject({ method: 'GET', url: '/community/feed' });

    expect(response.statusCode).toBe(401);
  });

  test('returns an empty feed before any run is shared', async () => {
    const token = app.jwt.sign({ sub: '892ed587-cd78-46d4-8810-8f85e84c6310' });
    const response = await app.inject({
      headers: { authorization: `Bearer ${token}` },
      method: 'GET',
      url: '/community/feed'
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ data: { posts: [] }, success: true });
  });
  test('rejects a text publication without a message or session', async () => {
    const token = app.jwt.sign({ sub: '892ed587-cd78-46d4-8810-8f85e84c6310' });
    const response = await app.inject({
      headers: { authorization: `Bearer ${token}` },
      method: 'POST',
      url: '/community/posts',
      payload: { message: '   ', visibility: 'public' }
    });
    expect(response.statusCode).toBe(400);
    expect(mockDb.insert).not.toHaveBeenCalled();
  });

  test('creates a text publication without looking up a session', async () => {
    const token = app.jwt.sign({ sub: '892ed587-cd78-46d4-8810-8f85e84c6310' });
    const values = jest.fn().mockReturnValue({
      onConflictDoNothing: () => ({ returning: async () => [{ id: 'post-id' }] })
    });
    mockDb.insert.mockReturnValue({ values });
    const response = await app.inject({
      headers: { authorization: `Bearer ${token}` },
      method: 'POST',
      url: '/community/posts',
      payload: { message: ' Bonjour Maïa ', visibility: 'private' }
    });
    expect(response.statusCode).toBe(201);
    expect(mockDb.select).not.toHaveBeenCalled();
    expect(values).toHaveBeenCalledWith({
      message: 'Bonjour Maïa',
      includeRoute: false,
      sessionId: null,
      photos: [],
      userId: '892ed587-cd78-46d4-8810-8f85e84c6310',
      visibility: 'private'
    });
  });
  const postId = '20fd86b5-a5c5-4302-9985-2ac0aabf22df';
  const userId = '892ed587-cd78-46d4-8810-8f85e84c6310';
  const sessionId = 'da410aa0-d3df-4207-9e0a-5e6901178148';

  function request(method, url, payload) {
    return app.inject({
      headers: { authorization: `Bearer ${app.jwt.sign({ sub: userId })}` },
      method,
      url: `/community${url}`,
      payload
    });
  }

  function mockPostLookup(records) {
    mockDb.select.mockReturnValueOnce({
      from: () => ({ where: () => ({ limit: async () => records }) })
    });
  }

  test.each([
    { visibility: 'public', session_id: 'invalid' },
    { visibility: 'public', session_id: sessionId, message: 123 },
    { visibility: 'public', message: 'a'.repeat(501) },
    { visibility: 'unknown', message: 'Bonjour' }
  ])('rejects invalid publication payload %#', async (payload) => {
    expect((await request('POST', '/posts', payload)).statusCode).toBe(400);
  });

  test('rejects a session that is not accessible and completed', async () => {
    mockPostLookup([]);
    const response = await request('POST', '/posts', {
      session_id: sessionId,
      visibility: 'public'
    });
    expect(response.statusCode).toBe(404);
    expect(mockDb.insert).not.toHaveBeenCalled();
  });

  test('creates a linked post and returns conflict for an already published session', async () => {
    mockPostLookup([{ id: sessionId }]);
    mockPostLookup([{ id: sessionId }]);
    const values = jest
      .fn()
      .mockReturnValueOnce({
        onConflictDoNothing: () => ({ returning: async () => [{ id: postId }] })
      })
      .mockReturnValueOnce({ onConflictDoNothing: () => ({ returning: async () => [] }) });
    mockDb.insert.mockReturnValue({ values });
    const input = { session_id: sessionId, visibility: 'public' };
    expect((await request('POST', '/posts', input)).statusCode).toBe(201);
    expect(values).toHaveBeenCalledWith({
      message: null,
      includeRoute: false,
      sessionId,
      photos: [],
      userId,
      visibility: 'public'
    });
    expect((await request('POST', '/posts', input)).statusCode).toBe(409);
  });

  test.each([null, 'invalid', ['abc', 'abc', 'abc', 'abc'], ['a'.repeat(300001)], ['abc']])(
    'rejects invalid photos atomically %#',
    async (photos) => {
      const response = await request('POST', '/posts', {
        visibility: 'public',
        message: 'Bonjour',
        photos
      });
      expect(response.statusCode).toBe(400);
      expect(mockDb.insert).not.toHaveBeenCalled();
    }
  );

  test('validates and resizes JPEG photos before inserting a post', async () => {
    const jpeg = await sharp({
      create: { width: 900, height: 600, channels: 3, background: 'red' }
    })
      .jpeg()
      .withMetadata()
      .toBuffer();
    const values = jest.fn().mockReturnValue({
      onConflictDoNothing: () => ({ returning: async () => [{ id: postId }] })
    });
    mockDb.insert.mockReturnValue({ values });
    const response = await request('POST', '/posts', {
      visibility: 'private',
      message: 'Bonjour',
      photos: [jpeg.toString('base64')]
    });
    expect(response.statusCode).toBe(201);
    const [{ uri, id }] = values.mock.calls[0][0].photos;
    expect(id).toMatch(/^[a-f0-9-]{36}$/);
    const metadata = await sharp(Buffer.from(uri.split(',')[1], 'base64')).metadata();
    expect(metadata.width).toBe(720);
    expect(metadata.height).toBe(480);
    expect(metadata.exif).toBeUndefined();
  });

  test('removing a photo is restricted to its post owner', async () => {
    const returning = jest
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: postId }]);
    mockDb.update.mockReturnValue({ set: () => ({ where: () => ({ returning }) }) });
    const path = `/posts/${postId}/photos/${sessionId}`;
    expect((await request('DELETE', path)).statusCode).toBe(404);
    expect((await request('DELETE', path)).json().data).toEqual({ removed: true });
  });

  test.each([
    ['POST', 'likes'],
    ['DELETE', 'likes'],
    ['GET', 'comments'],
    ['POST', 'comments']
  ])('returns 404 for an inaccessible post: %s %s', async (method, path) => {
    mockPostLookup([]);
    const payload = method === 'POST' && path === 'comments' ? { message: 'Bonjour' } : undefined;
    expect((await request(method, `/posts/${postId}/${path}`, payload)).statusCode).toBe(404);
  });

  test.each([
    ['POST', 'likes'],
    ['DELETE', 'likes'],
    ['GET', 'comments'],
    ['POST', 'comments']
  ])('validates the post ID: %s %s', async (method, path) => {
    const payload = method === 'POST' && path === 'comments' ? { message: 'Bonjour' } : undefined;
    expect((await request(method, `/posts/invalid/${path}`, payload)).statusCode).toBe(400);
  });

  test('returns the visible comments of a post', async () => {
    mockPostLookup([{ id: postId }]);
    const comments = [{ id: 'comment-id', author_name: 'Eva', message: 'Bravo' }];
    mockDb.select.mockReturnValueOnce({
      from: () => ({ innerJoin: () => ({ where: () => ({ orderBy: async () => comments }) }) })
    });
    const response = await request('GET', `/posts/${postId}/comments`);
    expect(response.statusCode).toBe(200);
    expect(response.json().data).toEqual({ comments });
  });

  test('creates a comment on an accessible post', async () => {
    mockPostLookup([{ ownerId: userId }]);
    const comment = { id: 'comment-id' };
    const values = jest.fn().mockReturnValue({ returning: async () => [comment] });
    mockDb.insert.mockReturnValue({ values });
    const response = await request('POST', `/posts/${postId}/comments`, { message: ' Bravo ' });
    expect(response.statusCode).toBe(201);
    expect(values).toHaveBeenCalledWith({ message: 'Bravo', postId, userId });
  });

  test('adds and removes a like for the authenticated user', async () => {
    mockPostLookup([{ id: postId }]);
    mockPostLookup([{ id: postId }]);
    const onConflictDoNothing = jest.fn().mockReturnValue({ returning: async () => [] });
    const values = jest.fn().mockReturnValue({ onConflictDoNothing });
    mockDb.insert.mockReturnValue({ values });
    const where = jest.fn().mockReturnValue({ returning: async () => [] });
    mockDb.delete.mockReturnValue({ where });
    const path = `/posts/${postId}/likes`;
    const like = await request('POST', path);
    expect(like.json().data).toEqual({ liked: true });
    expect(values).toHaveBeenCalledWith({ postId, userId });
    expect(onConflictDoNothing).toHaveBeenCalledTimes(1);
    const unlike = await request('DELETE', path);
    expect(unlike.json().data).toEqual({ liked: false });
    expect(where).toHaveBeenCalledTimes(1);
  });
});
