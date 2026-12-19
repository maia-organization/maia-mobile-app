const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { eq } = require('drizzle-orm');
const sharp = require('sharp');
const { buildApp } = require('../src/app');
const { db, pool } = require('../src/db');
const { communityPosts, users } = require('../src/db/schema');

async function run() {
  const app = buildApp({ logger: false });
  const createdUsers = [];
  const request = async (method, url, token, payload, status = 200) => {
    const response = await app.inject({
      method,
      url,
      headers: token ? { authorization: `Bearer ${token}` } : {},
      payload
    });
    assert.equal(response.statusCode, status, response.body);
    return response.json().data;
  };
  const register = async () => {
    const data = await request(
      'POST',
      '/auth/register',
      null,
      {
        email: `post-photos-smoke-${randomUUID()}@example.com`,
        password: `Aa1!${randomUUID()}`,
        name: 'Test photos publication',
        cycle_length: 28,
        cycle_start_date: '2026-10-01',
        goal: 'regularite',
        level: 'debutante'
      },
      201
    );
    createdUsers.push(data.user.id);
    return data;
  };
  const jpeg = async (background) =>
    (
      await sharp({ create: { width: 400, height: 300, channels: 3, background } })
        .jpeg()
        .toBuffer()
    ).toString('base64');
  try {
    const author = await register();
    const viewer = await register();
    const photos = [await jpeg('red'), await jpeg('blue')];
    const publish = (visibility) =>
      request(
        'POST',
        '/community/posts',
        author.token,
        { message: 'Test', visibility, photos },
        201
      );
    const { post: privatePost } = await publish('private');
    const { post: publicPost } = await publish('public');
    const feed = async (token, id) =>
      (await request('GET', '/community/feed', token)).posts.find((post) => post.id === id);
    assert.equal(await feed(viewer.token, privatePost.id), undefined);
    assert.equal((await feed(author.token, privatePost.id)).photos.length, 2);
    const visiblePost = await feed(viewer.token, publicPost.id);
    assert.equal(visiblePost.is_owner, false);
    assert.deepEqual(visiblePost.photos, publicPost.photos);
    const path = `/community/posts/${publicPost.id}/photos/${publicPost.photos[0].id}`;
    await request('DELETE', path, viewer.token, undefined, 404);
    assert.equal((await feed(viewer.token, publicPost.id)).photos.length, 2);
    await request(
      'POST',
      '/moderation/reports',
      viewer.token,
      { post_id: publicPost.id, reason: 'Contenu inapproprié' },
      201
    );
    await request(
      'POST',
      '/moderation/reports',
      viewer.token,
      { post_id: privatePost.id, reason: 'Contenu inapproprié' },
      404
    );
    await request('DELETE', path, author.token);
    await request('DELETE', path, author.token);
    assert.deepEqual((await feed(viewer.token, publicPost.id)).photos, [publicPost.photos[1]]);
    const { session_id: sessionId } = await request(
      'POST',
      '/sessions/start',
      author.token,
      undefined,
      201
    );
    await request('PUT', `/sessions/${sessionId}/complete`, author.token);
    const { post: runPost } = await request(
      'POST',
      '/community/posts',
      author.token,
      { session_id: sessionId, visibility: 'public', photos },
      201
    );
    assert.equal((await feed(viewer.token, runPost.id)).photos.length, 2);
    await request(
      'POST',
      '/community/posts',
      author.token,
      { session_id: sessionId, visibility: 'public', photos },
      409
    );
    await request('POST', `/moderation/blocks/${viewer.user.id}`, author.token);
    assert.equal(await feed(viewer.token, publicPost.id), undefined);
    assert.equal(await feed(viewer.token, runPost.id), undefined);
    await request('DELETE', '/users/me', author.token);
    assert.equal(
      (
        await db
          .select({ id: communityPosts.id })
          .from(communityPosts)
          .where(eq(communityPosts.userId, author.user.id))
      ).length,
      0
    );
    console.log('Community post photos smoke test passed');
  } finally {
    for (const id of createdUsers) await db.delete(users).where(eq(users.id, id));
    await app.close();
    await pool.end();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
