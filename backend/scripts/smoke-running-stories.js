const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { eq } = require('drizzle-orm');
const { buildApp } = require('../src/app');
const { db, pool } = require('../src/db');
const {
  users,
  sessions,
  sessionFeedback,
  privacySettings,
  communityPosts
} = require('../src/db/schema');
async function run() {
  const app = buildApp();
  const ids = [];
  const base = {
    passwordHash: 'test-only',
    name: 'Running stories',
    birthdate: '1998-01-01',
    weight: 60,
    height: 165,
    level: 'debutante',
    goal: 'regularite',
    cycleStartDate: '2026-12-01',
    cycleLength: 28
  };
  try {
    await app.ready();
    for (let i = 0; i < 2; i++) {
      const [user] = await db
        .insert(users)
        .values({ ...base, email: `running-${randomUUID()}@example.com` })
        .returning({ id: users.id });
      ids.push(user.id);
    }
    await db.insert(privacySettings).values(
      ids.map((userId) => ({
        userId,
        profileVisibility: 'public',
        defaultRunVisibility: 'private',
        showStats: true,
        showCycle: false
      }))
    );
    const request = async (method, url, payload, user = 0) =>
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
    const preferences = { days: [1, 3, 6], frequency: 2, duration: 50, five_k: 1500, ten_k: null };
    ok(
      await request('PUT', '/users/me/running-preferences', { ...preferences, frequency: 4 }),
      400
    );
    assert.equal(
      ok(await request('PUT', '/users/me/running-preferences', preferences)).program.length,
      2
    );
    assert.deepEqual(
      ok(await request('GET', '/users/me/running-preferences')).preferences,
      preferences
    );
    const workout = ok(await request('GET', '/workouts/today'));
    assert.ok(workout.duration >= 40);
    assert.equal(workout.reference_pace, 5);
    const planning = ok(await request('GET', '/planning?week_start=2099-01-05'));
    assert.equal(planning.suggested_dates.length, 2);
    ok(await request('POST', '/sessions/start', { pre_feedback: { fatigue: 6 } }), 400);
    const sessionId = ok(
      await request('POST', '/sessions/start', {
        pre_feedback: { fatigue: 5 },
        accept_adaptation: true
      }),
      201
    ).session_id;
    const coords = [
      { lat: 48.85, lng: 2.35, timestamp: '2026-12-19T10:00:00Z' },
      { lat: 48.851, lng: 2.351, timestamp: '2026-12-19T10:01:00Z' },
      { lat: 48.88, lng: 2.39, timestamp: '2026-12-19T10:05:00Z', paused: true },
      { lat: 48.881, lng: 2.391, timestamp: '2026-12-19T10:06:00Z' }
    ];
    ok(await request('POST', '/sessions/stop', { session_id: sessionId, coordinates: coords }));
    const [stored] = await db.select().from(sessions).where(eq(sessions.id, sessionId));
    assert.deepEqual(stored.preFeedback, { fatigue: 5 });
    assert.equal(stored.preAdapted, true);
    assert.ok(stored.distance < 1);
    ok(await request('PUT', `/sessions/${sessionId}/complete`));
    ok(await request('PUT', `/sessions/${sessionId}/feedback`, { energy: 4 }));
    const [after] = await db
      .select()
      .from(sessionFeedback)
      .where(eq(sessionFeedback.sessionId, sessionId));
    assert.equal(after.energy, 4);
    const route = ok(await request('GET', `/sessions/${sessionId}/route`));
    assert.equal(route.coordinates.length, 4);
    assert.equal(route.coordinates[2].paused, true);
    ok(await request('GET', `/sessions/${sessionId}/route`, undefined, 1), 404);
    ok(await request('DELETE', `/sessions/${sessionId}/route`, undefined, 1), 404);
    ok(
      await request('POST', '/community/posts', {
        session_id: sessionId,
        visibility: 'private',
        include_route: true
      }),
      201
    );
    assert.equal(
      ok(await request('GET', '/community/feed')).posts.find(
        (post) => post.session_id === sessionId
      ).route.length,
      4
    );
    assert.ok(
      !ok(await request('GET', '/community/feed', undefined, 1)).posts.some(
        (post) => post.session_id === sessionId
      )
    );
    const [publicSession] = await db
      .insert(sessions)
      .values({ userId: ids[0], startTime: new Date(), status: 'completed', route: coords })
      .returning({ id: sessions.id });
    ok(
      await request('POST', '/community/posts', {
        session_id: publicSession.id,
        visibility: 'public'
      }),
      201
    );
    assert.equal(
      ok(await request('GET', '/community/feed', undefined, 1)).posts.find(
        (post) => post.session_id === publicSession.id
      ).route,
      null
    );
    await db
      .update(communityPosts)
      .set({ includeRoute: true })
      .where(eq(communityPosts.sessionId, publicSession.id));
    assert.equal(
      ok(await request('GET', '/community/feed', undefined, 1)).posts.find(
        (post) => post.session_id === publicSession.id
      ).route.length,
      4
    );
    const removed = await request('DELETE', `/sessions/${sessionId}/route`);
    assert.equal(removed.statusCode, 204);
    assert.deepEqual(ok(await request('GET', `/sessions/${sessionId}/route`)).coordinates, []);
    assert.equal(
      ok(await request('GET', '/community/feed')).posts.find(
        (post) => post.session_id === sessionId
      ).route,
      null
    );
    console.log(
      'Running stories PostgreSQL smoke passed: preferences, program, pre/post feedback, paused GPS, access control, sharing, deletion.'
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
