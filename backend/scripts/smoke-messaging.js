const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { buildApp } = require('../src/app');
const { pool } = require('../src/db');

async function run() {
  assert.ok(
    ['/maia_e2e', '/maia_e2e_social'].includes(new URL(process.env.DATABASE_URL).pathname) ||
      (process.env.CI === 'true' && process.env.NODE_ENV === 'test'),
    'Use an isolated test database'
  );
  const app = buildApp({ logger: false });
  const accounts = [];
  try {
    const base = await app.listen({ port: 0, host: '127.0.0.1' });
    async function request(method, path, account, payload, expected = 200) {
      const response = await fetch(`${base}${path}`, {
        method,
        headers: {
          ...(account && { authorization: `Bearer ${account.token}` }),
          ...(payload && { 'Content-Type': 'application/json' })
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(6000)
      });
      const data = await response.json();
      assert.equal(response.status, expected, JSON.stringify(data));
      return data.data;
    }
    async function register() {
      const account = await request(
        'POST',
        '/auth/register',
        null,
        {
          email: `message-smoke-${randomUUID()}@example.invalid`,
          password: `Aa1!${randomUUID()}`,
          name: 'Test messagerie',
          level: 'debutante',
          goal: 'regularite',
          cycle_length: 28,
          cycle_start_date: '2026-10-01'
        },
        201
      );
      accounts.push(account.user.id);
      return account;
    }
    const [sender, recipient, other] = await Promise.all([register(), register(), register()]);
    const path = '/messages/conversations';
    const list = (account) => request('GET', path, account);
    const changes = (cursor, account) =>
      request('GET', `/messages/changes?cursor=${cursor}`, account);
    const { cursor: initial } = await list(recipient);
    const { conversation } = await request(
      'POST',
      path,
      sender,
      { recipient_id: recipient.user.id },
      201
    );
    assert.notEqual((await changes(initial, recipient)).cursor, initial);
    const conversationPath = `${path}/${conversation.id}`;
    const history = `${conversationPath}/messages`;
    await request('GET', history, other, undefined, 404);
    const { cursor } = await request('GET', history, recipient);
    const { cursor: unrelatedCursor } = await list(other);
    // The receipt must arrive within six seconds, before the server's 25-second wait expires.
    const [update, { message }] = await Promise.all([
      changes(cursor, recipient),
      request('POST', history, sender, { message: 'Salut !' }, 201)
    ]);
    assert.notEqual(update.cursor, cursor);
    assert.equal((await list(recipient)).conversations[0].unread_count, 1);
    assert.equal((await request('GET', history, recipient)).messages[0].unread, true);
    assert.equal((await list(other)).cursor, unrelatedCursor);
    await request('POST', history, sender, { message: 'À demain !' }, 201);
    await request('PUT', `${conversationPath}/notifications/read`, recipient, {
      message_ids: [message.id]
    });
    const { messages } = await request('GET', history, recipient);
    assert.deepEqual(
      messages.map((item) => item.message),
      ['Salut !', 'À demain !']
    );
    assert.deepEqual(
      messages.map((item) => item.unread),
      [false, true]
    );
    assert.equal((await list(recipient)).conversations[0].unread_count, 1);
    await request('PUT', `${conversationPath}/notifications/read`, recipient);
    assert.equal((await list(recipient)).conversations[0].unread_count, 0);
    console.log(
      'Messaging delivery, account isolation, history and precise read receipts verified.'
    );
  } finally {
    await app.close();
    await pool.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [accounts]);
  }
}

run()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
