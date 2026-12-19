import { waitForMessageChanges } from './userApi';

const RETRY_MS = 8000;
// Leave time for the server's 25 s wait, but recover from a silently lost connection.
const TIMEOUT_MS = 35000;

export function watchMessageChanges(load, onError) {
  let stopped = false;
  let retry;
  let timeout;
  let controller;

  async function refresh() {
    controller = new AbortController();
    const { signal } = controller;
    timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
    let cursor;
    let delay = RETRY_MS;
    try {
      cursor = await load(signal);
      if (stopped || signal.aborted || !cursor) return;

      clearTimeout(timeout);
      timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
      const started = Date.now();
      const next = await waitForMessageChanges(cursor, signal);
      if (next?.cursor && (next.cursor !== cursor || Date.now() - started >= RETRY_MS)) delay = 0;
    } catch (error) {
      // A transport failure still leaves the last snapshot usable.
      if (!stopped && !cursor) onError(error);
    } finally {
      clearTimeout(timeout);
      if (!stopped) retry = setTimeout(() => void refresh(), delay);
    }
  }

  void refresh();
  return () => {
    stopped = true;
    clearTimeout(retry);
    clearTimeout(timeout);
    controller.abort();
  };
}
