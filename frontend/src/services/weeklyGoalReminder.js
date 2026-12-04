import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const reminderId = 'weekly-goal-reminder';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true
    })
  });
}

export async function syncWeeklyGoalReminder(enabled) {
  if (Platform.OS === 'web') return !enabled;

  await Notifications.cancelScheduledNotificationAsync(reminderId);
  if (!enabled) return true;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(reminderId, {
      importance: Notifications.AndroidImportance.DEFAULT,
      name: 'Objectif hebdomadaire'
    });
  }

  const current = await Notifications.getPermissionsAsync();
  const permissions = current.granted ? current : await Notifications.requestPermissionsAsync();
  if (!permissions.granted) return false;

  await Notifications.scheduleNotificationAsync({
    identifier: reminderId,
    content: {
      title: 'Ton objectif de la semaine',
      body: 'Retrouve ta progression dans les statistiques de Maïa.'
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      channelId: reminderId,
      weekday: 6,
      hour: 18,
      minute: 0
    }
  });
  return true;
}
