import { API_URL } from '../config/env';
import { getAuthToken } from './authStorage';

async function requestUser(path, options = {}) {
  const token = await getAuthToken();
  // Bodiless requests must not declare JSON: Fastify rejects empty JSON bodies with a 400.
  const contentType = options.body === undefined ? {} : { 'Content-Type': 'application/json' };
  let response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...contentType,
        ...options.headers
      }
    });
  } catch {
    throw new Error("Impossible de joindre l'API Maïa. Vérifie que la preview est bien lancée.");
  }

  if (response.ok && response.status === 204) return undefined;

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error("L'API Maïa a renvoyé une réponse inattendue. Réessaie dans un instant.");
  }

  if (!response.ok || !result.success) {
    const error = new Error(result.error?.message || 'Une erreur est survenue.');
    error.code = result.error?.code;
    throw error;
  }

  return result.data;
}

export function getProfile() {
  return requestUser('/users/me');
}

export function updateProfile(payload) {
  return requestUser('/users/me', {
    body: JSON.stringify(payload),
    method: 'PUT'
  });
}

export function updateProfilePhoto(photo) {
  return requestUser('/users/me/photo', { body: JSON.stringify({ photo }), method: 'PUT' });
}

export function deleteAccount() {
  return requestUser('/users/me', { method: 'DELETE' });
}

export function getCycleView() {
  return requestUser('/cycle/view');
}

export function getCycleContext() {
  return requestUser('/cycle/context');
}

export function updateCycleContext(payload) {
  return requestUser('/cycle/context', { body: JSON.stringify(payload), method: 'PUT' });
}

export function saveMood(date, mood) {
  return requestUser(`/cycle/moods/${date}`, { body: JSON.stringify({ mood }), method: 'PUT' });
}

export function removeMood(date) {
  return requestUser(`/cycle/moods/${date}`, { method: 'DELETE' });
}

export function getTodayWorkout() {
  return requestUser('/workouts/today');
}

export function getCommunityFeed() {
  return requestUser('/community/feed');
}

export function createCommunityPost(payload) {
  return requestUser('/community/posts', { body: JSON.stringify(payload), method: 'POST' });
}

export function removeCommunityPhoto(postId, photoId) {
  return requestUser(`/community/posts/${postId}/photos/${photoId}`, { method: 'DELETE' });
}

export function likeCommunityPost(postId) {
  return requestUser(`/community/posts/${postId}/likes`, { method: 'POST' });
}

export function unlikeCommunityPost(postId) {
  return requestUser(`/community/posts/${postId}/likes`, { method: 'DELETE' });
}

export function getCommunityComments(postId) {
  return requestUser(`/community/posts/${postId}/comments`);
}

export function commentCommunityPost(postId, message) {
  return requestUser(`/community/posts/${postId}/comments`, {
    body: JSON.stringify({ message }),
    method: 'POST'
  });
}

export function getMessageMembers() {
  return requestUser('/messages/members');
}

export function waitForMessageChanges(cursor, signal) {
  return requestUser(`/messages/changes?cursor=${encodeURIComponent(cursor)}`, { signal });
}

export function getConversations(signal) {
  return requestUser('/messages/conversations', { signal });
}

export function createConversation(recipientId) {
  return requestUser('/messages/conversations', {
    body: JSON.stringify({ recipient_id: recipientId }),
    method: 'POST'
  });
}

export function getConversationMessages(conversationId, signal) {
  return requestUser(`/messages/conversations/${conversationId}/messages`, { signal });
}

export function markConversationNotificationsRead(conversationId, messageIds, signal) {
  return requestUser(`/messages/conversations/${conversationId}/notifications/read`, {
    body: JSON.stringify({ message_ids: messageIds }),
    signal,
    method: 'PUT'
  });
}

export function sendConversationMessage(conversationId, message) {
  return requestUser(`/messages/conversations/${conversationId}/messages`, {
    body: JSON.stringify({ message }),
    method: 'POST'
  });
}

export function getRunningGroups() {
  return requestUser('/groups');
}

export function createRunningGroup(payload) {
  return requestUser('/groups', { body: JSON.stringify(payload), method: 'POST' });
}

export function joinRunningGroup(groupId) {
  return requestUser(`/groups/${groupId}/join`, { method: 'POST' });
}

export function leaveRunningGroup(groupId) {
  return requestUser(`/groups/${groupId}/members/me`, { method: 'DELETE' });
}

export function getRunningGroupMembers(groupId) {
  return requestUser(`/groups/${groupId}/members`);
}

export function getRunningGroupFeed(groupId) {
  return requestUser(`/groups/${groupId}/feed`);
}

export function createRunningGroupPost(groupId, message) {
  return requestUser(`/groups/${groupId}/feed`, {
    body: JSON.stringify({ message }),
    method: 'POST'
  });
}
export function getFollows() {
  return requestUser('/follows');
}
export function followUser(id) {
  return requestUser(`/follows/${id}`, { method: 'POST' });
}
export function unfollowUser(id) {
  return requestUser(`/follows/${id}`, { method: 'DELETE' });
}
export function reportCommunityPost(postId, reason) {
  return requestUser('/moderation/reports', {
    body: JSON.stringify({ post_id: postId, reason }),
    method: 'POST'
  });
}
export function blockCommunityUser(id) {
  return requestUser(`/moderation/blocks/${id}`, { method: 'POST' });
}

export function adaptTodayWorkout(payload) {
  return requestUser('/workouts/today', { body: JSON.stringify(payload), method: 'PUT' });
}

export function getSymptoms() {
  return requestUser('/symptoms');
}

export function saveTodaySymptoms(symptoms) {
  return requestUser('/symptoms/today', {
    body: JSON.stringify({ symptoms }),
    method: 'PUT'
  });
}

export function getStats() {
  return requestUser('/stats/me');
}

export function getWeeklyGoal() {
  return requestUser('/goals/weekly');
}

export function saveWeeklyGoal(payload) {
  return requestUser('/goals/weekly', { body: JSON.stringify(payload), method: 'PUT' });
}

export function getSessionHistory(offset = 0) {
  return requestUser(`/sessions?limit=50&offset=${offset}`);
}

export function getPlanning(weekStart) {
  return requestUser(`/planning?week_start=${weekStart}`);
}

export function createPlannedWorkout(payload) {
  return requestUser('/planning', { body: JSON.stringify(payload), method: 'POST' });
}

export function movePlannedWorkout(id, plannedDate) {
  return requestUser(`/planning/${id}`, {
    body: JSON.stringify({ planned_date: plannedDate }),
    method: 'PUT'
  });
}

export function deletePlannedWorkout(id) {
  return requestUser(`/planning/${id}`, { method: 'DELETE' });
}

export function startSession(payload) {
  return requestUser('/sessions/start', {
    method: 'POST',
    ...(payload ? { body: JSON.stringify(payload) } : {})
  });
}

export function stopSession(sessionId, coordinates, stepResults) {
  return requestUser('/sessions/stop', {
    body: JSON.stringify({ coordinates, session_id: sessionId, step_results: stepResults }),
    method: 'POST'
  });
}

export function completeSession(sessionId) {
  return requestUser(`/sessions/${sessionId}/complete`, { method: 'PUT' });
}

export function discardSession(sessionId) {
  return requestUser(`/sessions/${sessionId}/discard`, { method: 'DELETE' });
}

export function saveSessionFeedback(sessionId, feedback) {
  return requestUser(`/sessions/${sessionId}/feedback`, {
    body: JSON.stringify(feedback),
    method: 'PUT'
  });
}

export function updateCycle(payload) {
  return requestUser('/cycle', {
    body: JSON.stringify(payload),
    method: 'PUT'
  });
}

export function getSocialNotifications() {
  return requestUser('/notifications/social');
}

export function openSocialNotification(id) {
  return requestUser(`/notifications/social/${encodeURIComponent(id)}/read`, { method: 'PUT' });
}

export function getNotificationSettings() {
  return requestUser('/notifications/settings');
}

export function updateNotificationSettings(payload) {
  return requestUser('/notifications/settings', {
    body: JSON.stringify(payload),
    method: 'PUT'
  });
}

export function registerPushDevice(device) {
  return requestUser('/notifications/device', { body: JSON.stringify(device), method: 'PUT' });
}

export function removePushDevice(token) {
  return requestUser('/notifications/device', {
    body: JSON.stringify({ token }),
    method: 'DELETE'
  });
}

export function getPrivacySettings() {
  return requestUser('/privacy/settings');
}
export function updatePrivacySettings(payload) {
  return requestUser('/privacy/settings', { body: JSON.stringify(payload), method: 'PUT' });
}

export function updatePlannedWorkout(id, payload) {
  return requestUser(`/planning/${id}`, { body: JSON.stringify(payload), method: 'PUT' });
}

export const getRunningPreferences = () => requestUser('/users/me/running-preferences');
export const saveRunningPreferences = (payload) =>
  requestUser('/users/me/running-preferences', { method: 'PUT', body: JSON.stringify(payload) });
export const getSessionRoute = (id) => requestUser(`/sessions/${id}/route`);
export const deleteSessionRoute = (id) =>
  requestUser(`/sessions/${id}/route`, { method: 'DELETE' });

export function getProgress(period = 'week') {
  return requestUser(`/stats/progress?period=${encodeURIComponent(period)}`);
}

export function getSessionDetail(id) {
  return requestUser(`/sessions/${encodeURIComponent(id)}`);
}

export function deleteSession(id) {
  return requestUser(`/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function getRaceGoal() {
  return requestUser('/goals/race');
}
export function saveRaceGoal(payload) {
  return requestUser('/goals/race', { body: JSON.stringify(payload), method: 'PUT' });
}
export function deleteRaceGoal() {
  return requestUser('/goals/race', { method: 'DELETE' });
}
