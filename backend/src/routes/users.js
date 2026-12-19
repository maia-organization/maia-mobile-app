const sharp = require('sharp');
const { eq } = require('drizzle-orm');

const { db } = require('../db');
const { cycles, users } = require('../db/schema');
const { buildProfilePayload, isValidProfile } = require('../utils/profile');
const { errorResponse, successResponse } = require('../utils/response');

const {
  isValidRunningPreferences,
  normalizePreferences,
  programFor
} = require('../utils/runningPreferences');

const selectUserProfile = {
  birthdate: users.birthdate,
  cycleLength: users.cycleLength,
  cycleStartDate: users.cycleStartDate,
  email: users.email,
  goal: users.goal,
  height: users.height,
  id: users.id,
  level: users.level,
  name: users.name,
  profilePhoto: users.profilePhoto,
  runningPreferences: users.runningPreferences,
  weight: users.weight
};

module.exports = async function userRoutes(app) {
  app.get('/me', { preHandler: app.authenticate }, async (request, reply) => {
    const [profile] = await db
      .select(selectUserProfile)
      .from(users)
      .where(eq(users.id, request.user.sub))
      .limit(1);

    if (!profile) {
      return reply.status(404).send(errorResponse('USER_NOT_FOUND', 'Utilisateur introuvable.'));
    }

    reply.header('Cache-Control', 'private, no-store');
    return successResponse({ user: profile });
  });

  app.put('/me', { preHandler: app.authenticate }, async (request, reply) => {
    const payload = buildProfilePayload(request.body);

    if (!isValidProfile(payload)) {
      return reply
        .status(400)
        .send(errorResponse('VALIDATION_ERROR', 'Vérifie les champs profil et cycle.'));
    }

    const updatedUser = await db.transaction(async (transaction) => {
      const [user] = await transaction
        .update(users)
        .set({
          birthdate: payload.birthdate,
          cycleLength: payload.cycleLength,
          cycleStartDate: payload.cycleStartDate,
          goal: payload.goal,
          height: payload.height,
          level: payload.level,
          weight: payload.weight
        })
        .where(eq(users.id, request.user.sub))
        .returning(selectUserProfile);

      if (!user) return null;

      await transaction
        .update(cycles)
        .set({
          cycleLength: payload.cycleLength,
          cycleStartDate: payload.cycleStartDate,
          lastUpdated: new Date()
        })
        .where(eq(cycles.userId, request.user.sub));

      return user;
    });

    if (!updatedUser) {
      return reply.status(404).send(errorResponse('USER_NOT_FOUND', 'Utilisateur introuvable.'));
    }

    reply.header('Cache-Control', 'private, no-store');
    return successResponse({ user: updatedUser });
  });

  app.put('/me/running-preferences', { preHandler: app.authenticate }, async (request, reply) => {
    if (!isValidRunningPreferences(request.body))
      return reply
        .status(400)
        .send(
          errorResponse(
            'VALIDATION_ERROR',
            'Choisis des jours, une fréquence compatible et une durée de 10 à 180 minutes.'
          )
        );
    const preferences = normalizePreferences(request.body);
    const [user] = await db
      .update(users)
      .set({ runningPreferences: preferences })
      .where(eq(users.id, request.user.sub))
      .returning({ id: users.id });
    if (!user)
      return reply.status(404).send(errorResponse('USER_NOT_FOUND', 'Utilisateur introuvable.'));
    return successResponse({ preferences, program: programFor(preferences) });
  });

  app.get('/me/running-preferences', { preHandler: app.authenticate }, async (request, reply) => {
    const [user] = await db
      .select({ preferences: users.runningPreferences })
      .from(users)
      .where(eq(users.id, request.user.sub))
      .limit(1);
    if (!user)
      return reply.status(404).send(errorResponse('USER_NOT_FOUND', 'Utilisateur introuvable.'));
    reply.header('Cache-Control', 'private, no-store');
    return successResponse({
      preferences: user.preferences,
      program: user.preferences ? programFor(user.preferences) : []
    });
  });

  app.put('/me/photo', { preHandler: app.authenticate }, async (request, reply) => {
    const photo = request.body?.photo;
    let profilePhoto = null;

    if (photo !== null) {
      if (
        typeof photo !== 'string' ||
        photo.length > 350000 ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(photo)
      ) {
        return reply
          .status(400)
          .send(errorResponse('VALIDATION_ERROR', 'Choisis une photo valide.'));
      }
      try {
        const image = sharp(Buffer.from(photo, 'base64'), { limitInputPixels: 4000000 });
        const { format } = await image.metadata();
        if (format !== 'jpeg') throw new Error('Invalid image format');
        const thumbnail = await image
          .rotate()
          .resize(256, 256, { fit: 'cover' })
          .jpeg({ quality: 80 })
          .toBuffer();
        profilePhoto = `data:image/jpeg;base64,${thumbnail.toString('base64')}`;
      } catch {
        return reply
          .status(400)
          .send(
            errorResponse(
              'VALIDATION_ERROR',
              'Impossible de lire cette photo. Choisis une autre image.'
            )
          );
      }
    }

    const [user] = await db
      .update(users)
      .set({ profilePhoto })
      .where(eq(users.id, request.user.sub))
      .returning({ profilePhoto: users.profilePhoto });
    if (!user) {
      return reply.status(404).send(errorResponse('USER_NOT_FOUND', 'Utilisateur introuvable.'));
    }
    reply.header('Cache-Control', 'private, no-store');
    return successResponse({ user });
  });

  app.delete('/me', { preHandler: app.authenticate }, async (request, reply) => {
    const [deletedUser] = await db
      .delete(users)
      .where(eq(users.id, request.user.sub))
      .returning({ id: users.id });

    if (!deletedUser) {
      return reply.status(404).send(errorResponse('USER_NOT_FOUND', 'Utilisateur introuvable.'));
    }

    return successResponse({ message: 'Compte supprimé.' });
  });
};
