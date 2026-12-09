/**
 * Minimal in-memory attempt limiter for the customer login. Because the login
 * secret (last 5 phone digits) is weak by design, we cap guesses: after
 * MAX_ATTEMPTS failures for a key, further tries are blocked for LOCK_MS.
 * In-memory is fine for a single instance; swap for Redis if scaled out.
 */
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 1000 * 60 * 15; // 15 min window
const LOCK_MS = 1000 * 60 * 15; // 15 min lockout

interface Entry {
  count: number;
  first: number;
  lockedUntil: number;
}

const store = new Map<string, Entry>();

export const isLocked = (key: string): boolean => {
  const e = store.get(key);
  return !!e && e.lockedUntil > Date.now();
};

export const recordFailure = (key: string): void => {
  const now = Date.now();
  const e = store.get(key);
  if (!e || now - e.first > WINDOW_MS) {
    store.set(key, { count: 1, first: now, lockedUntil: 0 });
    return;
  }
  e.count += 1;
  if (e.count >= MAX_ATTEMPTS) e.lockedUntil = now + LOCK_MS;
};

export const clearFailures = (key: string): void => {
  store.delete(key);
};
