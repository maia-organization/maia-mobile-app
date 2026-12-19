const { and, desc, eq, gte, lt, ne } = require('drizzle-orm');

const { db } = require('../db');
const {
  sessionFeedback,
  sessions,
  symptomEntries,
  users,
  workoutRecommendations
} = require('../db/schema');
const { getCycleView } = require('../services/cycle');
const { getDayRange, getWorkoutRecommendation } = require('../services/workouts');

async function hasCompletedSession(userId, date) {
  const { end, start } = getDayRange(date);
  const [session] = await db
    .select({ id: sessions.id })
    .from(sessions)
    .where(
      and(
        eq(sessions.userId, userId),
        eq(sessions.status, 'completed'),
        gte(sessions.startTime, start),
        lt(sessions.startTime, end)
      )
    )
    .limit(1);

  return Boolean(session);
}

async function getTodayRecommendation(userId, today = new Date()) {
  const [profile] = await db
    .select({
      periodLength: users.periodLength,
      cycleLength: users.cycleLength,
      cycleStartDate: users.cycleStartDate,
      goal: users.goal,
      level: users.level,
      runningPreferences: users.runningPreferences
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!profile) return null;

  const cycleView = getCycleView(profile.cycleStartDate, profile.cycleLength, today, profile);
  const [feedback] = await db
    .select({
      energy: sessionFeedback.energy,
      fatigue: sessionFeedback.fatigue,
      motivation: sessionFeedback.motivation,
      pain: sessionFeedback.pain
    })
    .from(sessionFeedback)
    .innerJoin(sessions, eq(sessionFeedback.sessionId, sessions.id))
    .where(and(eq(sessions.userId, userId), eq(sessions.status, 'completed')))
    .orderBy(desc(sessionFeedback.updatedAt))
    .limit(1);

  const [lastManualAdaptation] = await db
    .select({ intensity: workoutRecommendations.intensity, type: workoutRecommendations.type })
    .from(workoutRecommendations)
    .where(
      and(
        eq(workoutRecommendations.userId, userId),
        eq(workoutRecommendations.manuallyAdapted, true)
      )
    )
    .orderBy(desc(workoutRecommendations.recommendationDate))
    .limit(1);

  const todayDate = today.toISOString().slice(0, 10);
  const [symptomEntry] = await db
    .select({ symptoms: symptomEntries.symptoms })
    .from(symptomEntries)
    .where(and(eq(symptomEntries.userId, userId), eq(symptomEntries.recordedOn, todayDate)))
    .limit(1);

  const recommendation = getWorkoutRecommendation({
    cycleView,
    feedback,
    lastManualAdaptation,
    date: todayDate,
    symptoms: symptomEntry?.symptoms || [],
    ...profile
  });
  const insertRecommendation = db.insert(workoutRecommendations).values({
    adaptation: recommendation.adaptation,
    duration: recommendation.duration,
    intensity: recommendation.intensity,
    phase: recommendation.phase,
    recommendationDate: recommendation.date,
    title: recommendation.title,
    type: recommendation.type,
    userId
  });

  if (!(await hasCompletedSession(userId, recommendation.date))) {
    await insertRecommendation.onConflictDoUpdate({
      set: {
        adaptation: recommendation.adaptation,
        duration: recommendation.duration,
        intensity: recommendation.intensity,
        phase: recommendation.phase,
        title: recommendation.title,
        type: recommendation.type
      },
      setWhere: and(
        eq(workoutRecommendations.manuallyAdapted, false),
        symptomEntry || profile.runningPreferences
          ? undefined
          : ne(workoutRecommendations.phase, recommendation.phase)
      ),
      target: [workoutRecommendations.userId, workoutRecommendations.recommendationDate]
    });
  } else {
    await insertRecommendation.onConflictDoNothing();
  }

  const [storedRecommendation] = await db
    .select({
      adaptation: workoutRecommendations.adaptation,
      date: workoutRecommendations.recommendationDate,
      duration: workoutRecommendations.duration,
      intensity: workoutRecommendations.intensity,
      manuallyAdapted: workoutRecommendations.manuallyAdapted,
      phase: workoutRecommendations.phase,
      title: workoutRecommendations.title,
      type: workoutRecommendations.type
    })
    .from(workoutRecommendations)
    .where(
      and(
        eq(workoutRecommendations.userId, userId),
        eq(workoutRecommendations.recommendationDate, recommendation.date)
      )
    )
    .limit(1);

  return {
    cycleView,
    feedback,
    recommendation,
    storedRecommendation
  };
}

module.exports = { getTodayRecommendation, hasCompletedSession };
