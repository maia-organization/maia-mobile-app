const { EventEmitter } = require('node:events');
const { createMessageChanges } = require('./messageChanges');

describe('message changes', () => {
  let changes;
  beforeEach(() => {
    jest.useFakeTimers();
    changes = createMessageChanges();
  });
  afterEach(() => {
    changes.close();
    jest.useRealTimers();
  });

  test('wakes every session of a recipient and no other account', async () => {
    const first = changes.cursorFor('recipient');
    const other = changes.cursorFor('other');
    const sessions = [1, 2].map(() => changes.wait('recipient', first, new EventEmitter()));
    const unrelated = changes.wait('other', other, new EventEmitter());
    changes.publish('recipient');
    const latest = changes.cursorFor('recipient');
    expect(latest).not.toBe(first);
    expect(await Promise.all(sessions)).toEqual([latest, latest]);
    expect(changes.cursorFor('other')).toBe(other);
    jest.advanceTimersByTime(25000);
    expect(await unrelated).toBe(other);
  });

  test('resynchronizes after a gap, account switch, restart or idle expiry', async () => {
    const first = changes.cursorFor('recipient');
    changes.publish('recipient');
    const current = changes.cursorFor('recipient');
    expect(await changes.wait('recipient', first, new EventEmitter())).toBe(current);
    expect(await changes.wait('other', current, new EventEmitter())).not.toBe(current);
    changes.close();
    const restarted = await changes.wait('recipient', current, new EventEmitter());
    expect(restarted).not.toBe(current);
    jest.advanceTimersByTime(60000);
    expect(await changes.wait('recipient', restarted, new EventEmitter())).not.toBe(restarted);
  });

  test('bounds concurrent waits and frees a slot immediately on disconnect', async () => {
    const cursor = changes.cursorFor('recipient');
    const clients = Array.from({ length: 8 }, () => new EventEmitter());
    const waits = clients.map((client) => changes.wait('recipient', cursor, client));
    expect(changes.wait('recipient', cursor, new EventEmitter())).toBeNull();
    clients[0].emit('close');
    expect(clients[0].listenerCount('close')).toBe(0);
    const connected = changes.wait('recipient', cursor, new EventEmitter());
    changes.publish('recipient');
    expect(await connected).toBe(changes.cursorFor('recipient'));
    await Promise.all(waits);
  });
});
