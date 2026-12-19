const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { eq } = require('drizzle-orm');
const sharp = require('sharp');
const { buildApp } = require('../src/app');
const { db, pool } = require('../src/db');
const { users } = require('../src/db/schema');

async function run() {
  const app = buildApp({ logger: false });
  const createdUsers = [];
  const password = `Aa1!${randomUUID()}`;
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
    const email = `photo-smoke-${randomUUID()}@example.com`;
    const data = await request(
      'POST',
      '/auth/register',
      null,
      {
        email,
        password,
        name: 'Test photo',
        cycle_length: 28,
        cycle_start_date: '2026-10-01',
        goal: 'regularite',
        level: 'debutante'
      },
      201
    );
    createdUsers.push(data.user.id);
    return { ...data, email };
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
    const first = await request('PUT', '/users/me/photo', author.token, {
      photo: await jpeg('red')
    });
    const replacement = await request('PUT', '/users/me/photo', author.token, {
      photo: await jpeg('blue')
    });
    const photo = replacement.user.profilePhoto;
    assert.notEqual(photo, first.user.profilePhoto);
    const login = await request('POST', '/auth/login', null, { email: author.email, password });
    assert.equal((await request('GET', '/users/me', login.token)).user.profilePhoto, photo);
    const { post } = await request(
      'POST',
      '/community/posts',
      author.token,
      { visibility: 'public', message: 'Test photo' },
      201
    );
    const feedPhoto = async (token) =>
      (await request('GET', '/community/feed', token)).posts.find(({ id }) => id === post.id)
        ?.author_photo;
    const directoryPhoto = async () =>
      (await request('GET', '/messages/members', viewer.token)).members.find(
        ({ id }) => id === author.user.id
      ).profilePhoto;
    const visibility = (profile_visibility) =>
      request('PUT', '/privacy/settings', author.token, {
        profile_visibility,
        default_run_visibility: 'private',
        show_cycle: false,
        show_stats: false
      });
    assert.equal(await feedPhoto(author.token), photo);
    assert.equal(await feedPhoto(viewer.token), null);
    assert.equal(await directoryPhoto(), null);
    await visibility('public');
    assert.equal(await feedPhoto(viewer.token), photo);
    assert.equal(await directoryPhoto(), photo);
    await visibility('followers');
    assert.equal(await feedPhoto(viewer.token), null);
    await request('POST', `/follows/${author.user.id}`, viewer.token);
    assert.equal(await feedPhoto(viewer.token), photo);
    await visibility('private');
    assert.equal(await feedPhoto(viewer.token), null);
    assert.equal(await directoryPhoto(), null);
    await visibility('public');
    await request('PUT', '/users/me/photo', author.token, { photo: null });
    assert.equal(await directoryPhoto(), null);
    await request('PUT', '/users/me/photo', author.token, { photo: await jpeg('green') });
    assert.ok(await directoryPhoto());
    await request('POST', `/moderation/blocks/${viewer.user.id}`, author.token);
    assert.equal(await directoryPhoto(), null);
    assert.equal(await feedPhoto(viewer.token), undefined);
    await request('DELETE', '/users/me', author.token);
    assert.equal(
      (await db.select({ id: users.id }).from(users).where(eq(users.id, author.user.id))).length,
      0
    );
    console.log('Profile photo smoke test passed');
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
