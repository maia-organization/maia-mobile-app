const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');

const { eq } = require('drizzle-orm');

const { buildApp } = require('../src/app');
const { db, pool } = require('../src/db');
const {
  cycles,
  notificationSettings,
  sessions,
  users,
  workoutRecommendations
} = require('../src/db/schema');

async function run() {
  const app = buildApp();
  const email = `auth-smoke-${Date.now()}@example.com`;
  let createdUserId;
  let otherUserId;

  try {
    const response = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        cycle_length: 28,
        cycle_start_date: new Date().toISOString().slice(0, 10),
        email,
        goal: 'regularite',
        level: 'debutante',
        name: 'Test Maïa',
        password: `Aa1!${randomUUID()}`
      }
    });

    assert.equal(response.statusCode, 201, response.body);
    const { token } = response.json().data;

    const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
    assert.ok(user?.id, 'The registration did not create a user.');
    createdUserId = user.id;

    const [cycle] = await db
      .select({ userId: cycles.userId })
      .from(cycles)
      .where(eq(cycles.userId, user.id));
    assert.equal(cycle?.userId, user.id, 'The registration did not create cycle data.');

    const [settings] = await db
      .select({ userId: notificationSettings.userId })
      .from(notificationSettings)
      .where(eq(notificationSettings.userId, user.id));
    assert.equal(
      settings?.userId,
      user.id,
      'The registration did not create notification settings.'
    );

    const authorization = { authorization: `Bearer ${token}` };
    const profileResponse = await app.inject({
      headers: authorization,
      method: 'GET',
      url: '/users/me'
    });
    assert.equal(profileResponse.statusCode, 200, profileResponse.body);
    assert.equal(profileResponse.json().data.user.id, user.id);

    const profileUpdateResponse = await app.inject({
      headers: authorization,
      method: 'PUT',
      payload: {
        birthdate: '1994-05-12',
        cycle_length: 30,
        cycle_start_date: '2026-09-01',
        goal: 'endurance',
        height: 168,
        level: 'intermediaire',
        weight: 62
      },
      url: '/users/me'
    });
    assert.equal(profileUpdateResponse.statusCode, 200, profileUpdateResponse.body);
    assert.equal(profileUpdateResponse.json().data.user.goal, 'endurance');
    assert.equal(profileUpdateResponse.json().data.user.cycleLength, 30);

    const updatedProfileResponse = await app.inject({
      headers: authorization,
      method: 'GET',
      url: '/users/me'
    });
    assert.equal(updatedProfileResponse.statusCode, 200, updatedProfileResponse.body);
    assert.equal(updatedProfileResponse.json().data.user.weight, 62);
    assert.equal(updatedProfileResponse.json().data.user.level, 'intermediaire');

    const cycleViewResponse = await app.inject({
      headers: authorization,
      method: 'GET',
      url: '/cycle/view'
    });
    assert.equal(cycleViewResponse.statusCode, 200, cycleViewResponse.body);
    assert.ok(cycleViewResponse.json().data.current_phase);

    const cycleUpdateResponse = await app.inject({
      headers: authorization,
      method: 'PUT',
      payload: { cycle_length: 30, cycle_start_date: '2026-09-01' },
      url: '/cycle'
    });
    assert.equal(cycleUpdateResponse.statusCode, 200, cycleUpdateResponse.body);
    assert.equal(cycleUpdateResponse.json().data.cycle_length, 30);

    const workoutResponse = await app.inject({
      headers: authorization,
      method: 'GET',
      url: '/workouts/today'
    });
    assert.equal(workoutResponse.statusCode, 200, workoutResponse.body);
    assert.equal(workoutResponse.json().data.type, 'run');
    assert.ok(workoutResponse.json().data.duration >= 15);
    assert.equal(workoutResponse.json().data.completed, false);

    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    await db.insert(sessions).values({
      distance: 3,
      duration: 1200,
      endTime: new Date(yesterday.getTime() + 1200 * 1000),
      startTime: yesterday,
      status: 'completed',
      userId: user.id
    });
    const workoutAfterPastSessionResponse = await app.inject({
      headers: authorization,
      method: 'GET',
      url: '/workouts/today'
    });
    assert.equal(
      workoutAfterPastSessionResponse.json().data.completed,
      false,
      'A session completed on another day marked the daily workout as completed.'
    );

    const startResults = await Promise.all(
      [0, 1].map(() =>
        app.inject({
          headers: authorization,
          method: 'POST',
          payload: { type: 'run', intensity: 'high' },
          url: '/sessions/start'
        })
      )
    );
    const sessionStartResponse = startResults.find((result) => result.statusCode === 201);
    const duplicateStartResponse = startResults.find((result) => result.statusCode === 400);
    assert.ok(
      sessionStartResponse && duplicateStartResponse,
      'Only one concurrent start should succeed.'
    );
    assert.equal(sessionStartResponse.statusCode, 201, sessionStartResponse.body);
    const sessionId = sessionStartResponse.json().data.session_id;

    assert.equal(duplicateStartResponse.statusCode, 400, duplicateStartResponse.body);
    assert.equal(duplicateStartResponse.json().error.code, 'SESSION_ALREADY_ACTIVE');

    const sessionStopResponse = await app.inject({
      headers: authorization,
      method: 'POST',
      payload: {
        coordinates: [
          { lat: 48.8566, lng: 2.3522, timestamp: '2026-09-11T10:00:00.000Z' },
          { lat: 48.8656, lng: 2.3522, timestamp: '2026-09-11T10:06:00.000Z' }
        ],
        session_id: sessionId
      },
      url: '/sessions/stop'
    });
    assert.equal(sessionStopResponse.statusCode, 200, sessionStopResponse.body);
    assert.equal(sessionStopResponse.json().data.session.status, 'pending');
    assert.ok(sessionStopResponse.json().data.session.distance > 0.9);

    const stoppedSessionCompleteResponse = await app.inject({
      headers: authorization,
      method: 'PUT',
      url: `/sessions/${sessionId}/complete`
    });
    assert.equal(
      stoppedSessionCompleteResponse.statusCode,
      200,
      stoppedSessionCompleteResponse.body
    );
    assert.deepEqual(
      stoppedSessionCompleteResponse.json().data.session,
      { ...sessionStopResponse.json().data.session, status: 'completed' },
      'Validating a stopped session changed its final statistics.'
    );

    const feedbackResponse = await app.inject({
      headers: authorization,
      method: 'PUT',
      payload: { energy: 2, fatigue: 4, motivation: 3, pain: 4 },
      url: `/sessions/${sessionId}/feedback`
    });
    assert.equal(feedbackResponse.statusCode, 200, feedbackResponse.body);
    assert.equal(feedbackResponse.json().data.feedback.pain, 4);

    const repeatedWorkoutResponse = await app.inject({
      headers: authorization,
      method: 'GET',
      url: '/workouts/today'
    });
    assert.deepEqual(repeatedWorkoutResponse.json().data, {
      ...workoutResponse.json().data,
      completed: true,
      encouragement:
        'Ton dernier ressenti invite à la douceur : prendre soin de toi fait partie de ta progression.'
    });

    const recommendations = await db
      .select({ id: workoutRecommendations.id })
      .from(workoutRecommendations)
      .where(eq(workoutRecommendations.userId, user.id));
    assert.equal(recommendations.length, 1);

    const abandonedStart = await app.inject({
      headers: authorization,
      method: 'POST',
      payload: { type: 'run', intensity: 'low' },
      url: '/sessions/start'
    });
    assert.equal(abandonedStart.statusCode, 201, abandonedStart.body);
    const abandonedId = abandonedStart.json().data.session_id;
    const abandonedStop = await app.inject({
      headers: authorization,
      method: 'POST',
      payload: { session_id: abandonedId, coordinates: [] },
      url: '/sessions/stop'
    });
    assert.equal(abandonedStop.json().data.session.status, 'pending');
    const pendingHistory = await app.inject({
      headers: authorization,
      method: 'GET',
      url: '/sessions'
    });
    assert.ok(pendingHistory.json().data.sessions.every((session) => session.id !== abandonedId));
    const abandoned = await app.inject({
      headers: authorization,
      method: 'DELETE',
      url: `/sessions/${abandonedId}/discard`
    });
    assert.equal(abandoned.statusCode, 200, abandoned.body);

    const untrackedSessionStartResponse = await app.inject({
      headers: authorization,
      method: 'POST',
      payload: { type: 'walk', intensity: 'low' },
      url: '/sessions/start'
    });
    assert.equal(untrackedSessionStartResponse.statusCode, 201, untrackedSessionStartResponse.body);
    const untrackedSessionId = untrackedSessionStartResponse.json().data.session_id;

    const untrackedSessionCompleteResponse = await app.inject({
      headers: authorization,
      method: 'PUT',
      url: `/sessions/${untrackedSessionId}/complete`
    });
    assert.equal(
      untrackedSessionCompleteResponse.statusCode,
      200,
      untrackedSessionCompleteResponse.body
    );
    assert.equal(untrackedSessionCompleteResponse.json().data.session.status, 'completed');
    assert.equal(untrackedSessionCompleteResponse.json().data.session.distance, 0);
    assert.ok(untrackedSessionCompleteResponse.json().data.session.end_time);

    const unknownSessionCompleteResponse = await app.inject({
      headers: authorization,
      method: 'PUT',
      url: `/sessions/${randomUUID()}/complete`
    });
    assert.equal(
      unknownSessionCompleteResponse.statusCode,
      404,
      unknownSessionCompleteResponse.body
    );

    const historyResponse = await app.inject({
      headers: authorization,
      method: 'GET',
      url: '/sessions?limit=10&offset=0'
    });
    assert.equal(historyResponse.statusCode, 200, historyResponse.body);
    const history = historyResponse.json().data.sessions;
    assert.equal(history.length, 3);
    assert.equal(history[0].id, untrackedSessionId);
    assert.ok(history.every((session) => session.status === 'completed'));
    assert.equal(history[0].type, 'walk');
    assert.equal(history[0].intensity, 'low');
    assert.deepEqual(
      history.find((session) => session.id === sessionId),
      stoppedSessionCompleteResponse.json().data.session
    );
    assert.equal(history[1].type, 'run');
    assert.equal(history[1].intensity, 'high');
    assert.equal(history[2].type, null);
    assert.equal(history[2].intensity, null);
    const workoutAfterSecondSession = await app.inject({
      headers: authorization,
      method: 'GET',
      url: '/workouts/today'
    });
    assert.deepEqual(workoutAfterSecondSession.json().data, repeatedWorkoutResponse.json().data);

    const statsResponse = await app.inject({
      headers: authorization,
      method: 'GET',
      url: '/stats/me'
    });
    assert.equal(statsResponse.statusCode, 200, statsResponse.body);
    assert.equal(statsResponse.json().data.total_sessions, 3);
    assert.ok(statsResponse.json().data.total_distance > 3.9);

    const other = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        cycle_length: 28,
        cycle_start_date: new Date().toISOString().slice(0, 10),
        email: `community-smoke-${Date.now()}@example.com`,
        goal: 'regularite',
        level: 'debutante',
        name: 'Autre test',
        password: `Aa1!${randomUUID()}`
      }
    });
    assert.equal(other.statusCode, 201, other.body);
    const otherToken = other.json().data.token;
    otherUserId = app.jwt.verify(otherToken).sub;
    const otherHeaders = { authorization: `Bearer ${otherToken}` };
    const callCommunity = (headers, method, url, payload) =>
      app.inject({ headers, method, url: `/community${url}`, payload });

    const textPostResponse = await callCommunity(authorization, 'POST', '/posts', {
      message: 'Une belle journée',
      visibility: 'public'
    });
    assert.equal(textPostResponse.statusCode, 201, textPostResponse.body);
    const textPost = textPostResponse.json().data.post;
    assert.equal(textPost.sessionId, null);
    const privatePostResponse = await callCommunity(authorization, 'POST', '/posts', {
      message: 'Privé',
      visibility: 'private'
    });
    assert.equal(privatePostResponse.statusCode, 201, privatePostResponse.body);
    const privatePost = privatePostResponse.json().data.post;
    const runPostResponse = await callCommunity(authorization, 'POST', '/posts', {
      session_id: untrackedSessionId,
      visibility: 'public'
    });
    assert.equal(runPostResponse.statusCode, 201, runPostResponse.body);
    const duplicate = await callCommunity(authorization, 'POST', '/posts', {
      session_id: untrackedSessionId,
      visibility: 'public'
    });
    assert.equal(duplicate.statusCode, 409, duplicate.body);
    const foreignSession = await callCommunity(otherHeaders, 'POST', '/posts', {
      session_id: untrackedSessionId,
      visibility: 'public'
    });
    assert.equal(foreignSession.statusCode, 404, foreignSession.body);

    const otherFeed = await callCommunity(otherHeaders, 'GET', '/feed');
    assert.equal(otherFeed.statusCode, 200, otherFeed.body);
    const foundText = otherFeed.json().data.posts.find((post) => post.id === textPost.id);
    assert.equal(foundText.distance, null);
    assert.equal(foundText.session_id, null);
    assert.ok(!otherFeed.json().data.posts.some((post) => post.id === privatePost.id));
    const ownFeed = await callCommunity(authorization, 'GET', '/feed');
    assert.ok(ownFeed.json().data.posts.some((post) => post.id === privatePost.id));
    const privateReport = await app.inject({
      headers: otherHeaders,
      method: 'POST',
      url: '/moderation/reports',
      payload: { post_id: privatePost.id, reason: 'Autre' }
    });
    assert.equal(privateReport.statusCode, 404, privateReport.body);
    for (const [method, suffix, payload] of [
      ['GET', 'comments'],
      ['POST', 'comments', { message: 'Hello' }],
      ['POST', 'likes'],
      ['DELETE', 'likes']
    ]) {
      const denied = await callCommunity(
        otherHeaders,
        method,
        `/posts/${privatePost.id}/${suffix}`,
        payload
      );
      assert.equal(denied.statusCode, 404, denied.body);
    }
    const commentPath = `/posts/${textPost.id}/comments`;
    const likePath = `/posts/${textPost.id}/likes`;
    const commentResponse = await callCommunity(otherHeaders, 'POST', commentPath, {
      message: 'Bravo !'
    });
    assert.equal(commentResponse.statusCode, 201, commentResponse.body);
    const comments = await callCommunity(authorization, 'GET', commentPath);
    assert.equal(comments.statusCode, 200, comments.body);
    assert.equal(comments.json().data.comments[0].message, 'Bravo !');
    for (const method of ['POST', 'POST', 'DELETE', 'DELETE']) {
      const like = await callCommunity(otherHeaders, method, likePath);
      assert.equal(like.statusCode, 200, like.body);
      assert.equal(like.json().data.liked, method === 'POST');
    }
    const block = await app.inject({
      headers: authorization,
      method: 'POST',
      url: `/moderation/blocks/${otherUserId}`
    });
    assert.equal(block.statusCode, 200, block.body);
    const blockedFeed = await callCommunity(otherHeaders, 'GET', '/feed');
    assert.ok(!blockedFeed.json().data.posts.some((post) => post.id === textPost.id));
    const blockedComments = await callCommunity(otherHeaders, 'GET', commentPath);
    assert.equal(blockedComments.statusCode, 404, blockedComments.body);
    const filteredComments = await callCommunity(authorization, 'GET', commentPath);
    assert.equal(filteredComments.statusCode, 200, filteredComments.body);
    assert.equal(filteredComments.json().data.comments.length, 0);

    process.stdout.write('Backend database smoke test passed.\n');
  } finally {
    if (otherUserId) await db.delete(users).where(eq(users.id, otherUserId));
    if (createdUserId) {
      await db.delete(users).where(eq(users.id, createdUserId));
    }

    await app.close();
    await pool.end();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
