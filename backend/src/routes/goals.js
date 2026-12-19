const { validRaceGoal, buildRacePlan } = require('../services/racePlan');
const { and, eq, gte, lt, sql } = require('drizzle-orm');

const { db } = require('../db');
const { sessions, weeklyGoals, raceGoals } = require('../db/schema');
const { errorResponse, successResponse } = require('../utils/response');

const TARGET_TYPES = new Set(['sessions', 'distance']);

function weekStart(date = new Date()) {
  const start = new Date(date);
  const day = start.getUTCDay() || 7;
  start.setUTCDate(start.getUTCDate() - day + 1);
  start.setUTCHours(0, 0, 0, 0);
  return start;
}

function buildGoal(goal, progress, start) {
  const currentValue =
    goal.targetType === 'sessions'
      ? Number(progress.completedSessions)
      : Number(progress.totalDistance);

  return {
    current_value: Math.round(currentValue * 1000) / 1000,
    reminder_enabled: goal.reminderEnabled,
    target_type: goal.targetType,
    target_value: goal.targetValue,
    week_start: start.toISOString()
  };
}

function buildPayload(body = {}) {
  return {
    reminderEnabled: body.reminder_enabled,
    targetType: body.target_type,
    targetValue: body.target_value
  };
}

function isValidPayload(payload) {
  const max = payload.targetType === 'sessions' ? 14 : 250;
  return (
    TARGET_TYPES.has(payload.targetType) &&
    typeof payload.reminderEnabled === 'boolean' &&
    typeof payload.targetValue === 'number' &&
    Number.isFinite(payload.targetValue) &&
    payload.targetValue > 0 &&
    payload.targetValue <= max &&
    (payload.targetType !== 'sessions' || Number.isInteger(payload.targetValue))
  );
}

const goalFields = {
  reminderEnabled: weeklyGoals.reminderEnabled,
  targetType: weeklyGoals.targetType,
  targetValue: weeklyGoals.targetValue
};

async function getProgress(userId, start) {
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 7);
  const [progress] = await db
    .select({
      completedSessions: sql`count(*)`,
      totalDistance: sql`coalesce(sum(${sessions.distance}), 0)`
    })
    .from(sessions)
    .where(
      and(
        eq(sessions.userId, userId),
        eq(sessions.status, 'completed'),
        gte(sessions.startTime, start),
        lt(sessions.startTime, end)
      )
    );

  return progress;
}

async function racePayload(goal, userId) {
  if (!goal) return { goal: null };
  const history = await db
    .select({
      startTime: sessions.startTime,
      distance: sessions.distance,
      duration: sessions.duration
    })
    .from(sessions)
    .where(and(eq(sessions.userId, userId), eq(sessions.status, 'completed')));
  return { goal: buildRacePlan(goal, history) };
}

module.exports = async function goalRoutes(app) {
  app.get('/race', { preHandler: app.authenticate }, async (request) => {
    const [goal] = await db
      .select()
      .from(raceGoals)
      .where(eq(raceGoals.userId, request.user.sub))
      .limit(1);
    return successResponse(await racePayload(goal, request.user.sub));
  });
  app.put('/race', { preHandler: app.authenticate }, async (request, reply) => {
    if (!validRaceGoal(request.body)) {
      return reply
        .status(400)
        .send(
          errorResponse(
            'VALIDATION_ERROR',
            'La course, la distance, la date ou les disponibilités sont invalides.'
          )
        );
    }
    const body = request.body;
    const values = {
      name: body.name.trim(),
      distance: body.distance,
      raceDate: body.race_date,
      targetTime: body.target_time ?? null,
      availableDays: [...body.available_days].sort((a, b) => a - b)
    };
    const [goal] = await db
      .insert(raceGoals)
      .values({ ...values, userId: request.user.sub })
      .onConflictDoUpdate({ target: raceGoals.userId, set: values })
      .returning();
    return successResponse(await racePayload(goal, request.user.sub));
  });
  app.delete('/race', { preHandler: app.authenticate }, async (request) => {
    await db.delete(raceGoals).where(eq(raceGoals.userId, request.user.sub));
    return successResponse({ goal: null });
  });

  app.get('/weekly', { preHandler: app.authenticate }, async (request) => {
    const [goal] = await db
      .select(goalFields)
      .from(weeklyGoals)
      .where(eq(weeklyGoals.userId, request.user.sub))
      .limit(1);

    if (!goal) return successResponse({ goal: null });

    const start = weekStart();
    return successResponse({
      goal: buildGoal(goal, await getProgress(request.user.sub, start), start)
    });
  });

  app.put('/weekly', { preHandler: app.authenticate }, async (request, reply) => {
    const payload = buildPayload(request.body ?? undefined);
    if (!isValidPayload(payload)) {
      return reply
        .status(400)
        .send(errorResponse('VALIDATION_ERROR', "L'objectif hebdomadaire est invalide."));
    }

    const [goal] = await db
      .insert(weeklyGoals)
      .values({ ...payload, userId: request.user.sub, updatedAt: new Date() })
      .onConflictDoUpdate({
        set: { ...payload, updatedAt: new Date() },
        target: weeklyGoals.userId
      })
      .returning(goalFields);

    const start = weekStart();
    return successResponse({
      goal: buildGoal(goal, await getProgress(request.user.sub, start), start)
    });
  });
};

module.exports.weekStart = weekStart;
