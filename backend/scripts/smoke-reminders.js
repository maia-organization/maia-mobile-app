const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { eq } = require('drizzle-orm');
const { buildApp } = require('../src/app');
const { db, pool } = require('../src/db');
const { pushDevices, users } = require('../src/db/schema');

// Exercise PostgreSQL and the real worker without sending notifications to a provider.
const transport = require('../src/services/reminderPush');
const deliveries = [];
transport.pushEnabled = () => true;
transport.sendReminder = async (device, message) => {
  deliveries.push({ token: device.token, ...message });
  return true;
};
const recommendations = require('../src/services/todayRecommendation');
const originalRecommendation = recommendations.getTodayRecommendation;
let beforeClaim;
recommendations.getTodayRecommendation = async (...args) => {
  const result = await originalRecommendation(...args);
  await beforeClaim?.();
  return result;
};
const { runReminders } = require('../src/services/reminders');

async function run() {
  assert.ok(
    ['/maia_e2e', '/maia_e2e_notifications'].includes(new URL(process.env.DATABASE_URL).pathname) ||
      (process.env.CI === 'true' && process.env.NODE_ENV === 'test'),
    'Use an isolated test database'
  );
  const app = buildApp({ logger: false });
  const accounts = [];
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const hour = now.getUTCHours();
  const settings = {
    enabled: true,
    preferred_time: hour,
    workout_notifications: true,
    cycle_notifications: true,
    social_notifications: false
  };
  const request = async (method, url, account, payload, expected = 200) => {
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
    for (let i = 0; i < 2; i++) {
      const [user] = await db
        .insert(users)
        .values({
          email: `reminders-${randomUUID()}@example.invalid`,
          name: 'Test rappels',
          passwordHash: 'test-only',
          birthdate: '1998-01-01',
          weight: 60,
          height: 165,
          level: 'debutante',
          goal: 'regularite',
          cycleStartDate: today,
          cycleLength: 28
        })
        .returning({ id: users.id });
      const account = { ...user, jwt: app.jwt.sign({ sub: user.id }), token: randomUUID() };
      accounts.push(account);
      await request('PUT', '/notifications/settings', account, {
        ...settings,
        cycle_notifications: i === 0
      });
      await request(
        'PUT',
        '/notifications/device',
        account,
        {
          platform: 'android',
          token: account.token,
          time_zone: 'UTC'
        },
        204
      );
    }
    const [owner, other] = accounts;
    await request(
      'POST',
      '/planning',
      owner,
      {
        planned_date: today,
        type: 'gentle',
        title: 'Footing personnalisé',
        duration: 32
      },
      201
    );
    assert.equal(
      (await request('GET', '/notifications/settings', owner)).settings.preferred_time,
      hour
    );
    await Promise.all([runReminders(now), runReminders(now)]);
    assert.equal(deliveries.length, 2);
    const combined = deliveries.find(({ token }) => token === owner.token);
    assert.match(combined.body, /Footing personnalisé · 32 min/);
    assert.match(combined.body, /repos/);
    assert.equal(combined.data.screen, 'CycleEducation');
    const workout = deliveries.find(({ token }) => token === other.token);
    const recommended = await request('GET', '/workouts/today', other);
    assert.ok(workout.body.includes(recommended.title));
    assert.equal(workout.data.screen, 'WorkoutToday');
    await runReminders(now);
    assert.equal(deliveries.length, 2);

    const rotated = randomUUID();
    await request(
      'PUT',
      '/notifications/device',
      owner,
      {
        platform: 'android',
        token: rotated,
        previous_token: owner.token,
        time_zone: 'UTC'
      },
      204
    );
    await runReminders(now);
    assert.equal(deliveries.length, 2);
    await request('DELETE', '/notifications/device', other, { token: rotated }, 204);
    assert.equal(
      (await db.select().from(pushDevices).where(eq(pushDevices.token, rotated))).length,
      1
    );
    await request('PUT', '/notifications/settings', owner, { ...settings, enabled: false });
    const tomorrow = new Date(now.getTime() + 86400000);
    // Change a category after the worker reads the account but before its atomic claim.
    beforeClaim = () =>
      request('PUT', '/notifications/settings', other, {
        ...settings,
        workout_notifications: false
      });
    await runReminders(tomorrow);
    assert.equal(deliveries.length, 2);
    beforeClaim = null;
    await request('PUT', '/notifications/settings', other, {
      ...settings,
      cycle_notifications: false
    });
    await runReminders(tomorrow);
    assert.equal(deliveries.length, 3);
    assert.equal(deliveries[2].token, other.token);
    await request('DELETE', '/notifications/device', other, { token: other.token }, 204);
    await db.delete(users).where(eq(users.id, owner.id));
    assert.deepEqual(await db.select().from(pushDevices).where(eq(pushDevices.token, rotated)), []);
    assert.deepEqual(
      await db.select().from(pushDevices).where(eq(pushDevices.token, other.token)),
      []
    );
    console.log(
      'Reminder PostgreSQL smoke passed: preferences, due hour, daily workout, cycle advice, concurrency, rotation, disable, logout and account cascade.'
    );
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
