const { and, eq, or, sql } = require('drizzle-orm');

const { db } = require('../db');
const { communityPosts, postComments, sessions, users } = require('../db/schema');

function notBlocked(userId, authorId) {
  return sql`not exists(
    select 1 from blocked_users
    where (blocker_id = ${userId} and blocked_id = ${authorId})
       or (blocker_id = ${authorId} and blocked_id = ${userId})
  )`;
}

// A missing privacy setting is private, matching the profile settings screen.
function visibleProfilePhoto(viewerId) {
  return sql`case when ${users.id} = ${viewerId} or (
    ${notBlocked(viewerId, users.id)} and exists (
      select 1 from privacy_settings
      where user_id = ${users.id} and (
        profile_visibility = 'public' or (profile_visibility = 'followers' and exists (
          select 1 from user_follows where follower_id = ${viewerId} and followed_id = ${users.id}
        ))
      )
    )
  ) then ${users.profilePhoto} else null end`;
}

function canViewPost(userId) {
  return and(
    or(eq(communityPosts.visibility, 'public'), eq(communityPosts.userId, userId)),
    notBlocked(userId, communityPosts.userId)
  );
}

async function postExists(postId, userId) {
  const [post] = await db
    .select({ id: communityPosts.id })
    .from(communityPosts)
    .where(and(eq(communityPosts.id, postId), canViewPost(userId)))
    .limit(1);
  return Boolean(post);
}

function visiblePosts(connection, viewerId, postId) {
  return connection
    .select({
      id: communityPosts.id,
      author_id: communityPosts.userId,
      author_name: users.name,
      author_photo: visibleProfilePhoto(viewerId),
      message: communityPosts.message,
      photos: communityPosts.photos,
      route: sql`case when ${communityPosts.includeRoute} then ${sessions.route} else null end`,
      is_owner: sql`${communityPosts.userId} = ${viewerId}`,
      visibility: communityPosts.visibility,
      session_id: communityPosts.sessionId,
      created_at: communityPosts.createdAt,
      distance: sessions.distance,
      duration: sessions.duration,
      average_pace: sessions.averagePace,
      likes_count: sql`(select count(*) from post_likes where post_id = ${communityPosts.id})`,
      liked_by_me: sql`exists(select 1 from post_likes where post_id = ${communityPosts.id} and user_id = ${viewerId})`,
      comments_count: sql`(select count(*) from post_comments where post_id = ${communityPosts.id} and ${notBlocked(viewerId, postComments.userId)})`
    })
    .from(communityPosts)
    .innerJoin(users, eq(communityPosts.userId, users.id))
    .leftJoin(sessions, eq(communityPosts.sessionId, sessions.id))
    .where(and(canViewPost(viewerId), postId ? eq(communityPosts.id, postId) : undefined));
}

module.exports = { canViewPost, notBlocked, postExists, visiblePosts, visibleProfilePhoto };
