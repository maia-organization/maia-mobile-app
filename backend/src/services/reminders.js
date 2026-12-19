const { and, eq, exists, gt, isNull, lt, or } = require('drizzle-orm');

const { db } = require('../db');
const { notificationSettings, plannedWorkouts, pushDevices, users } = require('../db/schema');
const { getCycleView } = require('./cycle');
const { getTodayRecommendation } = require('./todayRecommendation');
const { pushEnabled, sendReminder } = require('./reminderPush');

// Ne pas afficher la phase ni les dates du cycle sur l’écran verrouillé.
const advice = {
  menstrual: 'Une marche douce ou du repos, selon ton ressenti ?',
  follicular: 'Pars tranquillement et ajuste ton allure après l’échauffement.',
  ovulatory: 'Garde ton rythme si tu te sens bien, ralentis en cas de gêne.',
  luteal: 'Si tu te sens fatiguée, prévois plus de récupération.'
};

function dueDate(device, now) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    hourCycle: 'h23',
    timeZone: device.timeZone
  }).formatToParts(now);
  const { year, month, day, hour } = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );
  const date = `${year}-${month}-${day}`;
  if (Number(hour) !== device.preferredTime || date <= device.lastSent) return null;
  return date;
}

function cycleTip(profile, date) {
  if (!profile.cycleNotifications || date < profile.cycleStartDate) return null;
  const view = getCycleView(profile.cycleStartDate, profile.cycleLength, new Date(date), profile);
  const phase = view.phase_projections.find(({ start_date }) => start_date === date);
  return phase ? advice[phase.phase] : null;
}

async function buildReminder(device, date) {
  const tip = cycleTip(device, date);
  if (!device.workoutNotifications && !tip) return null;
  const data = { screen: tip ? 'CycleEducation' : 'WorkoutToday' };
  const title = device.workoutNotifications ? 'Entraînement du jour' : 'Ton conseil Maïa';
  let workoutText;
  if (device.workoutNotifications) {
    const [planned] = await db
      .select({ duration: plannedWorkouts.duration, title: plannedWorkouts.title })
      .from(plannedWorkouts)
      .where(and(eq(plannedWorkouts.userId, device.userId), eq(plannedWorkouts.plannedDate, date)));
    const workout =
      planned ||
      (await getTodayRecommendation(device.userId, new Date(date)))?.storedRecommendation;
    if (planned && !tip) data.screen = 'Planning';
    workoutText = workout
      ? `${workout.title} · ${workout.duration} min.`
      : 'Prends un moment pour toi aujourd’hui, à ton rythme.';
  }
  return { body: [workoutText, tip].filter(Boolean).join(' '), data, title };
}

async function deliver(device, now) {
  if (!pushEnabled(device.platform)) return;
  const date = dueDate(device, now);
  if (!date) return;
  const message = await buildReminder(device, date);
  if (!message) return;

  // Réservation atomique avant l’envoi, y compris si plusieurs instances tournent.
  const owner = and(eq(pushDevices.token, device.token), eq(pushDevices.userId, device.userId));
  // L’utilisatrice peut avoir désactivé une catégorie pendant le calcul de sa séance.
  const preferencesUnchanged = db
    .select({ id: users.id })
    .from(users)
    .innerJoin(notificationSettings, eq(notificationSettings.userId, users.id))
    .where(
      and(
        eq(users.id, device.userId),
        eq(users.notificationEnabled, true),
        eq(notificationSettings.preferredTime, device.preferredTime),
        eq(notificationSettings.cycleNotifications, device.cycleNotifications),
        eq(notificationSettings.workoutNotifications, device.workoutNotifications)
      )
    );
  const [claimed] = await db
    .update(pushDevices)
    .set({ lastSent: date })
    .where(
      and(
        owner,
        eq(pushDevices.timeZone, device.timeZone),
        gt(pushDevices.expiresAt, now),
        exists(preferencesUnchanged),
        or(isNull(pushDevices.lastSent), lt(pushDevices.lastSent, date))
      )
    )
    .returning({ token: pushDevices.token });
  if (!claimed) return;

  let accepted;
  try {
    accepted = await sendReminder(device, message);
  } catch (error) {
    await db
      .update(pushDevices)
      .set({ lastSent: device.lastSent })
      .where(and(owner, eq(pushDevices.lastSent, date)));
    throw error;
  }
  if (!accepted) await db.delete(pushDevices).where(owner);
}

async function runReminders(now = new Date()) {
  await db.delete(pushDevices).where(lt(pushDevices.expiresAt, now));
  const devices = await db
    .select({
      userId: users.id,
      cycleStartDate: users.cycleStartDate,
      cycleLength: users.cycleLength,
      periodLength: users.periodLength,
      cycleRegularity: users.cycleRegularity,
      token: pushDevices.token,
      platform: pushDevices.platform,
      timeZone: pushDevices.timeZone,
      lastSent: pushDevices.lastSent,
      preferredTime: notificationSettings.preferredTime,
      workoutNotifications: notificationSettings.workoutNotifications,
      cycleNotifications: notificationSettings.cycleNotifications
    })
    .from(pushDevices)
    .innerJoin(users, eq(users.id, pushDevices.userId))
    .innerJoin(notificationSettings, eq(notificationSettings.userId, users.id))
    .where(
      and(
        gt(pushDevices.expiresAt, now),
        eq(users.notificationEnabled, true),
        or(
          eq(notificationSettings.workoutNotifications, true),
          eq(notificationSettings.cycleNotifications, true)
        )
      )
    );
  let failures = 0;
  for (let i = 0; i < devices.length; i += 10) {
    const results = await Promise.allSettled(
      devices.slice(i, i + 10).map((device) => deliver(device, now))
    );
    failures += results.filter((result) => result.status === 'rejected').length;
  }
  return failures;
}

function startReminderWorker(app) {
  if (!pushEnabled('android') && !pushEnabled('ios')) return;
  let running = false;
  async function tick() {
    if (running) return;
    running = true;
    try {
      const failures = await runReminders();
      if (failures) app.log.warn({ failures }, 'Envoi de rappels à réessayer');
    } catch {
      app.log.error('Traitement des rappels indisponible');
    } finally {
      running = false;
    }
  }
  void tick();
  const interval = setInterval(() => void tick(), 60000);
  interval.unref();
  app.addHook('onClose', async () => clearInterval(interval));
}

module.exports = { buildReminder, dueDate, runReminders, startReminderWorker };
