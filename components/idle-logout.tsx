"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  IDLE_REASON,
  IDLE_TIMEOUT_MS,
  LAST_ACTIVITY_STORAGE_KEY,
} from "@/lib/auth/idle";

// Signs the user out of an open tab after IDLE_TIMEOUT_MS without mouse,
// keyboard, touch or scroll activity, so a screen left open doesn't keep
// showing data. Activity is shared between tabs through localStorage, so
// working in one tab keeps the others alive. The server enforces the same
// limit on the next request (lib/supabase/middleware.ts) -- this is the
// in-browser half.

const ACTIVITY_EVENTS = ["mousedown", "keydown", "touchstart", "scroll", "wheel"];
const CHECK_EVERY_MS = 60 * 1000;
// Don't write to storage on every mouse move -- once a minute is plenty.
const WRITE_THROTTLE_MS = 60 * 1000;

function readLastActivity(): number {
  try {
    const v = Number(window.localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY));
    return Number.isFinite(v) && v > 0 ? v : 0;
  } catch {
    return 0;
  }
}

function writeLastActivity(ts: number) {
  try {
    window.localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(ts));
  } catch {
    // Storage unavailable (private mode etc.) -- the in-memory value still works.
  }
}

export function IdleLogout() {
  useEffect(() => {
    let last = Date.now();
    let lastWrite = 0;
    let signingOut = false;
    writeLastActivity(last);

    const onActivity = () => {
      last = Date.now();
      if (last - lastWrite > WRITE_THROTTLE_MS) {
        lastWrite = last;
        writeLastActivity(last);
      }
    };

    const check = async () => {
      if (signingOut) return;
      const newest = Math.max(last, readLastActivity());
      if (Date.now() - newest < IDLE_TIMEOUT_MS) return;
      signingOut = true;
      try {
        await createClient().auth.signOut({ scope: "local" });
      } finally {
        window.location.href = `/login?reason=${IDLE_REASON}`;
      }
    };

    ACTIVITY_EVENTS.forEach((e) =>
      window.addEventListener(e, onActivity, { passive: true })
    );
    // A laptop waking from sleep: check right away when the tab is shown.
    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(check, CHECK_EVERY_MS);

    return () => {
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, onActivity));
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
    };
  }, []);

  return null;
}
