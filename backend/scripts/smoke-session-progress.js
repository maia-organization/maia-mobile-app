const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { eq } = require('drizzle-orm');
const { buildApp } = require('../src/app');
const { db, pool } = require('../src/db');
const {
  users,
  sessions,
  sessionFeedback,
  communityPosts,
  postLikes,
  postComments,
  weeklyGoals
} = require('../src/db/schema');

async function run() {
  assert.ok(
    new URL(process.env.DATABASE_URL).pathname === '/maia_e2e' ||
      (process.env.CI === 'true' && process.env.NODE_ENV === 'test'),
    'Use the isolated maia_e2e database or the dedicated CI test database'
  );
  const app = buildApp({ logger: false });
  const accounts = [];
  const request = async (method, url, token, status = 200) => {
    const response = await app.inject({
      method,
      url,
      headers: token ? { authorization: `Bearer ${token}` } : {}
    });
    assert.equal(response.statusCode, status, response.body);
    return response.json().data;
  };
  try {
    await app.ready();
    for (let i = 0; i < 2; i++) {
      const [user] = await db
        .insert(users)
        .values({
          email: `session-progress-${randomUUID()}@example.invalid`,
          passwordHash: 'unused',
          name: 'Test progrès',
          birthdate: '1995-01-01',
          weight: 60,
          height: 165,
          level: 'debutante',
          goal: 'regularite',
          cycleStartDate: '2026-12-01',
          cycleLength: 28
        })
        .returning({ id: users.id });
      accounts.push({ ...user, token: app.jwt.sign({ sub: user.id }) });
    }
    const [owner, other] = accounts;
    const now = new Date();
    const [first, second, active] = await db
      .insert(sessions)
      .values([
        {
          userId: owner.id,
          startTime: now,
          endTime: now,
          distance: 10,
          duration: 3600,
          averagePace: 6,
          status: 'completed'
        },
        {
          userId: owner.id,
          startTime: now,
          endTime: now,
          distance: 5,
          duration: 1500,
          averagePace: 5,
          status: 'completed'
        },
        { userId: owner.id, startTime: now, status: 'active' }
      ])
      .returning();
    // Records and totals use all history, including sessions beyond the first history page.
    await db.insert(sessions).values(
      Array.from({ length: 51 }, (_, index) => ({
        userId: owner.id,
        startTime: new Date(`2020-01-${String((index % 28) + 1).padStart(2, '0')}T10:00:00Z`),
        endTime: new Date('2020-01-31T12:00:00Z'),
        distance: index === 50 ? 42 : 1,
        duration: index === 50 ? 15000 : 400,
        averagePace: index === 50 ? 5.952 : 6.667,
        status: 'completed'
      }))
    );
    await db.insert(sessionFeedback).values({ sessionId: first.id, energy: 4, fatigue: 2 });
    const [post] = await db
      .insert(communityPosts)
      .values({
        userId: owner.id,
        sessionId: first.id,
        message: 'Test',
        photos: [{ id: randomUUID(), data_url: 'data:image/jpeg;base64,test' }]
      })
      .returning();
    await db.insert(postLikes).values({ postId: post.id, userId: other.id });
    await db.insert(postComments).values({ postId: post.id, userId: other.id, message: 'Bravo' });
    await db
      .insert(weeklyGoals)
      .values({ userId: owner.id, targetType: 'distance', targetValue: 20 });
    await request('DELETE', `/sessions/${first.id}`, null, 401);
    await request('DELETE', `/sessions/${first.id}`, other.token, 404);
    await request('GET', `/sessions/${first.id}`, other.token, 404);
    await request('DELETE', `/sessions/${active.id}`, owner.token, 404);
    const detail = await request('GET', `/sessions/${first.id}`, owner.token);
    assert.equal(detail.session.feedback.energy, 4);
    const before = await request('GET', '/stats/progress?period=week', owner.token);
    assert.equal(before.records.longest_distance.value, 42);
    assert.equal(before.current.total_distance, 15);
    assert.equal(before.current.total_sessions, 2);
    const goalBefore = await request('GET', '/goals/weekly', owner.token);
    assert.equal(goalBefore.goal.current_value, 15);
    await request('DELETE', `/sessions/${first.id}`, owner.token);
    await request('DELETE', `/sessions/${first.id}`, owner.token, 404);
    await request('GET', `/sessions/${first.id}`, owner.token, 404);
    for (const [table, column, value] of [
      [sessionFeedback, sessionFeedback.sessionId, first.id],
      [communityPosts, communityPosts.id, post.id],
      [postLikes, postLikes.postId, post.id],
      [postComments, postComments.postId, post.id]
    ])
      assert.equal((await db.select().from(table).where(eq(column, value))).length, 0);
    const after = await request('GET', '/stats/progress?period=week', owner.token);
    assert.equal(after.current.total_distance, 5);
    assert.equal(after.records.longest_duration.value, 15000);
    assert.equal(after.records.fastest_average_pace.session_id, second.id);
    const goalAfter = await request('GET', '/goals/weekly', owner.token);
    assert.equal(goalAfter.goal.current_value, 5);
    assert.equal(goalAfter.goal.target_value, 20);
    const totals = await request('GET', '/stats/me', owner.token);
    assert.equal(totals.total_sessions, 52);
    assert.equal(totals.total_distance, 97);
    const history = await request('GET', '/sessions', owner.token);
    assert.equal(
      history.sessions.some((row) => row.id === first.id),
      false
    );
    await request('DELETE', `/sessions/${before.records.longest_distance.session_id}`, owner.token);
    const recordsAfterDeletion = await request('GET', '/stats/progress', owner.token);
    assert.equal(recordsAfterDeletion.records.longest_distance.value, 5);
    assert.equal(recordsAfterDeletion.records.longest_duration.value, 1500);
    const empty = await request('GET', '/stats/progress', other.token);
    assert.equal(empty.current.total_sessions, 0);
    assert.equal(empty.records.longest_distance, null);
    console.log(
      'Session ownership, cascade deletion, full-history records and goal/stat recalculation passed'
    );
  } finally {
    for (const account of accounts) await db.delete(users).where(eq(users.id, account.id));
    await app.close();
    await pool.end();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
