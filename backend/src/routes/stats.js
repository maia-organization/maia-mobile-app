const { and, eq, lte, sql } = require('drizzle-orm');

const { db } = require('../db');
const { sessions } = require('../db/schema');
const { buildProgress } = require('../services/progress');
const { errorResponse, successResponse } = require('../utils/response');

const roundDistance = (value) => Math.round(Number(value) * 1000) / 1000;

module.exports = async function statsRoutes(app) {
  app.get('/progress', { preHandler: app.authenticate }, async (request, reply) => {
    const period = request.query?.period ?? 'week';
    if (!['week', 'month', 'year'].includes(period)) {
      return reply.status(400).send(errorResponse('VALIDATION_ERROR', 'La période est invalide.'));
    }
    const now = new Date();
    const history = await db
      .select({
        id: sessions.id,
        startTime: sessions.startTime,
        distance: sessions.distance,
        duration: sessions.duration,
        averagePace: sessions.averagePace
      })
      .from(sessions)
      .where(
        and(
          eq(sessions.userId, request.user.sub),
          eq(sessions.status, 'completed'),
          lte(sessions.startTime, now)
        )
      );
    return successResponse(buildProgress(history, period, now));
  });

  app.get('/me', { preHandler: app.authenticate }, async (request) => {
    const [stats] = await db
      .select({
        averageDistance: sql`coalesce(avg(${sessions.distance}), 0)`,
        totalDistance: sql`coalesce(sum(${sessions.distance}), 0)`,
        totalSessions: sql`count(*)`
      })
      .from(sessions)
      .where(and(eq(sessions.userId, request.user.sub), eq(sessions.status, 'completed')));

    return successResponse({
      average_distance: roundDistance(stats.averageDistance),
      total_distance: roundDistance(stats.totalDistance),
      total_sessions: Number(stats.totalSessions)
    });
  });
};
