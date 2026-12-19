import { AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';

import { getNotificationSettings, registerPushDevice, removePushDevice } from './userApi';

const deviceKey = 'maia.pushToken';
let pending = Promise.resolve();
let currentSession = null;

// Sérialiser rotation, changement de préférences et déconnexion pour éviter qu’un
// enregistrement tardif ne réactive l’ancien appareil.
function enqueue(operation) {
  const result = pending.then(operation);
  pending = result.catch(() => {});
  return result;
}

async function unlinkDevice() {
  const token = await SecureStore.getItemAsync(deviceKey);
  if (!token) return;
  await removePushDevice(token);
  await SecureStore.deleteItemAsync(deviceKey);
}

async function permission(ask) {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Rappels Maïa',
      importance: Notifications.AndroidImportance.LOW
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || !ask || !current.canAskAgain) return current.granted;
  return (await Notifications.requestPermissionsAsync()).granted;
}

export function syncPushReminders(settings, ask = true, devicePushToken) {
  const session = currentSession;
  return enqueue(async () => {
    if (Platform.OS === 'web') return 'web';
    if (!session || session !== currentSession) return 'inactive';
    const preferences = settings || (await getNotificationSettings()).settings;
    if (
      !preferences.enabled ||
      !(
        preferences.workout_notifications ||
        preferences.cycle_notifications ||
        preferences.social_notifications
      )
    ) {
      await unlinkDevice();
      return 'inactive';
    }
    if (!(await permission(ask))) {
      await unlinkDevice();
      return 'denied';
    }
    const nativeToken = devicePushToken || (await Notifications.getDevicePushTokenAsync());
    const { data: token } =
      Platform.OS === 'ios'
        ? await Notifications.getExpoPushTokenAsync({ devicePushToken: nativeToken })
        : nativeToken;
    const previous = await SecureStore.getItemAsync(deviceKey);
    if (session !== currentSession) return 'inactive';
    if (devicePushToken && previous === token) return 'active';
    await registerPushDevice({
      platform: Platform.OS,
      token,
      time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      ...(previous && previous !== token && { previous_token: previous })
    });
    await SecureStore.setItemAsync(deviceKey, token);
    return 'active';
  });
}

export function disconnectPushReminders() {
  currentSession = null;
  return enqueue(async () => {
    if (Platform.OS === 'web') return;
    Notifications.clearLastNotificationResponse();
    await Notifications.dismissAllNotificationsAsync().catch(() => {});
    try {
      await unlinkDevice();
    } catch {
      await Notifications.unregisterForNotificationsAsync().catch(() => {});
      await SecureStore.deleteItemAsync(deviceKey);
      throw new Error(
        'Certains rappels peuvent encore arriver sur cet appareil jusqu’à expiration de la session.'
      );
    }
  });
}

export function watchPushReminders(navigation) {
  if (Platform.OS === 'web') return;
  const session = {};
  currentSession = session;
  let handled;
  function open(response) {
    const request = response?.notification?.request;
    if (session !== currentSession || !request || request.identifier === handled) return;
    handled = request.identifier;
    const data = request.content.data?.screen
      ? request.content.data
      : request.trigger?.remoteMessage?.data;
    const { screen, notificationId } = data || {};
    Notifications.clearLastNotificationResponse();
    if (
      screen === 'CommunityPost' &&
      typeof notificationId === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        notificationId
      )
    ) {
      navigation.navigate('SocialNotifications', { notificationId });
    } else if (screen === 'CycleEducation') {
      navigation.navigate('CycleEducation', { currentFirst: true });
    } else if (screen === 'WorkoutToday' || screen === 'Planning') {
      navigation.navigate('MainTabs', { screen: screen === 'Planning' ? 'Planning' : 'Home' });
    }
  }
  const taps = Notifications.addNotificationResponseReceivedListener(open);
  open(Notifications.getLastNotificationResponse());
  const rotation = Notifications.addPushTokenListener((token) => {
    if (session === currentSession) void syncPushReminders(null, false, token);
  });
  const state = AppState.addEventListener('change', (next) => {
    if (session === currentSession && next === 'active') void syncPushReminders(null, false);
  });
  void syncPushReminders();
  return () => {
    if (currentSession === session) currentSession = null;
    taps.remove();
    rotation.remove();
    state.remove();
  };
}
