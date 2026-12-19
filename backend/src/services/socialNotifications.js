const { and, eq, gt, isNull, sql } = require('drizzle-orm');
const { db } = require('../db');
const {
  communityPosts,
  notificationSettings,
  pushDevices,
  socialNotifications,
  users
} = require('../db/schema');
const { canViewPost } = require('./community');
const push = require('./reminderPush');

function socialEnabled() {
  return and(
    eq(users.notificationEnabled, true),
    eq(notificationSettings.socialNotifications, true)
  );
}

function visibleNotification(recipientId) {
  return and(eq(communityPosts.userId, recipientId), canViewPost(socialNotifications.actorId));
}

async function sendSocialPush(notificationId) {
  // Recheck preferences, visibility and device ownership after the interaction commits.
  const devices = await db
    .select({
      token: pushDevices.token,
      platform: pushDevices.platform,
      userId: pushDevices.userId
    })
    .from(socialNotifications)
    .innerJoin(communityPosts, eq(communityPosts.id, socialNotifications.postId))
    .innerJoin(users, eq(users.id, communityPosts.userId))
    .innerJoin(notificationSettings, eq(notificationSettings.userId, users.id))
    .innerJoin(pushDevices, eq(pushDevices.userId, users.id))
    .where(
      and(
        eq(socialNotifications.id, notificationId),
        isNull(socialNotifications.readAt),
        visibleNotification(pushDevices.userId),
        socialEnabled(),
        gt(pushDevices.expiresAt, sql`now()`)
      )
    );

  await Promise.all(
    devices.map(async (device) => {
      if (!push.pushEnabled(device.platform)) return;
      const sent = await push.sendReminder(device, {
        title: 'Maïa',
        body: 'Tu as une nouvelle notification dans la communauté.',
        data: { screen: 'CommunityPost', notificationId }
      });
      if (!sent) {
        await db
          .delete(pushDevices)
          .where(and(eq(pushDevices.token, device.token), eq(pushDevices.userId, device.userId)));
      }
    })
  );
}

async function saveInteraction(request, insert) {
  const postId = request.params.id;
  const actorId = request.user.sub;
  const result = await db.transaction(async (tx) => {
    const [post] = await tx
      .select({ ownerId: communityPosts.userId })
      .from(communityPosts)
      .where(and(eq(communityPosts.id, postId), canViewPost(actorId)))
      .limit(1);
    if (!post) return null;
    const [interaction] = await insert(tx, { postId, userId: actorId });
    // ON CONFLICT DO NOTHING returns no row for an existing like.
    if (!interaction || actorId === post.ownerId) return { interaction };
    const [recipient] = await tx
      .select({ id: users.id })
      .from(users)
      .innerJoin(notificationSettings, eq(notificationSettings.userId, users.id))
      .where(and(eq(users.id, post.ownerId), socialEnabled()));
    if (!recipient) return { interaction };
    const [notification] = await tx
      .insert(socialNotifications)
      .values({ postId, actorId, commentId: interaction.id })
      .returning({ id: socialNotifications.id });
    return { interaction, notification };
  });

  if (result?.notification) {
    void sendSocialPush(result.notification.id).catch(() => {
      request.log.warn('Échec de l’envoi d’une notification sociale');
    });
  }
  return result;
}

module.exports = { saveInteraction, visibleNotification, sendSocialPush };
