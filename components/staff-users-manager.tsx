"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  staffCreateUser,
  staffDeleteUser,
  staffUpdateUser,
} from "@/lib/actions/staff-users";

// UI for /amiel/users: create, edit and delete KKL and Amiel users. The
// permission rules are enforced by the database (see lib/actions/staff-users.ts);
// this component only hides what the user can't do anyway.

export type ManagedRole = "kkal" | "amiel";

export type StaffUserRow = {
  id: string;
  email: string;
  displayName: string;
  phone: string | null;
  role: ManagedRole;
  areas: string | null; // KKL: countries they handle, already formatted
  isSelf: boolean;
};

const ROLE_LABEL: Record<ManagedRole, string> = {
  kkal: 'קק"ל',
  amiel: "עמיאל",
};

const ROLE_BADGE: Record<ManagedRole, string> = {
  kkal: "bg-(--color-accent-light) text-(--color-accent-dark)",
  amiel: "bg-(--color-brand-light) text-(--color-brand-dark)",
};

const inputClass =
  "w-full rounded-md border border-black/15 bg-white px-3 py-2 text-sm focus:outline-2 focus:outline-(--color-brand)";
const labelClass = "block text-sm font-medium mb-1";

export function StaffCreateUserForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    email: "",
    displayName: "",
    phone: "",
    password: "",
    role: "kkal" as ManagedRole,
  });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<string | null>(null);

  const set = (k: keyof typeof form) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreated(null);
    if (!form.email.trim() || !form.displayName.trim()) {
      setError("יש להזין שם ומייל");
      return;
    }
    if (form.password.length < 8) {
      setError("הסיסמה חייבת להכיל לפחות 8 תווים");
      return;
    }
    setPending(true);
    const res = await staffCreateUser(form);
    setPending(false);
    if ("error" in res) {
      setError(res.error);
      return;
    }
    setCreated(form.email.trim());
    setForm({ email: "", displayName: "", phone: "", password: "", role: form.role });
    router.refresh();
  }

  if (!open) {
    return (
      <button
        onClick={() => {
          setOpen(true);
          setCreated(null);
        }}
        className="rounded-md bg-(--color-brand) text-white text-sm font-medium px-4 py-2 hover:bg-(--color-brand-dark) transition"
      >
        + הוספת משתמש
      </button>
    );
  }

  return (
    <div className="rounded-xl bg-white border border-black/5 p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-(--color-brand-dark)">הוספת משתמש חדש</h2>
        <button
          onClick={() => setOpen(false)}
          className="text-sm text-black/50 hover:text-black/80"
        >
          סגירה
        </button>
      </div>

      {created && (
        <div className="rounded-md bg-(--color-accent-light) text-(--color-accent-dark) text-sm px-3 py-2">
          המשתמש {created} נוצר בהצלחה. יש להעביר לו את הסיסמה שהוגדרה בדרך
          מאובטחת — המערכת לא שולחת אותה אוטומטית.
        </div>
      )}
      {error && (
        <div className="rounded-md bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">
          {error}
        </div>
      )}

      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>שם מלא</label>
            <input className={inputClass} value={form.displayName} onChange={set("displayName")} />
          </div>
          <div>
            <label className={labelClass}>אימייל</label>
            <input type="email" dir="ltr" className={inputClass} value={form.email} onChange={set("email")} />
          </div>
          <div>
            <label className={labelClass}>טלפון</label>
            <input
              type="tel"
              dir="ltr"
              className={inputClass}
              placeholder="+972-50-000-0000"
              value={form.phone}
              onChange={set("phone")}
            />
          </div>
          <div>
            <label className={labelClass}>סיסמה ראשונית (לפחות 8 תווים)</label>
            <input dir="ltr" className={inputClass} value={form.password} onChange={set("password")} />
          </div>
          <div>
            <label className={labelClass}>הרשאה</label>
            <select className={inputClass} value={form.role} onChange={set("role")}>
              <option value="kkal">{ROLE_LABEL.kkal}</option>
              <option value="amiel">{ROLE_LABEL.amiel}</option>
            </select>
          </div>
        </div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-(--color-brand) text-white text-sm font-medium px-4 py-2 hover:bg-(--color-brand-dark) transition disabled:opacity-60"
        >
          {pending ? "יוצר..." : "יצירת משתמש"}
        </button>
      </form>
    </div>
  );
}

export function StaffUsersList({ users }: { users: StaffUserRow[] }) {
  if (!users.length) {
    return <p className="text-sm text-black/50">אין משתמשים.</p>;
  }
  return (
    <div className="rounded-xl bg-white border border-black/5 divide-y divide-black/5 shadow-sm">
      {users.map((u) => (
        <StaffUserItem key={u.id} user={u} />
      ))}
    </div>
  );
}

function StaffUserItem({ user }: { user: StaffUserRow }) {
  const router = useRouter();
  const [mode, setMode] = useState<"view" | "edit" | "confirmDelete">("view");
  const [name, setName] = useState(user.displayName);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [role, setRole] = useState<ManagedRole>(user.role);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function cancel() {
    setMode("view");
    setName(user.displayName);
    setPhone(user.phone ?? "");
    setRole(user.role);
    setError(null);
  }

  async function save() {
    setPending(true);
    setError(null);
    const res = await staffUpdateUser({ id: user.id, displayName: name, phone, role });
    setPending(false);
    if ("error" in res) {
      setError(res.error);
      return;
    }
    setMode("view");
    router.refresh();
  }

  async function remove() {
    setPending(true);
    setError(null);
    const res = await staffDeleteUser(user.id);
    setPending(false);
    if ("error" in res) {
      setError(res.error);
      return;
    }
    router.refresh();
  }

  if (mode === "edit") {
    return (
      <div className="px-5 py-4 bg-(--color-brand-light)/30 space-y-3">
        <div className="text-xs text-black/50" dir="ltr">{user.email}</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelClass}>שם מלא</label>
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>טלפון</label>
            <input
              type="tel"
              dir="ltr"
              className={inputClass}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+972-50-000-0000"
            />
          </div>
          <div>
            <label className={labelClass}>הרשאה</label>
            <select
              className={`${inputClass} disabled:opacity-60`}
              value={role}
              disabled={user.isSelf}
              onChange={(e) => setRole(e.target.value as ManagedRole)}
            >
              <option value="kkal">{ROLE_LABEL.kkal}</option>
              <option value="amiel">{ROLE_LABEL.amiel}</option>
            </select>
            {user.isSelf && (
              <p className="text-xs text-black/50 mt-1">אי אפשר לשנות את ההרשאה של עצמך</p>
            )}
            {user.role === "kkal" && role === "amiel" && (
              <p className="text-xs text-(--color-gold) mt-1">
                המדינות שבאחריות המשתמש יימחקו
              </p>
            )}
          </div>
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={save}
            disabled={pending}
            className="rounded-md bg-(--color-brand) text-white text-sm font-medium px-3.5 py-1.5 hover:bg-(--color-brand-dark) transition disabled:opacity-60"
          >
            {pending ? "שומר..." : "שמירה"}
          </button>
          <button
            type="button"
            onClick={cancel}
            disabled={pending}
            className="rounded-md border border-black/15 text-sm font-medium px-3.5 py-1.5 hover:bg-black/5 transition"
          >
            ביטול
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="px-5 py-3.5 flex items-start justify-between gap-4 flex-wrap">
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium" dir="auto">{user.displayName || user.email}</span>
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${ROLE_BADGE[user.role]}`}>
            {ROLE_LABEL[user.role]}
          </span>
          {user.isSelf && <span className="text-xs text-black/40">(זה אני)</span>}
        </div>
        <div className="text-xs text-black/55 mt-0.5 flex flex-wrap gap-x-3">
          <span dir="ltr">{user.email}</span>
          {user.phone && <span dir="ltr">{user.phone}</span>}
        </div>
        {user.areas && (
          <div className="text-xs text-black/50 mt-0.5">מדינות באחריות: {user.areas}</div>
        )}
        {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
      </div>

      {mode === "confirmDelete" ? (
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="text-xs text-red-600">למחוק את המשתמש?</span>
          <button
            type="button"
            disabled={pending}
            onClick={remove}
            className="rounded-md bg-red-600 text-white text-xs font-medium px-2.5 py-1 hover:bg-red-700 transition disabled:opacity-60"
          >
            {pending ? "מוחק..." : "כן, למחוק"}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={cancel}
            className="rounded-md border border-black/15 text-xs font-medium px-2.5 py-1 hover:bg-black/5 transition"
          >
            ביטול
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMode("edit")}
            className="rounded-md border border-(--color-brand)/30 text-(--color-brand-dark) text-xs font-medium px-2.5 py-1 hover:bg-(--color-brand-light) transition"
          >
            עריכה
          </button>
          {!user.isSelf && (
            <button
              type="button"
              onClick={() => setMode("confirmDelete")}
              className="rounded-md border border-red-200 text-red-600 text-xs font-medium px-2.5 py-1 hover:bg-red-50 transition"
            >
              מחיקה
            </button>
          )}
        </div>
      )}
    </div>
  );
}
