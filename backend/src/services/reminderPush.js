const { cert, getApps, initializeApp } = require('firebase-admin/app');
const { getMessaging } = require('firebase-admin/messaging');

const { env } = require('../config/env');

const ttlSeconds = 3600;

function pushEnabled(platform) {
  return platform === 'ios' ? env.EXPO_PUSH_ENABLED : Boolean(env.FIREBASE_SERVICE_ACCOUNT_PATH);
}

async function sendReminder({ platform, token }, { title, body, data }) {
  if (platform === 'ios') {
    const headers = { 'Content-Type': 'application/json' };
    if (env.EXPO_ACCESS_TOKEN) headers.Authorization = `Bearer ${env.EXPO_ACCESS_TOKEN}`;
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers,
      body: JSON.stringify({ to: token, title, body, data, ttl: ttlSeconds }),
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error('Expo Push indisponible');
    const { data: ticket } = await response.json();
    if (ticket?.details?.error === 'DeviceNotRegistered') return false;
    if (ticket?.status !== 'ok') throw new Error('Notification refusée par Expo');
    return true;
  }

  const app =
    getApps()[0] ||
    initializeApp({
      credential: cert(env.FIREBASE_SERVICE_ACCOUNT_PATH)
    });
  try {
    await getMessaging(app).send({
      token,
      notification: { title, body },
      // expo-notifications décode le champ body JSON en content.data sur Android.
      data: { ...data, body: JSON.stringify(data) },
      android: { ttl: ttlSeconds * 1000, notification: { channelId: 'reminders' } }
    });
    return true;
  } catch (error) {
    if (
      [
        'messaging/registration-token-not-registered',
        'messaging/invalid-registration-token'
      ].includes(error.code)
    )
      return false;
    throw error;
  }
}

module.exports = { pushEnabled, sendReminder };
