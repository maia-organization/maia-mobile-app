jest.mock('firebase-admin/app', () => ({
  cert: jest.fn(),
  getApps: () => [],
  initializeApp: jest.fn()
}));
const mockSend = jest.fn();
jest.mock('firebase-admin/messaging', () => ({ getMessaging: () => ({ send: mockSend }) }));

const { env } = require('../config/env');
const { pushEnabled, sendReminder } = require('./reminderPush');

const message = { body: 'Marche', title: 'Maïa', data: { screen: 'WorkoutToday' } };
const android = { token: 'fcm-token', platform: 'android' };
const ios = { token: 'ExpoPushToken[abc]', platform: 'ios' };
const initialFetch = global.fetch;
beforeEach(() => {
  global.fetch = jest.fn();
  env.EXPO_PUSH_ENABLED = true;
  env.EXPO_ACCESS_TOKEN = 'test';
  env.FIREBASE_SERVICE_ACCOUNT_PATH = 'test.json';
});
afterEach(() => {
  global.fetch = initialFetch;
});

test('sends Android via Firebase with Expo-compatible navigation data', async () => {
  expect(pushEnabled('android')).toBe(true);
  await expect(sendReminder(android, message)).resolves.toBe(true);
  expect(mockSend).toHaveBeenCalledWith({
    token: android.token,
    notification: { title: message.title, body: message.body },
    data: { ...message.data, body: JSON.stringify(message.data) },
    android: { ttl: 3600000, notification: { channelId: 'reminders' } }
  });
  expect(fetch).not.toHaveBeenCalled();
});

test('distinguishes invalid FCM tokens from transient errors', async () => {
  mockSend
    .mockRejectedValueOnce({ code: 'messaging/registration-token-not-registered' })
    .mockRejectedValueOnce(new Error('offline'));
  await expect(sendReminder(android, message)).resolves.toBe(false);
  await expect(sendReminder(android, message)).rejects.toThrow('offline');
});

test('sends iOS via Expo Push and handles rejected tickets', async () => {
  expect(pushEnabled('ios')).toBe(true);
  const ticket = (data) => ({ ok: true, json: async () => ({ data }) });
  fetch
    .mockResolvedValueOnce(ticket({ status: 'ok' }))
    .mockResolvedValueOnce(ticket({ status: 'error', details: { error: 'DeviceNotRegistered' } }))
    .mockResolvedValueOnce(ticket({ status: 'error' }))
    .mockResolvedValueOnce({ ok: false });
  await expect(sendReminder(ios, message)).resolves.toBe(true);
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({ to: ios.token, ...message });
  await expect(sendReminder(ios, message)).resolves.toBe(false);
  await expect(sendReminder(ios, message)).rejects.toThrow('refusée');
  await expect(sendReminder(ios, message)).rejects.toThrow('indisponible');
});
