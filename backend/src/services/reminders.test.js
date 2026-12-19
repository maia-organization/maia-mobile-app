const mockDb = {
  select: jest.fn(),
  update: jest.fn().mockReturnThis(),
  set: jest.fn().mockReturnThis(),
  delete: jest.fn().mockReturnThis(),
  where: jest.fn().mockReturnThis(),
  returning: jest.fn()
};
jest.mock('../db', () => ({ db: mockDb }));
jest.mock('./todayRecommendation', () => ({ getTodayRecommendation: jest.fn() }));
jest.mock('./reminderPush', () => ({ pushEnabled: jest.fn(), sendReminder: jest.fn() }));
const { getTodayRecommendation } = require('./todayRecommendation');
const { pushEnabled, sendReminder } = require('./reminderPush');
const { buildReminder, dueDate, runReminders, startReminderWorker } = require('./reminders');

const device = {
  token: 'token',
  userId: 'id',
  timeZone: 'Europe/Paris',
  preferredTime: 18,
  cycleNotifications: true,
  workoutNotifications: false,
  lastSent: null,
  cycleStartDate: '2026-01-01',
  cycleLength: 32,
  periodLength: 7
};
const now = new Date('2026-01-01T17:00:00Z');

function rows(data) {
  return {
    from: jest.fn().mockReturnThis(),
    innerJoin: jest.fn().mockReturnThis(),
    where: async () => data
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  pushEnabled.mockReturnValue(true);
  mockDb.select.mockReturnValue(rows([device]));
  mockDb.returning.mockResolvedValue([device]);
  sendReminder.mockResolvedValue(true);
});

test('handles local midnight, repeated hour and a changed preferred time', () => {
  const local = { ...device, preferredTime: 0 };
  expect(dueDate(local, new Date('2026-06-01T22:00Z'))).toBe('2026-06-02');
  expect(dueDate(local, now)).toBeNull();
  const winter = { ...device, preferredTime: 2 };
  expect(dueDate(winter, new Date('2026-10-25T00:00Z'))).toBe('2026-10-25');
  expect(dueDate({ ...winter, lastSent: '2026-10-25' }, new Date('2026-10-25T01:00Z'))).toBeNull();
});

test('limits advice to first days of personalised phases and respects category settings', async () => {
  expect(await buildReminder(device, '2025-12-31')).toBeNull();
  expect(await buildReminder(device, '2026-01-07')).toBeNull();
  expect((await buildReminder(device, '2026-01-08')).body).toContain('échauffement');
  expect((await buildReminder(device, '2026-01-18')).body).toContain('rythme');
  expect((await buildReminder(device, '2026-02-02')).body).toContain('repos');
  expect(await buildReminder({ ...device, cycleNotifications: false }, '2026-01-01')).toBeNull();
  expect(getTodayRecommendation).not.toHaveBeenCalled();
});

test('combines the personalised recommendation and advice or falls back to motivation', async () => {
  const profile = { ...device, workoutNotifications: true };
  mockDb.select.mockReturnValue(rows([]));
  getTodayRecommendation.mockResolvedValueOnce({
    storedRecommendation: { title: 'Marche', duration: 35 }
  });
  const result = await buildReminder(profile, '2026-01-01');
  expect(result.body).toContain('Marche · 35 min.');
  expect(result.body).toContain('repos');
  expect(result.data.screen).toBe('CycleEducation');
  expect(getTodayRecommendation).toHaveBeenCalledWith(device.userId, new Date('2026-01-01'));
  const fallback = await buildReminder(profile, '2026-01-02');
  expect(fallback.body).toContain('moment pour toi');
  expect(fallback.data.screen).toBe('WorkoutToday');
  mockDb.select.mockReturnValue(rows([{ title: 'Fractionné', duration: 25 }]));
  expect((await buildReminder(profile, '2026-01-02')).data.screen).toBe('Planning');
});

test('skips claimed devices, off-hour reminders, non-key days and disabled transport', async () => {
  mockDb.returning.mockResolvedValueOnce([]);
  await runReminders(now);
  await runReminders(new Date('2026-01-01T08:00Z'));
  await runReminders(new Date('2026-01-03T17:00Z'));
  pushEnabled.mockReturnValue(false);
  await runReminders(now);
  expect(sendReminder).not.toHaveBeenCalled();
});

test('only releases failed claims, clears invalid tokens and isolates failures', async () => {
  mockDb.select.mockReturnValue(rows([device, device, device]));
  sendReminder.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(false);
  expect(await runReminders(now)).toBe(1);
  expect(sendReminder).toHaveBeenCalledTimes(3);
  expect(mockDb.set).toHaveBeenCalledWith({ lastSent: null });
  expect(mockDb.delete).toHaveBeenCalledTimes(2);
});

test('starts immediately, retries every minute and unregisters at shutdown', async () => {
  jest.useFakeTimers({ now });
  try {
    const app = { addHook: jest.fn(), log: { warn: jest.fn(), error: jest.fn() } };
    pushEnabled.mockReturnValue(false);
    startReminderWorker(app);
    expect(app.addHook).not.toHaveBeenCalled();
    pushEnabled.mockReturnValue(true);
    mockDb.select.mockImplementationOnce(() => {
      throw new Error('offline');
    });
    sendReminder.mockRejectedValueOnce(new Error('push failure'));
    startReminderWorker(app);
    await jest.advanceTimersByTimeAsync(120000);
    expect(app.log.error).toHaveBeenCalledTimes(1);
    expect(app.log.warn).toHaveBeenCalledTimes(1);
    expect(sendReminder).toHaveBeenCalledTimes(2);
    await app.addHook.mock.calls[0][1]();
    await jest.advanceTimersByTimeAsync(60000);
    expect(sendReminder).toHaveBeenCalledTimes(2);
  } finally {
    jest.useRealTimers();
  }
});
