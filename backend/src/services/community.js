const { and, eq, or, sql } = require('drizzle-orm');

const { db } = require('../db');
const { communityPosts, users } = require('../db/schema');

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

module.exports = { canViewPost, notBlocked, postExists, visibleProfilePhoto };
