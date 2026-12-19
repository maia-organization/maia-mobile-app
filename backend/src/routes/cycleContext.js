const { and, desc, eq } = require('drizzle-orm');

const { db } = require('../db');
const { moodEntries, users } = require('../db/schema');
const { errorResponse, successResponse } = require('../utils/response');
const { isValidIsoDate } = require('../utils/validation');

const consentVersion = 1;
const fields = {
  periodLength: users.periodLength,
  cycleRegularity: users.cycleRegularity,
  cycleConsentAt: users.cycleConsentAt,
  cycleConsentVersion: users.cycleConsentVersion
};

function serialize(profile) {
  return {
    consent: Boolean(profile.cycleConsentAt),
    period_length: profile.periodLength,
    regularity: profile.cycleRegularity
  };
}

module.exports = async function registerCycleContext(app) {
  app.get('/context', { preHandler: app.authenticate }, async (request, reply) => {
    const userId = request.user.sub;
    const [profile] = await db.select(fields).from(users).where(eq(users.id, userId));
    if (!profile)
      return reply.code(404).send(errorResponse('USER_NOT_FOUND', 'Compte introuvable.'));
    const entries = profile.cycleConsentAt
      ? await db
          .select({ date: moodEntries.recordedOn, mood: moodEntries.mood })
          .from(moodEntries)
          .where(eq(moodEntries.userId, userId))
          .orderBy(desc(moodEntries.recordedOn))
      : [];
    reply.header('Cache-Control', 'private, no-store');
    return successResponse({ ...serialize(profile), entries });
  });

  app.put('/context', { preHandler: app.authenticate }, async (request, reply) => {
    const { consent, period_length: periodLength = null, regularity = null } = request.body || {};
    if (
      (consent !== undefined && typeof consent !== 'boolean') ||
      (periodLength !== null &&
        (!Number.isInteger(periodLength) || periodLength < 1 || periodLength > 10)) ||
      (regularity !== null && !['regular', 'irregular', 'unsure'].includes(regularity)) ||
      (consent === false && (periodLength !== null || regularity !== null))
    ) {
      return reply
        .code(400)
        .send(errorResponse('VALIDATION_ERROR', 'Vérifie les informations du cycle.'));
    }
    const userId = request.user.sub;
    const profile = await db.transaction(async (tx) => {
      const [previous] = await tx
        .select(fields)
        .from(users)
        .where(eq(users.id, userId))
        .for('update');
      if (!previous) return null;
      if (consent === undefined && !previous.cycleConsentAt) return false;
      const enabled = consent ?? Boolean(previous.cycleConsentAt);
      const [updated] = await tx
        .update(users)
        .set({
          periodLength,
          cycleRegularity: regularity,
          cycleConsentAt: enabled ? previous.cycleConsentAt || new Date() : null,
          cycleConsentVersion: enabled ? consentVersion : null
        })
        .where(eq(users.id, userId))
        .returning(fields);
      if (!enabled) await tx.delete(moodEntries).where(eq(moodEntries.userId, userId));
      return updated;
    });
    if (profile === false)
      return reply
        .code(403)
        .send(
          errorResponse(
            'CONSENT_REQUIRED',
            'Active le suivi personnel avant de préciser ton cycle.'
          )
        );
    if (!profile)
      return reply.code(404).send(errorResponse('USER_NOT_FOUND', 'Compte introuvable.'));
    reply.header('Cache-Control', 'private, no-store');
    return successResponse(serialize(profile));
  });

  app.put('/moods/:date', { preHandler: app.authenticate }, async (request, reply) => {
    const date = request.params.date;
    const mood = request.body?.mood;
    if (!isValidIsoDate(date) || !Number.isInteger(mood) || mood < 1 || mood > 5) {
      return reply
        .code(400)
        .send(errorResponse('VALIDATION_ERROR', 'Choisis une humeur et une date valides.'));
    }
    const userId = request.user.sub;
    const saved = await db.transaction(async (tx) => {
      const [profile] = await tx
        .select({ consent: users.cycleConsentAt })
        .from(users)
        .where(eq(users.id, userId))
        .for('update');
      if (!profile?.consent) return false;
      await tx
        .insert(moodEntries)
        .values({ userId, recordedOn: date, mood })
        .onConflictDoUpdate({
          target: [moodEntries.userId, moodEntries.recordedOn],
          set: { mood }
        });
      return true;
    });
    if (!saved)
      return reply
        .code(403)
        .send(
          errorResponse('CONSENT_REQUIRED', 'Active le suivi personnel avant de noter ton humeur.')
        );
    reply.header('Cache-Control', 'private, no-store');
    return successResponse({ date, mood });
  });

  app.delete('/moods/:date', { preHandler: app.authenticate }, async (request, reply) => {
    const date = request.params.date;
    if (!isValidIsoDate(date))
      return reply.code(400).send(errorResponse('VALIDATION_ERROR', 'Date invalide.'));
    await db
      .delete(moodEntries)
      .where(and(eq(moodEntries.userId, request.user.sub), eq(moodEntries.recordedOn, date)));
    return successResponse({ date });
  });
};
