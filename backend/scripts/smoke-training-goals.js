const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { eq } = require('drizzle-orm');
const { buildApp } = require('../src/app');
const { db, pool } = require('../src/db');
const { users, sessions } = require('../src/db/schema');

async function run() {
  assert.ok(
    new URL(process.env.DATABASE_URL).pathname === '/maia_e2e' ||
      (process.env.CI === 'true' && process.env.NODE_ENV === 'test'),
    'Use an isolated test database'
  );
  const app = buildApp({ logger: false });
  const accounts = [];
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
  try {
    await app.ready();
    for (let i = 0; i < 2; i++) {
      const [user] = await db
        .insert(users)
        .values({
          email: `training-goals-${randomUUID()}@example.invalid`,
          passwordHash: 'unused',
          name: 'Test préparation',
          birthdate: '1995-01-01',
          weight: 60,
          height: 165,
          level: 'debutante',
          goal: 'regularite',
          cycleStartDate: new Date().toISOString().slice(0, 10),
          cycleLength: 28
        })
        .returning();
      accounts.push({ ...user, token: app.jwt.sign({ sub: user.id }) });
    }
    const [owner, other] = accounts;
    await request('GET', '/goals/race', null, undefined, 401);
    await request('PUT', '/goals/race', owner.token, { name: 'invalid' }, 400);
    const raceDate = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
    const payload = {
      name: 'Objectif 10 km',
      distance: 10,
      race_date: raceDate,
      target_time: null,
      available_days: [2, 4, 7]
    };
    await request('PUT', '/goals/weekly', owner.token, {
      target_type: 'sessions',
      target_value: 3,
      reminder_enabled: false
    });
    const created = await request('PUT', '/goals/race', owner.token, payload);
    assert.equal(created.goal.name, payload.name);
    assert.equal(created.goal.plan.estimate_seconds, null);
    assert.ok(created.goal.plan.workouts.length > 0);
    assert.equal((await request('GET', '/goals/race', other.token)).goal, null);
    await request('DELETE', '/goals/race', other.token);
    assert.equal((await request('GET', '/goals/race', owner.token)).goal.name, payload.name);
    const updated = await request('PUT', '/goals/race', owner.token, {
      ...payload,
      available_days: [1],
      target_time: 3600
    });
    assert.equal(updated.goal.target_time, 3600);
    assert.ok(
      updated.goal.plan.workouts.every((workout) => new Date(workout.date).getUTCDay() === 1)
    );
    const workout = await request('GET', '/workouts/today', owner.token);
    const started = await request('POST', '/sessions/start', owner.token, undefined, 201);
    assert.deepEqual(started.steps, workout.steps);
    await request('POST', '/sessions/start', owner.token, undefined, 400);
    // Give the session sufficient wall time without a slow integration test.
    await db
      .update(sessions)
      .set({ startTime: new Date(Date.now() - 120000) })
      .where(eq(sessions.id, started.session_id));
    const results = [
      { duration: 60, distance: 0, completed: true },
      { duration: 30, distance: 0, completed: false }
    ];
    await request(
      'POST',
      '/sessions/stop',
      other.token,
      { session_id: started.session_id, coordinates: [], step_results: results },
      404
    );
    await request(
      'POST',
      '/sessions/stop',
      owner.token,
      {
        session_id: started.session_id,
        coordinates: [],
        step_results: [{ duration: 9999, distance: 0, completed: true }]
      },
      400
    );
    const stopped = await request('POST', '/sessions/stop', owner.token, {
      session_id: started.session_id,
      coordinates: [],
      step_results: results
    });
    assert.deepEqual(stopped.session.step_results, results);
    assert.equal(stopped.session.duration, 90);
    assert.deepEqual(
      (await request('GET', `/sessions/${started.session_id}`, owner.token)).session.step_results,
      results
    );
    assert.equal(stopped.session.status, 'pending');
    assert.ok(
      (await request('GET', '/sessions', owner.token)).sessions.every(
        (session) => session.id !== started.session_id
      )
    );
    const saved = await request('PUT', `/sessions/${started.session_id}/complete`, owner.token);
    assert.equal(saved.session.status, 'completed');
    assert.deepEqual(saved.session.step_results, results);
    assert.deepEqual(
      (await request('GET', '/sessions', owner.token)).sessions[0].steps,
      started.steps
    );
    await request('GET', `/sessions/${started.session_id}`, other.token, undefined, 404);
    await db.insert(sessions).values(
      Array.from({ length: 3 }, (_, index) => ({
        userId: owner.id,
        startTime: new Date(Date.now() - (index + 1) * 86400000),
        endTime: new Date(),
        distance: 10,
        duration: 3600,
        averagePace: 6,
        status: 'completed'
      }))
    );
    assert.equal(
      (await request('GET', '/goals/race', owner.token)).goal.plan.estimate_seconds,
      3600
    );
    await request('DELETE', '/goals/race', owner.token);
    assert.equal((await request('GET', '/goals/race', owner.token)).goal, null);
    assert.equal((await request('GET', '/goals/weekly', owner.token)).goal.target_value, 3);
    console.log(
      'Training goals integration passed: persistence, ownership, step validation, plan, estimate and weekly goal coexistence.'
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
