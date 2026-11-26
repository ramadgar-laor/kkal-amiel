// Automatic sign-out after a period without use.
//
// Enforced on the server in the proxy (lib/supabase/middleware.ts): every
// request from a signed-in user refreshes a "last activity" cookie, and a
// request that arrives more than IDLE_TIMEOUT_MS after the last activity
// signs the user out and sends them to /login?reason=idle. The client-side
// IdleLogout component does the same in an open browser tab, so a screen
// left open doesn't keep showing data after the limit.
//
// A fresh sign-in always counts as activity (we compare against the user's
// last_sign_in_at too), so an old cookie from a previous visit can never
// log someone out right after they sign in.

export const IDLE_TIMEOUT_HOURS = 7;
export const IDLE_TIMEOUT_MS = IDLE_TIMEOUT_HOURS * 60 * 60 * 1000;

export const LAST_ACTIVITY_COOKIE = "kkl_last_activity";
export const LAST_ACTIVITY_STORAGE_KEY = "kkl_last_activity";
export const IDLE_REASON = "idle";

// Latest moment the user did something: the newer of the activity cookie and
// their last sign-in. Returns null when neither is known.
export function lastActiveAt(
  cookieValue: string | undefined,
  lastSignInAt: string | null | undefined
): number | null {
  const fromCookie = cookieValue ? Number(cookieValue) : NaN;
  const fromSignIn = lastSignInAt ? Date.parse(lastSignInAt) : NaN;
  const values = [fromCookie, fromSignIn].filter((n) => Number.isFinite(n));
  return values.length ? Math.max(...values) : null;
}

export function isIdleExpired(lastActive: number | null, now = Date.now()) {
  return lastActive !== null && now - lastActive > IDLE_TIMEOUT_MS;
}
