const { buildWorkoutSteps } = require('../services/workoutSteps');
const { and, eq } = require('drizzle-orm');
const { db } = require('../db');
const { workoutRecommendations } = require('../db/schema');
const { getPreSessionEncouragement } = require('../services/workouts');
const { getTodayRecommendation, hasCompletedSession } = require('../services/todayRecommendation');
const { errorResponse, successResponse } = require('../utils/response');

function workoutTitle(type, intensity) {
  if (type === 'walk') return 'Marche adaptée';
  return intensity === 'high'
    ? 'Séance dynamique'
    : intensity === 'low'
      ? 'Footing récupération'
      : 'Course adaptée';
}

module.exports = async function workoutRoutes(app) {
  app.get('/today', { preHandler: app.authenticate }, async (request, reply) => {
    const today = await getTodayRecommendation(request.user.sub);
    if (!today) {
      return reply.status(404).send(errorResponse('USER_NOT_FOUND', 'Utilisateur introuvable.'));
    }

    return successResponse({
      ...today.storedRecommendation,
      steps: buildWorkoutSteps(today.storedRecommendation.duration),
      completed: await hasCompletedSession(request.user.sub, today.recommendation.date),
      encouragement: getPreSessionEncouragement(today),
      ...(today.recommendation.reference_pace
        ? { reference_pace: today.recommendation.reference_pace }
        : {})
    });
  });

  app.put(
    '/today',
    {
      preHandler: app.authenticate,
      schema: {
        body: {
          type: 'object',
          additionalProperties: false,
          required: ['intensity', 'type'],
          properties: {
            intensity: { enum: ['low', 'moderate', 'progressive', 'high'] },
            type: { enum: ['run', 'walk'] }
          }
        }
      }
    },
    async (request, reply) => {
      const today = await getTodayRecommendation(request.user.sub);
      if (!today) {
        return reply.status(404).send(errorResponse('USER_NOT_FOUND', 'Utilisateur introuvable.'));
      }

      const [workout] = await db
        .update(workoutRecommendations)
        .set({
          adaptation:
            'Modifiée selon ton choix. Tes prochaines recommandations en tiendront compte.',
          intensity: request.body.intensity,
          manuallyAdapted: true,
          title: workoutTitle(request.body.type, request.body.intensity),
          type: request.body.type
        })
        .where(
          and(
            eq(workoutRecommendations.userId, request.user.sub),
            eq(workoutRecommendations.recommendationDate, today.recommendation.date)
          )
        )
        .returning({
          adaptation: workoutRecommendations.adaptation,
          date: workoutRecommendations.recommendationDate,
          duration: workoutRecommendations.duration,
          intensity: workoutRecommendations.intensity,
          manuallyAdapted: workoutRecommendations.manuallyAdapted,
          phase: workoutRecommendations.phase,
          title: workoutRecommendations.title,
          type: workoutRecommendations.type
        });

      return successResponse({ ...workout, steps: buildWorkoutSteps(workout.duration) });
    }
  );
};
