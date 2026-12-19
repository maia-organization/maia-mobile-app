const { buildWorkoutSteps, validStepResults } = require('../services/workoutSteps');
const { and, desc, eq, ne } = require('drizzle-orm');

const { db } = require('../db');
const { sessionFeedback, sessions, workoutRecommendations } = require('../db/schema');
const { getSessionMetrics, isValidCoordinates } = require('../services/tracking');
const { errorResponse, successResponse } = require('../utils/response');

const sessionFields = {
  steps: sessions.steps,
  step_results: sessions.stepResults,
  average_pace: sessions.averagePace,
  distance: sessions.distance,
  duration: sessions.duration,
  end_time: sessions.endTime,
  id: sessions.id,
  intensity: sessions.intensity,
  start_time: sessions.startTime,
  status: sessions.status,
  pre_feedback: sessions.preFeedback,
  pre_adapted: sessions.preAdapted,
  type: sessions.type
};
const { needsRecovery } = require('../services/workouts');
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUniqueViolation(error) {
  return error?.code === '23505' || error?.cause?.code === '23505';
}

function isValidFeedback(feedback) {
  const values = ['energy', 'fatigue', 'motivation', 'pain'].map((key) => feedback?.[key]);
  return (
    values.some((value) => value !== undefined) &&
    values.every(
      (value) => value === undefined || (Number.isInteger(value) && value >= 1 && value <= 5)
    )
  );
}

async function findSession(id, userId) {
  const [session] = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.id, id), eq(sessions.userId, userId)))
    .limit(1);

  return session;
}

async function updateSession(session, values) {
  const [updated] = await db
    .update(sessions)
    .set(values)
    .where(and(eq(sessions.id, session.id), eq(sessions.status, session.status)))
    .returning(sessionFields);

  if (updated) return updated;
  const current = await findSession(session.id, session.userId);
  return current && sessionFieldsFromRecord(current);
}

function stopSession(session, coordinates, status, stepResults) {
  const endTime = new Date();
  const metrics = getSessionMetrics(session.startTime, endTime, coordinates);
  if (stepResults) {
    metrics.duration = stepResults.reduce((sum, step) => sum + step.duration, 0);
    metrics.averagePace =
      metrics.distance > 0
        ? Math.round((metrics.duration / 60 / metrics.distance) * 100) / 100
        : null;
  }
  return updateSession(session, {
    ...metrics,
    route: coordinates.map(({ lat, lng, timestamp, paused }) => ({
      lat,
      lng,
      timestamp,
      paused: Boolean(paused)
    })),
    ...(stepResults ? { stepResults } : {}),
    endTime,
    status
  });
}

module.exports = async function sessionRoutes(app) {
  app.post('/start', { preHandler: app.authenticate }, async (request, reply) => {
    const { pre_feedback: feedback, accept_adaptation: acceptAdaptation } = request.body || {};
    if (
      (feedback !== undefined && !isValidFeedback(feedback)) ||
      (acceptAdaptation !== undefined && typeof acceptAdaptation !== 'boolean') ||
      (acceptAdaptation && !feedback)
    )
      return reply
        .status(400)
        .send(errorResponse('VALIDATION_ERROR', 'Le ressenti avant course est invalide.'));
    const { type, intensity } = request.body || {};

    if (
      (type !== undefined ||
        intensity !== undefined ||
        (request.body !== undefined && feedback === undefined && acceptAdaptation === undefined)) &&
      (!['run', 'walk'].includes(type) ||
        !['low', 'moderate', 'progressive', 'high'].includes(intensity))
    ) {
      return reply
        .status(400)
        .send(errorResponse('VALIDATION_ERROR', 'Choisis un type et une intensité valides.'));
    }

    try {
      const [workout] = await db
        .select({ duration: workoutRecommendations.duration })
        .from(workoutRecommendations)
        .where(
          and(
            eq(workoutRecommendations.userId, request.user.sub),
            eq(workoutRecommendations.recommendationDate, new Date().toISOString().slice(0, 10))
          )
        )
        .limit(1);
      const preAdapted = Boolean(acceptAdaptation && needsRecovery(feedback));
      const duration = workout?.duration ?? 30;
      const steps = buildWorkoutSteps(preAdapted ? Math.max(10, duration - 10) : duration);
      const [session] = await db
        .insert(sessions)
        .values({
          type,
          intensity: preAdapted ? 'low' : intensity,
          steps,
          startTime: new Date(),
          userId: request.user.sub,
          preFeedback: feedback
            ? Object.fromEntries(
                ['energy', 'fatigue', 'pain', 'motivation']
                  .filter((key) => feedback[key] !== undefined)
                  .map((key) => [key, feedback[key]])
              )
            : null,
          preAdapted
        })
        .returning({ session_id: sessions.id });

      return reply.status(201).send(successResponse({ ...session, steps }));
    } catch (error) {
      if (isUniqueViolation(error)) {
        return reply
          .status(400)
          .send(errorResponse('SESSION_ALREADY_ACTIVE', 'Une séance est déjà en cours.'));
      }

      throw error;
    }
  });

  app.post('/stop', { preHandler: app.authenticate }, async (request, reply) => {
    const { coordinates, session_id: sessionId } = request.body || {};

    if (!UUID_PATTERN.test(sessionId) || !isValidCoordinates(coordinates)) {
      return reply
        .status(400)
        .send(errorResponse('VALIDATION_ERROR', 'Les données de la séance sont invalides.'));
    }

    const session = await findSession(sessionId, request.user.sub);

    if (!session) {
      return reply.status(404).send(errorResponse('SESSION_NOT_FOUND', 'Séance introuvable.'));
    }

    if (session.status === 'completed') {
      return reply
        .status(400)
        .send(errorResponse('SESSION_ALREADY_COMPLETED', 'Cette séance est déjà terminée.'));
    }

    if (session.status === 'pending') {
      return successResponse({ session: sessionFieldsFromRecord(session) });
    }
    const results = request.body.step_results;
    if (
      results !== undefined &&
      (!validStepResults(
        session.steps || [],
        results,
        getSessionMetrics(session.startTime, new Date(), coordinates)
      ) ||
        !results.length)
    ) {
      return reply
        .status(400)
        .send(errorResponse('VALIDATION_ERROR', 'Les résultats par étape sont invalides.'));
    }
    const stopped = await stopSession(session, coordinates, 'pending', results);
    if (!stopped) {
      return reply.status(404).send(errorResponse('SESSION_NOT_FOUND', 'Séance introuvable.'));
    }

    return successResponse({ session: stopped });
  });

  app.put('/:id/complete', { preHandler: app.authenticate }, async (request, reply) => {
    if (!UUID_PATTERN.test(request.params.id)) {
      return reply
        .status(400)
        .send(errorResponse('VALIDATION_ERROR', "L'identifiant de la séance est invalide."));
    }

    const session = await findSession(request.params.id, request.user.sub);

    if (!session) {
      return reply.status(404).send(errorResponse('SESSION_NOT_FOUND', 'Séance introuvable.'));
    }

    if (session.status === 'completed') {
      return successResponse({ session: sessionFieldsFromRecord(session) });
    }

    let completed =
      session.status === 'active'
        ? await stopSession(session, [], 'completed')
        : sessionFieldsFromRecord(session);
    if (completed?.status === 'pending') {
      completed = await updateSession({ ...session, status: 'pending' }, { status: 'completed' });
    }

    if (!completed) {
      return reply.status(404).send(errorResponse('SESSION_NOT_FOUND', 'Séance introuvable.'));
    }

    return successResponse({ session: completed });
  });

  app.delete('/:id/discard', { preHandler: app.authenticate }, async (request, reply) => {
    if (!UUID_PATTERN.test(request.params.id)) {
      return reply
        .status(400)
        .send(errorResponse('VALIDATION_ERROR', "L'identifiant de la séance est invalide."));
    }

    const [discarded] = await db
      .delete(sessions)
      .where(
        and(
          eq(sessions.id, request.params.id),
          eq(sessions.userId, request.user.sub),
          eq(sessions.status, 'pending')
        )
      )
      .returning({ id: sessions.id });

    if (!discarded && (await findSession(request.params.id, request.user.sub))) {
      return reply
        .status(409)
        .send(errorResponse('SESSION_NOT_PENDING', 'Cette séance ne peut plus être abandonnée.'));
    }

    return successResponse();
  });

  app.put('/:id/feedback', { preHandler: app.authenticate }, async (request, reply) => {
    if (!UUID_PATTERN.test(request.params.id) || !isValidFeedback(request.body)) {
      return reply
        .status(400)
        .send(errorResponse('VALIDATION_ERROR', 'Le ressenti doit contenir des notes de 1 à 5.'));
    }

    const session = await findSession(request.params.id, request.user.sub);

    if (!session) {
      return reply.status(404).send(errorResponse('SESSION_NOT_FOUND', 'Séance introuvable.'));
    }

    if (session.status !== 'completed') {
      return reply
        .status(400)
        .send(
          errorResponse('SESSION_NOT_COMPLETED', "Termine la séance avant d'ajouter ton ressenti.")
        );
    }

    const values = {
      energy: request.body.energy,
      fatigue: request.body.fatigue,
      motivation: request.body.motivation,
      pain: request.body.pain,
      sessionId: session.id,
      updatedAt: new Date()
    };
    const [feedback] = await db
      .insert(sessionFeedback)
      .values(values)
      .onConflictDoUpdate({
        set: values,
        target: sessionFeedback.sessionId
      })
      .returning({
        energy: sessionFeedback.energy,
        fatigue: sessionFeedback.fatigue,
        motivation: sessionFeedback.motivation,
        pain: sessionFeedback.pain,
        session_id: sessionFeedback.sessionId
      });

    return successResponse({ feedback });
  });

  app.get('/:id/route', { preHandler: app.authenticate }, async (request, reply) => {
    if (!UUID_PATTERN.test(request.params.id))
      return reply.status(400).send(errorResponse('VALIDATION_ERROR', 'Identifiant invalide.'));
    const session = await findSession(request.params.id, request.user.sub);
    if (!session)
      return reply.status(404).send(errorResponse('SESSION_NOT_FOUND', 'Séance introuvable.'));
    reply.header('Cache-Control', 'private, no-store');
    return successResponse({ coordinates: session.route || [] });
  });

  app.delete('/:id/route', { preHandler: app.authenticate }, async (request, reply) => {
    if (!UUID_PATTERN.test(request.params.id))
      return reply.status(400).send(errorResponse('VALIDATION_ERROR', 'Identifiant invalide.'));
    const [session] = await db
      .update(sessions)
      .set({ route: null })
      .where(and(eq(sessions.id, request.params.id), eq(sessions.userId, request.user.sub)))
      .returning({ id: sessions.id });
    if (!session)
      return reply.status(404).send(errorResponse('SESSION_NOT_FOUND', 'Séance introuvable.'));
    return reply.status(204).send();
  });

  app.delete('/:id', { preHandler: app.authenticate }, async (request, reply) => {
    if (!UUID_PATTERN.test(request.params.id)) {
      return reply
        .status(400)
        .send(errorResponse('VALIDATION_ERROR', "L'identifiant de la séance est invalide."));
    }
    // One scoped DELETE makes ownership, completion and cascades atomic.
    const [deleted] = await db
      .delete(sessions)
      .where(
        and(
          eq(sessions.id, request.params.id),
          eq(sessions.userId, request.user.sub),
          eq(sessions.status, 'completed')
        )
      )
      .returning({ id: sessions.id });
    if (!deleted) {
      return reply
        .status(404)
        .send(errorResponse('SESSION_NOT_FOUND', 'Séance terminée introuvable.'));
    }
    return successResponse({ deleted_session_id: deleted.id });
  });

  app.get('/:id', { preHandler: app.authenticate }, async (request, reply) => {
    if (!UUID_PATTERN.test(request.params.id)) {
      return reply
        .status(400)
        .send(errorResponse('VALIDATION_ERROR', "L'identifiant de la séance est invalide."));
    }
    const session = await findSession(request.params.id, request.user.sub);
    if (!session)
      return reply.status(404).send(errorResponse('SESSION_NOT_FOUND', 'Séance introuvable.'));
    const [feedback] = await db
      .select({
        energy: sessionFeedback.energy,
        fatigue: sessionFeedback.fatigue,
        motivation: sessionFeedback.motivation,
        pain: sessionFeedback.pain
      })
      .from(sessionFeedback)
      .where(eq(sessionFeedback.sessionId, session.id))
      .limit(1);
    return successResponse({
      session: { ...sessionFieldsFromRecord(session), feedback: feedback ?? null }
    });
  });

  app.get('/', { preHandler: app.authenticate }, async (request, reply) => {
    const limit = request.query?.limit === undefined ? 50 : Number(request.query.limit);
    const offset = request.query?.offset === undefined ? 0 : Number(request.query.offset);

    if (
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 50 ||
      !Number.isInteger(offset) ||
      offset < 0
    ) {
      return reply
        .status(400)
        .send(errorResponse('VALIDATION_ERROR', 'La pagination est invalide.'));
    }

    const history = await db
      .select(sessionFields)
      .from(sessions)
      .where(and(eq(sessions.userId, request.user.sub), ne(sessions.status, 'pending')))
      .orderBy(desc(sessions.startTime))
      .limit(limit)
      .offset(offset);

    return successResponse({ limit, offset, sessions: history });
  });
};

function sessionFieldsFromRecord(session) {
  return {
    steps: session.steps || [],
    step_results: session.stepResults || [],
    average_pace: session.averagePace,
    distance: session.distance,
    duration: session.duration,
    end_time: session.endTime,
    id: session.id,
    intensity: session.intensity,
    start_time: session.startTime,
    pre_feedback: session.preFeedback,
    pre_adapted: session.preAdapted,
    status: session.status,
    type: session.type
  };
}
