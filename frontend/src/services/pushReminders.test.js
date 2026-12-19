import { AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';

import { getNotificationSettings, registerPushDevice, removePushDevice } from './userApi';
import { disconnectPushReminders, syncPushReminders, watchPushReminders } from './pushReminders';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn()
}));
jest.mock('expo-notifications', () => ({
  AndroidImportance: { LOW: 2 },
  setNotificationChannelAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getDevicePushTokenAsync: jest.fn(),
  getExpoPushTokenAsync: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(),
  getLastNotificationResponse: jest.fn(),
  clearLastNotificationResponse: jest.fn(),
  dismissAllNotificationsAsync: jest.fn(),
  unregisterForNotificationsAsync: jest.fn(),
  addPushTokenListener: jest.fn()
}));
jest.mock('./userApi', () => ({
  getNotificationSettings: jest.fn(),
  registerPushDevice: jest.fn(),
  removePushDevice: jest.fn()
}));

const os = Platform.OS;
const settings = { enabled: true, cycle_notifications: true, workout_notifications: false };
const navigation = { navigate: jest.fn() };
const subscription = { remove: jest.fn() };
let cleanup;
let device;
function response(screen) {
  return { notification: { request: { identifier: screen, content: { data: { screen } } } } };
}

beforeEach(() => {
  jest.clearAllMocks();
  Platform.OS = 'android';
  jest.spyOn(AppState, 'addEventListener').mockReturnValue(subscription);
  Notifications.addNotificationResponseReceivedListener.mockReturnValue(subscription);
  Notifications.addPushTokenListener.mockReturnValue(subscription);
  Notifications.getLastNotificationResponse.mockReturnValue(null);
  Notifications.getPermissionsAsync.mockResolvedValue({ granted: true });
  Notifications.getDevicePushTokenAsync.mockResolvedValue({ data: 'native-token' });
  Notifications.getExpoPushTokenAsync.mockResolvedValue({ data: 'ExpoPushToken[ios]' });
  Notifications.dismissAllNotificationsAsync.mockResolvedValue();
  Notifications.unregisterForNotificationsAsync.mockResolvedValue();
  device = null;
  SecureStore.getItemAsync.mockImplementation(async () => device);
  SecureStore.setItemAsync.mockImplementation(async (_, value) => {
    device = value;
  });
  SecureStore.deleteItemAsync.mockImplementation(async () => {
    device = null;
  });
  getNotificationSettings.mockResolvedValue({ settings });
});

afterEach(async () => {
  cleanup?.();
  await disconnectPushReminders();
  Platform.OS = os;
  jest.restoreAllMocks();
});

it('uses the Android native token after permission and transfers it on rotation', async () => {
  Notifications.getPermissionsAsync.mockResolvedValueOnce({ granted: false, canAskAgain: true });
  Notifications.requestPermissionsAsync.mockResolvedValueOnce({ granted: true });
  cleanup = watchPushReminders(navigation);
  const rotate = Notifications.addPushTokenListener.mock.calls[0][0];
  rotate({ data: 'new-token' });
  await syncPushReminders({ enabled: false });
  expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith(
    'reminders',
    expect.any(Object)
  );
  expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  expect(registerPushDevice).toHaveBeenNthCalledWith(
    1,
    expect.objectContaining({ platform: 'android', token: 'native-token' })
  );
  expect(registerPushDevice).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({ token: 'new-token', previous_token: 'native-token' })
  );
  expect(Notifications.getDevicePushTokenAsync).toHaveBeenCalledTimes(1);
  expect(removePushDevice).toHaveBeenCalledWith('new-token');
});

it('never sends APNs tokens to the server and retries after a network error', async () => {
  Platform.OS = 'ios';
  registerPushDevice.mockRejectedValueOnce(new Error('offline'));
  cleanup = watchPushReminders(navigation);
  await expect(syncPushReminders(settings)).resolves.toBe('active');
  expect(registerPushDevice).toHaveBeenCalledTimes(2);
  expect(registerPushDevice).toHaveBeenLastCalledWith(
    expect.objectContaining({ platform: 'ios', token: 'ExpoPushToken[ios]' })
  );
  expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledWith({
    devicePushToken: { data: 'native-token' }
  });
});

it('unlinks a previous device when OS permission is denied', async () => {
  device = 'former';
  Notifications.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: false });
  cleanup = watchPushReminders(navigation);
  await expect(syncPushReminders(settings)).resolves.toBe('denied');
  expect(removePushDevice).toHaveBeenCalledWith('former');
  expect(registerPushDevice).not.toHaveBeenCalled();
  expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
});

it('registers a device for social notifications alone and unlinks it after opt-out', async () => {
  getNotificationSettings.mockResolvedValue({
    settings: { enabled: true, social_notifications: true }
  });
  cleanup = watchPushReminders(navigation);
  await syncPushReminders({ enabled: true, social_notifications: false });
  expect(registerPushDevice).toHaveBeenCalledWith(
    expect.objectContaining({ token: 'native-token' })
  );
  expect(removePushDevice).toHaveBeenCalledWith('native-token');
});

it('opens an opaque social notification from Expo or Android FCM and ignores invalid IDs', () => {
  const first = '912f1f5a-b65b-4b6d-93b0-98abcc442aa6';
  const second = 'b4257815-c644-4ed8-b33c-ddcb97cb9350';
  const cold = response('CommunityPost');
  cold.notification.request.content.data.notificationId = first;
  Notifications.getLastNotificationResponse.mockReturnValue(cold);
  cleanup = watchPushReminders(navigation);
  const tap = Notifications.addNotificationResponseReceivedListener.mock.calls[0][0];
  tap(cold);
  const android = response('android');
  android.notification.request.content.data = {};
  android.notification.request.trigger = {
    remoteMessage: { data: { screen: 'CommunityPost', notificationId: second } }
  };
  tap(android);
  const invalid = response('CommunityPost');
  invalid.notification.request.content.data.notificationId = '../invalid';
  tap(invalid);
  expect(navigation.navigate.mock.calls).toEqual([
    ['SocialNotifications', { notificationId: first }],
    ['SocialNotifications', { notificationId: second }]
  ]);
});

it('handles cold and foreground taps once and ignores arbitrary destinations', () => {
  Notifications.getLastNotificationResponse.mockReturnValue(response('CycleEducation'));
  cleanup = watchPushReminders(navigation);
  const tap = Notifications.addNotificationResponseReceivedListener.mock.calls[0][0];
  tap(response('CycleEducation'));
  tap(response('WorkoutToday'));
  tap(response('Planning'));
  tap(response('ProfileSettings'));
  expect(navigation.navigate.mock.calls).toEqual([
    ['CycleEducation', { currentFirst: true }],
    ['MainTabs', { screen: 'Home' }],
    ['MainTabs', { screen: 'Planning' }]
  ]);
});

it('blocks token and app state callbacks immediately when logging out', async () => {
  cleanup = watchPushReminders(navigation);
  await syncPushReminders(settings);
  registerPushDevice.mockClear();
  const logout = disconnectPushReminders();
  Notifications.addPushTokenListener.mock.calls[0][0]({ data: 'other' });
  AppState.addEventListener.mock.calls[0][1]('active');
  await logout;
  expect(await syncPushReminders(settings)).toBe('inactive');
  expect(registerPushDevice).not.toHaveBeenCalled();
  expect(removePushDevice).toHaveBeenCalledWith('native-token');
});

it('falls back to local revocation and warns when offline', async () => {
  device = 'former';
  removePushDevice.mockRejectedValueOnce(new Error('offline'));
  await expect(disconnectPushReminders()).rejects.toThrow('expiration');
  expect(Notifications.unregisterForNotificationsAsync).toHaveBeenCalled();
  expect(device).toBeNull();
});

it('never asks for native permissions on the web', async () => {
  Platform.OS = 'web';
  cleanup = watchPushReminders(navigation);
  expect(await syncPushReminders(settings)).toBe('web');
  expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
});
