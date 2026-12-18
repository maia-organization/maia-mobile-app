const { and, eq, or, sql } = require('drizzle-orm');

const { db } = require('../db');
const { communityPosts } = require('../db/schema');

function notBlocked(userId, authorId) {
  return sql`not exists(
    select 1 from blocked_users
    where (blocker_id = ${userId} and blocked_id = ${authorId})
       or (blocker_id = ${authorId} and blocked_id = ${userId})
  )`;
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

module.exports = { canViewPost, notBlocked, postExists };
