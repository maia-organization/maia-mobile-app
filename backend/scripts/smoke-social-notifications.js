const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');
const { eq } = require('drizzle-orm');
const { buildApp } = require('../src/app');
const { db, pool } = require('../src/db');
const { blockedUsers, communityPosts, socialNotifications, users } = require('../src/db/schema');
const push = require('../src/services/reminderPush');
const { sendSocialPush } = require('../src/services/socialNotifications');

const deliveries = [];
push.pushEnabled = () => true;
push.sendReminder = async (device, message) => {
  deliveries.push({ token: device.token, ...message });
  if (deliveries.length === 2) throw new Error('Simulated outage');
  return true;
};

async function waitForPush(count) {
  for (let i = 0; i < 100 && deliveries.length < count; i++) await delay(20);
  assert.equal(deliveries.length, count);
}

async function run() {
  assert.ok(
    ['/maia_e2e', '/maia_e2e_social'].includes(new URL(process.env.DATABASE_URL).pathname) ||
      (process.env.CI === 'true' && process.env.NODE_ENV === 'test'),
    'Use an isolated test database'
  );
  const app = buildApp({ logger: false });
  const accounts = [];
  const settings = {
    enabled: true,
    workout_notifications: false,
    cycle_notifications: false,
    social_notifications: true
  };
  const request = async (account, method, url, payload, expected = 200) => {
    const response = await app.inject({
      method,
      url,
      payload,
      headers: { authorization: `Bearer ${account.jwt}` }
    });
    assert.equal(response.statusCode, expected, response.body);
    return expected === 204 ? undefined : response.json().data;
  };
  try {
    await app.ready();
    for (const name of ['Lina', 'Eva']) {
      const [user] = await db
        .insert(users)
        .values({
          email: `social-${randomUUID()}@example.invalid`,
          name,
          passwordHash: 'test-only',
          birthdate: '1998-01-01',
          weight: 60,
          height: 165,
          level: 'debutante',
          goal: 'regularite',
          cycleStartDate: '2025-01-01',
          cycleLength: 28
        })
        .returning({ id: users.id });
      const account = { ...user, jwt: app.jwt.sign({ sub: user.id }), token: randomUUID() };
      accounts.push(account);
      await request(account, 'PUT', '/notifications/settings', settings);
      await request(
        account,
        'PUT',
        '/notifications/device',
        {
          platform: 'android',
          token: account.token,
          time_zone: 'UTC'
        },
        204
      );
    }
    const [owner, actor] = accounts;
    const { post } = await request(
      owner,
      'POST',
      '/community/posts',
      { message: 'Ma sortie', visibility: 'public' },
      201
    );
    const likes = `/community/posts/${post.id}/likes`;
    const comment = (account) =>
      request(account, 'POST', `/community/posts/${post.id}/comments`, { message: 'Bravo !' }, 201);
    const inbox = async (account) =>
      (await request(account, 'GET', '/notifications/social')).notifications;
    const open = (account, id, status) =>
      request(account, 'PUT', `/notifications/social/${id}/read`, undefined, status);
    await request(owner, 'POST', likes);
    await comment(owner);
    assert.deepEqual(await inbox(owner), []);
    await Promise.all([request(actor, 'POST', likes), request(actor, 'POST', likes)]);
    await request(actor, 'POST', likes);
    await waitForPush(1);
    const notifications = await inbox(owner);
    assert.equal(notifications.length, 1);
    const [like] = notifications;
    assert.equal(like.kind, 'like');
    assert.equal(like.actor_name, 'Eva');
    assert.deepEqual(deliveries[0], {
      token: owner.token,
      title: 'Maïa',
      body: 'Tu as une nouvelle notification dans la communauté.',
      data: { screen: 'CommunityPost', notificationId: like.id }
    });
    assert.deepEqual(await inbox(actor), []);
    await open(actor, like.id, 404);
    assert.equal((await inbox(owner))[0].unread, true);
    assert.equal((await open(owner, like.id)).post.id, post.id);
    await open(owner, like.id);
    assert.equal((await inbox(owner))[0].unread, false);
    await comment(actor);
    await waitForPush(2);
    await request(actor, 'DELETE', likes);
    await open(owner, like.id, 404);
    const [reaction] = await inbox(owner);
    assert.equal(reaction.kind, 'comment');
    for (const disabled of [{ enabled: false }, { social_notifications: false }]) {
      await request(owner, 'PUT', '/notifications/settings', { ...settings, ...disabled });
      await comment(actor);
      await sendSocialPush(reaction.id);
      assert.equal((await inbox(owner)).length, 1);
      assert.equal(deliveries.length, 2);
    }
    await request(owner, 'PUT', '/notifications/settings', settings);
    await db.insert(blockedUsers).values({ blockerId: actor.id, blockedId: owner.id });
    await request(actor, 'POST', likes, undefined, 404);
    assert.deepEqual(await inbox(owner), []);
    await open(owner, reaction.id, 404);
    await sendSocialPush(reaction.id);
    assert.equal(deliveries.length, 2);
    await db.delete(communityPosts).where(eq(communityPosts.id, post.id));
    assert.deepEqual(
      await db.select().from(socialNotifications).where(eq(socialNotifications.postId, post.id)),
      []
    );
    console.log('Social notifications PostgreSQL smoke passed.');
  } finally {
    for (const { id } of accounts) await db.delete(users).where(eq(users.id, id));
    await app.close();
    await pool.end();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
