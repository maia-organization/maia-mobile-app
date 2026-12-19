const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { eq } = require('drizzle-orm');
const { buildApp } = require('../src/app');
const { db, pool } = require('../src/db');
const { cycles, moodEntries, users } = require('../src/db/schema');

async function run() {
  const app = buildApp();
  const ids = [];
  const today = new Date().toISOString().slice(0, 10);
  const start = new Date(Date.parse(today) - 6 * 86400000).toISOString().slice(0, 10);
  try {
    await app.ready();
    for (let index = 0; index < 2; index += 1) {
      const [user] = await db
        .insert(users)
        .values({
          email: `cycle-${randomUUID()}@example.com`,
          name: 'Cycle test',
          passwordHash: 'test-only',
          birthdate: '1998-01-01',
          weight: 60,
          height: 165,
          level: 'debutante',
          goal: 'regularite',
          cycleStartDate: start,
          cycleLength: 28
        })
        .returning({ id: users.id });
      ids.push(user.id);
      await db.insert(cycles).values({ userId: user.id, cycleStartDate: start, cycleLength: 28 });
    }
    const request = (method, url, payload, user = 0) =>
      app.inject({
        method,
        url,
        payload,
        headers: { authorization: `Bearer ${app.jwt.sign({ sub: ids[user] })}` }
      });
    const ok = (response, status = 200) => {
      assert.equal(response.statusCode, status, response.body);
      return response.json().data;
    };
    assert.deepEqual(ok(await request('GET', '/cycle/context')), {
      consent: false,
      period_length: null,
      regularity: null,
      entries: []
    });
    assert.equal(ok(await request('GET', '/workouts/today')).phase, 'follicular');
    ok(await request('PUT', `/cycle/moods/${today}`, { mood: 5 }), 403);
    ok(
      await request('PUT', '/cycle/context', {
        consent: true,
        period_length: 8,
        regularity: 'irregular'
      })
    );
    const view = ok(await request('GET', '/cycle/view'));
    assert.equal(view.current_phase, 'menstrual');
    assert.equal(view.projection_uncertainty, 'higher');
    assert.equal(ok(await request('GET', '/workouts/today')).phase, 'menstrual');
    const [consent] = await db
      .select({ date: users.cycleConsentAt, version: users.cycleConsentVersion })
      .from(users)
      .where(eq(users.id, ids[0]));
    assert.ok(consent.date instanceof Date);
    assert.equal(consent.version, 1);
    ok(await request('PUT', `/cycle/moods/${today}`, { mood: 2 }));
    ok(await request('PUT', `/cycle/moods/${today}`, { mood: 4 }));
    ok(await request('PUT', `/cycle/moods/${start}`, { mood: 3 }));
    assert.deepEqual(ok(await request('GET', '/cycle/context')).entries, [
      { date: today, mood: 4 },
      { date: start, mood: 3 }
    ]);
    ok(await request('PUT', '/cycle/context', { consent: true }, 1));
    assert.deepEqual(ok(await request('GET', '/cycle/context', undefined, 1)).entries, []);
    ok(await request('DELETE', `/cycle/moods/${today}`, undefined, 1));
    assert.equal(ok(await request('GET', '/cycle/context')).entries.length, 2);
    ok(await request('DELETE', `/cycle/moods/${today}`));
    assert.deepEqual(ok(await request('GET', '/cycle/context')).entries, [
      { date: start, mood: 3 }
    ]);
    ok(await request('PUT', '/cycle/context', { consent: false }));
    assert.deepEqual(ok(await request('GET', '/cycle/context')), {
      consent: false,
      period_length: null,
      regularity: null,
      entries: []
    });
    assert.equal(ok(await request('GET', '/workouts/today')).phase, 'follicular');
    assert.deepEqual(await db.select().from(moodEntries).where(eq(moodEntries.userId, ids[0])), []);
    ok(await request('PUT', `/cycle/moods/${today}`, { mood: 5 }), 403);
    ok(await request('PUT', '/cycle/context', { period_length: 6, regularity: 'regular' }), 403);
    ok(await request('PUT', `/cycle/moods/${today}`, { mood: 5 }, 1));
    await db.delete(users).where(eq(users.id, ids[1]));
    assert.deepEqual(await db.select().from(moodEntries).where(eq(moodEntries.userId, ids[1])), []);
    console.log(
      'Cycle journal PostgreSQL smoke passed: consent, projections, recommendations, mood upsert, isolation, removal and account cascade.'
    );
  } finally {
    for (const id of ids) await db.delete(users).where(eq(users.id, id));
    await app.close();
    await pool.end();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
