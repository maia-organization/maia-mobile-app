import * as Notifications from 'expo-notifications';

import { syncWeeklyGoalReminder } from './weeklyGoalReminder';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3 },
  SchedulableTriggerInputTypes: { WEEKLY: 'weekly' },
  cancelScheduledNotificationAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  setNotificationHandler: jest.fn()
}));

describe('weekly goal reminders', () => {
  beforeEach(() => jest.clearAllMocks());

  it('replaces the local reminder with a Friday notification', async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ granted: true });

    await expect(syncWeeklyGoalReminder(true)).resolves.toBe(true);

    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(
      'weekly-goal-reminder'
    );
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: 'weekly-goal-reminder',
        trigger: expect.objectContaining({ type: 'weekly', weekday: 6, hour: 18, minute: 0 })
      })
    );
  });

  it('does not schedule if the permission is denied', async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ granted: false });
    Notifications.requestPermissionsAsync.mockResolvedValue({ granted: false });

    await expect(syncWeeklyGoalReminder(true)).resolves.toBe(false);
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('cancels the reminder when disabled', async () => {
    await expect(syncWeeklyGoalReminder(false)).resolves.toBe(true);
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(
      'weekly-goal-reminder'
    );
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
});
