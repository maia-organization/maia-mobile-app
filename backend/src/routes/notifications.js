const { and, eq } = require('drizzle-orm');

const { db } = require('../db');
const { notificationSettings, pushDevices, users } = require('../db/schema');
const { errorResponse, successResponse } = require('../utils/response');

const settingFields = {
  cycleNotifications: notificationSettings.cycleNotifications,
  preferredTime: notificationSettings.preferredTime,
  socialNotifications: notificationSettings.socialNotifications,
  workoutNotifications: notificationSettings.workoutNotifications
};

function buildSettings(user, settings) {
  return {
    cycle_notifications: settings.cycleNotifications,
    enabled: user.notificationEnabled,
    preferred_time: settings.preferredTime,
    social_notifications: settings.socialNotifications,
    workout_notifications: settings.workoutNotifications
  };
}

function buildPayload(body = {}) {
  return {
    cycleNotifications: body.cycle_notifications,
    enabled: body.enabled,
    socialNotifications: body.social_notifications,
    workoutNotifications: body.workout_notifications
  };
}

function isValidPayload(payload) {
  return Object.values(payload).every((value) => typeof value === 'boolean');
}

function validToken(token) {
  return typeof token === 'string' && /^\S{16,2048}$/.test(token);
}

function validZone(zone) {
  if (typeof zone !== 'string' || zone.length > 64) return false;
  try {
    new Intl.DateTimeFormat('fr', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

function removeDevice(tx, userId, token) {
  return tx
    .delete(pushDevices)
    .where(and(eq(pushDevices.token, token), eq(pushDevices.userId, userId)));
}

module.exports = async function notificationRoutes(app) {
  app.put('/device', { preHandler: app.authenticate }, async (request, reply) => {
    const { token, platform, previous_token: previous, time_zone: timeZone } = request.body || {};
    const expoToken = /^(Expo|Exponent)PushToken\[[\w-]+\]$/;
    if (
      !validToken(token) ||
      !validZone(timeZone) ||
      !['android', 'ios'].includes(platform) ||
      (platform === 'ios') !== expoToken.test(token) ||
      (previous !== undefined && !validToken(previous))
    ) {
      return reply.code(400).send(errorResponse('VALIDATION_ERROR', 'Appareil invalide.'));
    }
    const userId = request.user.sub;
    const device = { userId, platform, timeZone, expiresAt: new Date(request.user.exp * 1000) };
    await db.transaction(async (tx) => {
      let lastSent;
      if (previous && previous !== token) {
        const [old] = await removeDevice(tx, userId, previous).returning({
          lastSent: pushDevices.lastSent
        });
        lastSent = old?.lastSent;
      }
      await tx
        .insert(pushDevices)
        .values({ ...device, token, lastSent })
        .onConflictDoUpdate({ target: pushDevices.token, set: device });
    });
    return reply.code(204).send();
  });

  app.delete('/device', { preHandler: app.authenticate }, async (request, reply) => {
    const token = request.body?.token;
    if (!validToken(token)) {
      return reply.code(400).send(errorResponse('VALIDATION_ERROR', 'Appareil invalide.'));
    }
    await removeDevice(db, request.user.sub, token);
    return reply.code(204).send();
  });

  app.get('/settings', { preHandler: app.authenticate }, async (request, reply) => {
    const [user] = await db
      .select({ notificationEnabled: users.notificationEnabled })
      .from(users)
      .where(eq(users.id, request.user.sub))
      .limit(1);
    const [settings] = await db
      .select(settingFields)
      .from(notificationSettings)
      .where(eq(notificationSettings.userId, request.user.sub))
      .limit(1);

    if (!user || !settings) {
      return reply
        .status(404)
        .send(errorResponse('NOTIFICATION_SETTINGS_NOT_FOUND', 'Préférences introuvables.'));
    }

    return successResponse({ settings: buildSettings(user, settings) });
  });

  app.put('/settings', { preHandler: app.authenticate }, async (request, reply) => {
    const payload = buildPayload(request.body || {});
    const hour = request.body?.preferred_time;

    if (
      !isValidPayload(payload) ||
      (hour !== undefined && (!Number.isInteger(hour) || hour < 0 || hour > 23))
    ) {
      return reply
        .status(400)
        .send(
          errorResponse('VALIDATION_ERROR', 'Les préférences de notifications sont invalides.')
        );
    }

    const result = await db.transaction(async (transaction) => {
      const [user] = await transaction
        .update(users)
        .set({ notificationEnabled: payload.enabled })
        .where(eq(users.id, request.user.sub))
        .returning({ notificationEnabled: users.notificationEnabled });

      if (!user) return null;

      const preferences = {
        cycleNotifications: payload.cycleNotifications,
        socialNotifications: payload.socialNotifications,
        workoutNotifications: payload.workoutNotifications,
        ...(hour !== undefined && { preferredTime: hour })
      };
      const [settings] = await transaction
        .insert(notificationSettings)
        .values({ ...preferences, userId: request.user.sub })
        .onConflictDoUpdate({ set: preferences, target: notificationSettings.userId })
        .returning(settingFields);

      return { settings, user };
    });

    if (!result) {
      return reply.status(404).send(errorResponse('USER_NOT_FOUND', 'Utilisateur introuvable.'));
    }

    return successResponse({ settings: buildSettings(result.user, result.settings) });
  });
};
