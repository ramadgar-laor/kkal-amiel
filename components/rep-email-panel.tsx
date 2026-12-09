"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateRepEmail } from "@/lib/actions/reps";

const ERROR_LABEL: Record<string, string> = {
  invalid_email: "כתובת המייל לא תקינה.",
  email_taken: "כתובת המייל הזו כבר רשומה במערכת למשתמש אחר.",
  not_allowed: "אין לך הרשאה לשנות מייל של שגריר.",
  target_not_allowed: "אפשר לשנות כאן רק מייל של שגריר.",
  not_authenticated: "פג תוקף ההתחברות. יש להתחבר מחדש.",
};

// Separate from the main edit form on purpose: the email is also the
// ambassador's sign-in address, so changing it is its own explicit action
// with a confirmation step and a clear warning.
export function RepEmailPanel({
  profileId,
  email,
}: {
  profileId: string;
  email: string | null;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(email ?? "");
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const trimmed = value.trim();
  const unchanged = trimmed.toLowerCase() === (email ?? "").toLowerCase();

  function cancel() {
    setEditing(false);
    setConfirming(false);
    setValue(email ?? "");
    setError(null);
  }

  async function save() {
    setSaving(true);
    setError(null);
    const res = await updateRepEmail(profileId, trimmed);
    setSaving(false);
    if ("error" in res && res.error) {
      setConfirming(false);
      setError(ERROR_LABEL[res.error] ?? "השמירה נכשלה. נסו שוב.");
      return;
    }
    setEditing(false);
    setConfirming(false);
    setSaved(true);
    router.refresh();
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium">מייל (משמש גם לכניסה למערכת)</p>
          {!editing && (
            <p className="text-sm text-black/70 break-all" dir="ltr">
              {email ?? "—"}
            </p>
          )}
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => {
              setEditing(true);
              setSaved(false);
            }}
            className="shrink-0 text-sm rounded-md border border-(--color-brand)/30 text-(--color-brand) px-3 py-1.5 hover:bg-(--color-brand-light) transition"
          >
            שינוי מייל
          </button>
        )}
      </div>

      {saved && !editing && (
        <p className="text-xs text-green-700">
          המייל עודכן. מעכשיו השגריר נכנס למערכת עם הכתובת החדשה.
        </p>
      )}

      {editing && (
        <div className="space-y-2">
          <input
            type="email"
            dir="ltr"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setConfirming(false);
              setError(null);
            }}
            className="w-full rounded-md border border-black/15 bg-white px-3 py-2 text-sm focus:outline-2 focus:outline-(--color-brand)"
            autoFocus
          />
          <p className="text-xs text-black/55">
            שימו לב: אחרי השינוי השגריר ייכנס למערכת רק עם הכתובת החדשה, וקישורי
            הכניסה יישלחו אליה. הכתובת הישנה תפסיק לעבוד.
          </p>
          {error && <p className="text-xs text-red-600">{error}</p>}

          {confirming ? (
            <div className="rounded-md border border-amber-300 bg-amber-50 p-3 space-y-2">
              <p className="text-sm">
                לשנות את המייל ל-
                <span dir="ltr" className="font-semibold break-all">
                  {trimmed}
                </span>
                ?
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={save}
                  disabled={saving}
                  className="rounded-md bg-(--color-brand) text-white text-sm px-3 py-1.5 disabled:opacity-60"
                >
                  {saving ? "שומר..." : "כן, לשנות"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  disabled={saving}
                  className="rounded-md border border-black/15 text-sm px-3 py-1.5"
                >
                  חזרה
                </button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirming(true)}
                disabled={!trimmed || unchanged}
                className="rounded-md bg-(--color-brand) text-white text-sm px-3 py-1.5 disabled:opacity-50"
              >
                שמירת המייל
              </button>
              <button
                type="button"
                onClick={cancel}
                className="rounded-md border border-black/15 text-sm px-3 py-1.5"
              >
                ביטול
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
