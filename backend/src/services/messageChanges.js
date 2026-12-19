const { randomUUID } = require('node:crypto');

// Each API instance holds only recent cursors and open requests, never message data.
// Expiry or a process restart creates a different cursor, forcing a fresh snapshot.
function createMessageChanges() {
  const inboxes = new Map();

  function inboxFor(userId) {
    let inbox = inboxes.get(userId);
    if (!inbox) {
      inbox = { cursor: randomUUID(), waiters: new Set() };
      inboxes.set(userId, inbox);
    }
    clearTimeout(inbox.expiry);
    inbox.expiry = setTimeout(() => inboxes.delete(userId), 60_000).unref();
    return inbox;
  }

  function publish(userId) {
    const inbox = inboxes.get(userId);
    if (!inbox) return;
    inbox.cursor = randomUUID();
    for (const finish of inbox.waiters) finish();
  }

  function wait(userId, cursor, response) {
    const inbox = inboxFor(userId);
    if (inbox.cursor !== cursor || response.destroyed) return inbox.cursor;
    if (inbox.waiters.size >= 8) return null;

    return new Promise((resolve) => {
      const finish = () => {
        clearTimeout(timeout);
        response.off('close', finish);
        inbox.waiters.delete(finish);
        resolve(inbox.cursor);
      };
      const timeout = setTimeout(finish, 25_000);
      response.once('close', finish);
      inbox.waiters.add(finish);
    });
  }

  function close() {
    for (const inbox of inboxes.values()) {
      clearTimeout(inbox.expiry);
      for (const finish of inbox.waiters) finish();
    }
    inboxes.clear();
  }

  return { cursorFor: (userId) => inboxFor(userId).cursor, publish, wait, close };
}

module.exports = { createMessageChanges };
