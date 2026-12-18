const { randomUUID } = require('node:crypto');
const sharp = require('sharp');
const { and, asc, desc, eq, sql } = require('drizzle-orm');
const { db } = require('../db');
const { communityPosts, postComments, postLikes, sessions, users } = require('../db/schema');
const {
  canViewPost,
  notBlocked,
  postExists,
  visibleProfilePhoto
} = require('../services/community');
const { errorResponse, successResponse } = require('../utils/response');

const MAX_PHOTOS = 3;
const MAX_PHOTO_LENGTH = 300000;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function validPhotos(photos) {
  return (
    Array.isArray(photos) &&
    photos.length <= MAX_PHOTOS &&
    photos.every(
      (photo) =>
        typeof photo === 'string' &&
        photo.length <= MAX_PHOTO_LENGTH &&
        /^[A-Za-z0-9+/]+={0,2}$/.test(photo)
    )
  );
}

async function preparePhotos(photos) {
  const prepared = [];
  for (const photo of photos) {
    const image = sharp(Buffer.from(photo, 'base64'), { limitInputPixels: 4000000 });
    const { format } = await image.metadata();
    if (format !== 'jpeg') throw new Error('Invalid image format');
    const buffer = await image
      .rotate()
      .resize(720, 720, {
        fit: 'inside',
        withoutEnlargement: true
      })
      .jpeg({ quality: 75 })
      .toBuffer();
    const base64 = buffer.toString('base64');
    if (base64.length > MAX_PHOTO_LENGTH) throw new Error('Image too large');
    prepared.push({ id: randomUUID(), uri: `data:image/jpeg;base64,${base64}` });
  }
  return prepared;
}

function validPost(body) {
  const hasSession = body?.session_id !== undefined && body.session_id !== null;
  const message = body?.message;
  return (
    ['public', 'private'].includes(body?.visibility) &&
    (body.include_route === undefined || typeof body.include_route === 'boolean') &&
    (!body.include_route || hasSession) &&
    (!hasSession || (typeof body.session_id === 'string' && UUID.test(body.session_id))) &&
    (message === undefined ||
      message === null ||
      (typeof message === 'string' && message.trim().length <= 500)) &&
    (hasSession || (typeof message === 'string' && Boolean(message.trim())))
  );
}

module.exports = async function communityRoutes(app) {
  app.get('/feed', { preHandler: app.authenticate }, async (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    const posts = await db
      .select({
        id: communityPosts.id,
        author_id: communityPosts.userId,
        author_name: users.name,
        author_photo: visibleProfilePhoto(request.user.sub),
        message: communityPosts.message,
        photos: communityPosts.photos,
        route: sql`case when ${communityPosts.includeRoute} then ${sessions.route} else null end`,
        is_owner: sql`${communityPosts.userId} = ${request.user.sub}`,
        visibility: communityPosts.visibility,
        session_id: communityPosts.sessionId,
        created_at: communityPosts.createdAt,
        distance: sessions.distance,
        duration: sessions.duration,
        average_pace: sessions.averagePace,
        likes_count: sql`(select count(*) from post_likes where post_id = ${communityPosts.id})`,
        liked_by_me: sql`exists(select 1 from post_likes where post_id = ${communityPosts.id} and user_id = ${request.user.sub})`,
        comments_count: sql`(select count(*) from post_comments where post_id = ${communityPosts.id} and ${notBlocked(request.user.sub, postComments.userId)})`
      })
      .from(communityPosts)
      .innerJoin(users, eq(communityPosts.userId, users.id))
      .leftJoin(sessions, eq(communityPosts.sessionId, sessions.id))
      .where(canViewPost(request.user.sub))
      .orderBy(
        desc(
          sql`exists(select 1 from user_follows where follower_id = ${request.user.sub} and followed_id = ${communityPosts.userId})`
        ),
        desc(communityPosts.createdAt)
      );
    return successResponse({ posts });
  });

  app.post('/posts', { preHandler: app.authenticate }, async (request, reply) => {
    if (!validPost(request.body))
      return reply
        .status(400)
        .send(errorResponse('VALIDATION_ERROR', 'La publication est invalide.'));
    const inputPhotos = request.body.photos === undefined ? [] : request.body.photos;
    if (!validPhotos(inputPhotos))
      return reply
        .status(400)
        .send(
          errorResponse(
            'VALIDATION_ERROR',
            'Choisis au maximum trois photos JPEG de taille valide.'
          )
        );
    const sessionId = request.body.session_id ?? null;
    if (sessionId) {
      const [session] = await db
        .select({ id: sessions.id })
        .from(sessions)
        .where(
          and(
            eq(sessions.id, sessionId),
            eq(sessions.userId, request.user.sub),
            eq(sessions.status, 'completed')
          )
        )
        .limit(1);
      if (!session)
        return reply
          .status(404)
          .send(errorResponse('SESSION_NOT_FOUND', 'Séance terminée introuvable.'));
    }
    let photos;
    try {
      photos = await preparePhotos(inputPhotos);
    } catch {
      return reply
        .status(400)
        .send(
          errorResponse(
            'VALIDATION_ERROR',
            'Impossible de lire une des photos. Choisis une autre image.'
          )
        );
    }
    const [post] = await db
      .insert(communityPosts)
      .values({
        message: request.body.message?.trim() || null,
        sessionId,
        includeRoute: request.body.include_route === true,
        photos,
        userId: request.user.sub,
        visibility: request.body.visibility
      })
      .onConflictDoNothing()
      .returning();
    if (!post)
      return reply
        .status(409)
        .send(errorResponse('POST_ALREADY_EXISTS', 'Cette séance est déjà publiée.'));
    reply.header('Cache-Control', 'private, no-store');
    return reply.status(201).send(successResponse({ post }));
  });

  app.delete(
    '/posts/:id/photos/:photoId',
    { preHandler: app.authenticate },
    async (request, reply) => {
      const { id, photoId } = request.params;
      if (!UUID.test(id) || !UUID.test(photoId))
        return reply.status(400).send(errorResponse('VALIDATION_ERROR', 'Photo invalide.'));
      const [post] = await db
        .update(communityPosts)
        .set({
          photos: sql`(select coalesce(jsonb_agg(value order by position), '[]'::jsonb) from jsonb_array_elements(${communityPosts.photos}) with ordinality as photo(value, position) where value->>'id' <> ${photoId})`
        })
        .where(and(eq(communityPosts.id, id), eq(communityPosts.userId, request.user.sub)))
        .returning({ id: communityPosts.id });
      if (!post)
        return reply.status(404).send(errorResponse('POST_NOT_FOUND', 'Publication introuvable.'));
      return successResponse({ removed: true });
    }
  );

  app.post('/posts/:id/likes', { preHandler: app.authenticate }, async (request, reply) => {
    if (!UUID.test(request.params.id))
      return reply.status(400).send(errorResponse('VALIDATION_ERROR', 'Publication invalide.'));
    if (!(await postExists(request.params.id, request.user.sub)))
      return reply.status(404).send(errorResponse('POST_NOT_FOUND', 'Publication introuvable.'));
    await db
      .insert(postLikes)
      .values({ postId: request.params.id, userId: request.user.sub })
      .onConflictDoNothing();
    return successResponse({ liked: true });
  });

  app.delete('/posts/:id/likes', { preHandler: app.authenticate }, async (request, reply) => {
    if (!UUID.test(request.params.id))
      return reply.status(400).send(errorResponse('VALIDATION_ERROR', 'Publication invalide.'));
    if (!(await postExists(request.params.id, request.user.sub)))
      return reply.status(404).send(errorResponse('POST_NOT_FOUND', 'Publication introuvable.'));
    await db
      .delete(postLikes)
      .where(and(eq(postLikes.postId, request.params.id), eq(postLikes.userId, request.user.sub)));
    return successResponse({ liked: false });
  });

  app.get('/posts/:id/comments', { preHandler: app.authenticate }, async (request, reply) => {
    if (!UUID.test(request.params.id))
      return reply.status(400).send(errorResponse('VALIDATION_ERROR', 'Publication invalide.'));
    if (!(await postExists(request.params.id, request.user.sub)))
      return reply.status(404).send(errorResponse('POST_NOT_FOUND', 'Publication introuvable.'));
    reply.header('Cache-Control', 'private, no-store');
    const comments = await db
      .select({
        id: postComments.id,
        author_id: postComments.userId,
        author_name: users.name,
        author_photo: visibleProfilePhoto(request.user.sub),
        message: postComments.message,
        created_at: postComments.createdAt
      })
      .from(postComments)
      .innerJoin(users, eq(postComments.userId, users.id))
      .where(
        and(
          eq(postComments.postId, request.params.id),
          notBlocked(request.user.sub, postComments.userId)
        )
      )
      .orderBy(asc(postComments.createdAt));
    return successResponse({ comments });
  });

  app.post('/posts/:id/comments', { preHandler: app.authenticate }, async (request, reply) => {
    if (
      !UUID.test(request.params.id) ||
      typeof request.body?.message !== 'string' ||
      !request.body.message.trim() ||
      request.body.message.trim().length > 500
    )
      return reply.status(400).send(errorResponse('VALIDATION_ERROR', 'Commentaire invalide.'));
    if (!(await postExists(request.params.id, request.user.sub)))
      return reply.status(404).send(errorResponse('POST_NOT_FOUND', 'Publication introuvable.'));
    const [comment] = await db
      .insert(postComments)
      .values({
        message: request.body.message.trim(),
        postId: request.params.id,
        userId: request.user.sub
      })
      .returning();
    return reply.status(201).send(successResponse({ comment }));
  });
};
