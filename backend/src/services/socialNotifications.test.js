const mockDb = {
  transaction: (run) => run(mockDb),
  select: jest.fn(),
  insert: jest.fn().mockReturnThis(),
  values: jest.fn().mockReturnThis(),
  returning: jest.fn(),
  delete: jest.fn().mockReturnThis(),
  where: jest.fn()
};
jest.mock('../db', () => ({ db: mockDb }));
jest.mock('./reminderPush', () => ({ pushEnabled: jest.fn(), sendReminder: jest.fn() }));

const { pushDevices, socialNotifications } = require('../db/schema');
const { pushEnabled, sendReminder } = require('./reminderPush');
const { saveInteraction, sendSocialPush } = require('./socialNotifications');

const request = { params: { id: 'post' }, user: { sub: 'actor' }, log: { warn: jest.fn() } };
const device = { userId: 'owner', token: 'token', platform: 'android' };

function query(rows) {
  return {
    from: jest.fn().mockReturnThis(),
    innerJoin: jest.fn().mockReturnThis(),
    where: () => rows
  };
}

function post(ownerId = 'owner') {
  mockDb.select.mockReturnValueOnce(query({ limit: async () => [{ ownerId }] }));
}

beforeEach(() => {
  jest.clearAllMocks();
  pushEnabled.mockReturnValue(true);
  sendReminder.mockResolvedValue(true);
  mockDb.returning.mockResolvedValue([{ id: 'notification' }]);
  mockDb.select.mockReturnValue(query([device]));
});

test.each([
  ['actor', [{ id: 'comment' }]],
  ['owner', []]
])('skips self-interactions and duplicate likes (%s)', async (ownerId, rows) => {
  post(ownerId);
  await saveInteraction(request, async () => rows);
  expect(mockDb.insert).not.toHaveBeenCalled();
  expect(mockDb.select).toHaveBeenCalledTimes(1);
});

test('saves the interaction without creating a notification when preferences exclude it', async () => {
  post();
  mockDb.select.mockReturnValueOnce(query([]));
  const result = await saveInteraction(request, async () => [{ id: 'comment' }]);
  expect(result.interaction.id).toBe('comment');
  expect(mockDb.insert).not.toHaveBeenCalled();
  expect(sendReminder).not.toHaveBeenCalled();
});

test('a provider failure preserves the comment and the notification, with no sensitive content logged', async () => {
  post();
  mockDb.select.mockReturnValueOnce(query([{ id: 'owner' }]));
  sendReminder.mockRejectedValueOnce(new Error('private token'));
  const result = await saveInteraction(request, async () => [
    { id: 'comment', message: 'private' }
  ]);
  expect(result.interaction.id).toBe('comment');
  expect(mockDb.insert).toHaveBeenCalledWith(socialNotifications);
  expect(mockDb.values).toHaveBeenCalledWith({
    postId: 'post',
    actorId: 'actor',
    commentId: 'comment'
  });
  await new Promise((resolve) => setImmediate(resolve));
  expect(sendReminder).toHaveBeenCalledWith(device, {
    title: 'Maïa',
    body: 'Tu as une nouvelle notification dans la communauté.',
    data: { screen: 'CommunityPost', notificationId: 'notification' }
  });
  expect(request.log.warn).toHaveBeenCalledWith('Échec de l’envoi d’une notification sociale');
  expect(mockDb.delete).not.toHaveBeenCalled();
});

test('does not send if consent was withdrawn before delivery or transport is disabled', async () => {
  mockDb.select.mockReturnValueOnce(query([]));
  await sendSocialPush('notification');
  pushEnabled.mockReturnValue(false);
  await sendSocialPush('notification');
  expect(sendReminder).not.toHaveBeenCalled();
});

test('removes only rejected tokens while sending to all eligible devices', async () => {
  const other = { ...device, token: 'other', platform: 'ios' };
  mockDb.select.mockReturnValueOnce(query([device, other]));
  sendReminder.mockResolvedValueOnce(false);
  await sendSocialPush('notification');
  expect(sendReminder).toHaveBeenCalledTimes(2);
  expect(mockDb.delete).toHaveBeenCalledTimes(1);
  expect(mockDb.delete).toHaveBeenCalledWith(pushDevices);
});
