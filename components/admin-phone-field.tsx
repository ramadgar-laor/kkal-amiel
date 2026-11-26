"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { changeUserPhone } from "@/lib/actions/admin";

// Inline phone editor on /admin/users: shows the phone (or "add phone") and
// turns into a small input + save on click.
export function AdminPhoneField({
  profileId,
  phone,
}: {
  profileId: string;
  phone: string | null;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(phone ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setPending(true);
    setError(null);
    const res = await changeUserPhone({ profileId, phone: value });
    setPending(false);
    if (res.error) {
      setError("השמירה נכשלה");
      return;
    }
    setEditing(false);
    router.refresh();
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="text-xs text-black/60 hover:text-(--color-brand-dark) mt-0.5"
        title="עריכת טלפון"
      >
        {phone ? (
          <>
            טלפון: <span dir="ltr">{phone}</span> ✎
          </>
        ) : (
          <span className="underline text-black/40">+ הוספת טלפון</span>
        )}
      </button>
    );
  }

  return (
    <div className="flex items-center gap-1.5 mt-1">
      <input
        type="tel"
        dir="ltr"
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") save();
          if (e.key === "Escape") setEditing(false);
        }}
        placeholder="+972-50-000-0000"
        className="w-44 rounded-md border border-black/15 bg-white px-2 py-1 text-xs"
      />
      <button
        type="button"
        onClick={save}
        disabled={pending}
        className="rounded-md bg-(--color-brand) text-white px-2.5 py-1 text-xs disabled:opacity-60"
      >
        {pending ? "..." : "שמירה"}
      </button>
      <button
        type="button"
        onClick={() => {
          setEditing(false);
          setValue(phone ?? "");
        }}
        className="text-xs text-black/50"
      >
        ביטול
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
