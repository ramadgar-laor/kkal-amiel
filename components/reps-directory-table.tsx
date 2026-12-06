"use client";

import { useMemo, useState } from "react";
import { StatusBadge } from "@/components/status-badge";
import { RepStatusSelect } from "@/components/rep-status-select";
import { RowSpinner } from "@/components/row-spinner";
import { useRowNavigation } from "@/lib/hooks/use-row-navigation";
import { formatCountryWithState } from "@/lib/data/us-states";
import { formatDateDMY } from "@/lib/utils/date";

const PARTICIPATION_LABEL_HE: Record<string, string> = {
  trustee: 'נאמן קק"ל',
  fellow: 'עמית קק"ל',
  coordinator: 'רכז קק"ל',
};

const STATUS_FILTER_LABEL: Record<string, string> = {
  all: "כל הסטטוסים",
  pending: "ממתין לאישור",
  approved: "מאושר",
  rejected: "נדחה",
  inactive: "לא פעיל",
};

export type RepDirectoryRow = {
  profileId: string;
  displayName: string;
  localName: string | null;
  email: string | null;
  whatsappPhone: string | null;
  missionPhone: string | null;
  country: string | null;
  state: string | null;
  organization: string | null;
  institutionType: string | null;
  institutionCity: string | null;
  mainRole: string | null;
  activityLevel: string | null;
  missionLocationName: string | null;
  missionStartDate: string | null;
  missionEndDateExpected: string | null;
  status: string;
  createdAt: string | null;
};

const formatDate = formatDateDMY;

// ---- Column sorting ------------------------------------------------------
// Clicking a column header sorts by it: first click ascending (א→ת / A→Z /
// oldest first), second click descending, third click returns to the
// default order (newest registration first, as the server sends it).
// Empty values always go to the bottom, in both directions.

type SortKey =
  | "name"
  | "email"
  | "phone"
  | "country"
  | "organization"
  | "institution"
  | "role"
  | "activityLevel"
  | "missionStart"
  | "createdAt"
  | "status";
type SortDir = "asc" | "desc";

const collator = new Intl.Collator(["he", "en"], {
  sensitivity: "base",
  numeric: true,
});

function sortValue(r: RepDirectoryRow, key: SortKey): string | null {
  switch (key) {
    case "name":
      return r.displayName || r.localName;
    case "email":
      return r.email;
    case "phone":
      return r.whatsappPhone ?? r.missionPhone;
    case "country":
      return formatCountryWithState(r.country, r.state) || null;
    case "organization":
      return r.organization;
    case "institution":
      return [r.institutionType, r.institutionCity].filter(Boolean).join(" · ") || null;
    case "role":
      return r.mainRole;
    case "activityLevel":
      return r.activityLevel
        ? PARTICIPATION_LABEL_HE[r.activityLevel] ?? r.activityLevel
        : null;
    // Dates are ISO strings, so plain string order is chronological order.
    case "missionStart":
      return r.missionStartDate ?? r.missionEndDateExpected;
    case "createdAt":
      return r.createdAt;
    case "status":
      return STATUS_FILTER_LABEL[r.status] ?? r.status;
  }
}

const DATE_KEYS: SortKey[] = ["missionStart", "createdAt"];

function compareRows(
  a: RepDirectoryRow,
  b: RepDirectoryRow,
  key: SortKey,
  dir: SortDir
): number {
  const va = sortValue(a, key)?.trim() || null;
  const vb = sortValue(b, key)?.trim() || null;
  if (va === null && vb === null) return 0;
  if (va === null) return 1; // empties last, whatever the direction
  if (vb === null) return -1;
  const base = DATE_KEYS.includes(key)
    ? va < vb ? -1 : va > vb ? 1 : 0
    : collator.compare(va, vb);
  return dir === "asc" ? base : -base;
}

function SortableTh({
  label,
  sortKey,
  activeKey,
  dir,
  onSort,
}: {
  label: string;
  sortKey: SortKey;
  activeKey: SortKey | null;
  dir: SortDir;
  onSort: (key: SortKey) => void;
}) {
  const active = activeKey === sortKey;
  return (
    <th
      className="px-3 py-2 font-medium text-start"
      aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        title="לחיצה למיון לפי עמודה זו"
        className={`group inline-flex items-center gap-1.5 whitespace-nowrap rounded px-1 -mx-1 py-0.5 hover:text-(--color-brand) hover:bg-(--color-brand-light) transition ${
          active ? "text-(--color-brand) font-semibold" : ""
        }`}
      >
        {label}
        {/* Two stacked chevrons: both grey when the column isn't sorted,
            the active direction in brand blue when it is. */}
        <svg
          aria-hidden="true"
          viewBox="0 0 12 16"
          className="h-4 w-3 shrink-0"
        >
          <path
            d="M6 1.5 L10.5 6.5 H1.5 Z"
            className={
              active && dir === "asc"
                ? "fill-(--color-brand)"
                : "fill-black/30 group-hover:fill-(--color-brand)/60"
            }
          />
          <path
            d="M6 14.5 L10.5 9.5 H1.5 Z"
            className={
              active && dir === "desc"
                ? "fill-(--color-brand)"
                : "fill-black/30 group-hover:fill-(--color-brand)/60"
            }
          />
        </svg>
      </button>
    </th>
  );
}

export function RepsDirectoryTable({
  rows,
  exportHref,
}: {
  rows: RepDirectoryRow[];
  exportHref?: string;
}) {
  const { navigate, isPending, pendingId } = useRowNavigation();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const handleSort = (key: SortKey) => {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir("asc");
    } else if (sortDir === "asc") {
      setSortDir("desc");
    } else {
      setSortKey(null);
      setSortDir("asc");
    }
  };

  const filteredUnsorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (status !== "all" && r.status !== status) return false;
      if (!q) return true;
      const haystack = [
        r.displayName,
        r.localName,
        r.email,
        r.whatsappPhone,
        r.missionPhone,
        formatCountryWithState(r.country, r.state),
        r.organization,
        r.institutionType,
        r.institutionCity,
        r.mainRole,
        r.missionLocationName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [rows, search, status]);

  const filtered = useMemo(() => {
    if (!sortKey) return filteredUnsorted;
    // Array.prototype.sort is stable, so ties keep the default
    // (newest-first) order.
    return [...filteredUnsorted].sort((a, b) =>
      compareRows(a, b, sortKey, sortDir)
    );
  }, [filteredUnsorted, sortKey, sortDir]);

  const thProps = { activeKey: sortKey, dir: sortDir, onSort: handleSort };

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="חיפוש לפי שם, מייל, טלפון, מוסד, מדינה..."
          className="w-full sm:w-80 rounded-md border border-black/15 bg-white px-3 py-2 text-sm focus:outline-2 focus:outline-(--color-brand)"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-md border border-black/15 bg-white px-3 py-2 text-sm focus:outline-2 focus:outline-(--color-brand)"
        >
          {Object.entries(STATUS_FILTER_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <span className="text-xs text-black/40">
          {filtered.length} מתוך {rows.length} שגרירים
        </span>
        {exportHref && (
          // Plain <a>, not next/link: this points at a route handler that
          // streams an .xlsx download, not a page, so it must do a real
          // browser navigation rather than a client-side route transition.
          // (no-html-link-for-pages doesn't flag this file, since it isn't
          // under app/ — unlike the page.tsx this link moved from.)
          <a
            href={exportHref}
            className="sm:ms-auto inline-flex items-center gap-1.5 text-sm rounded-md border border-(--color-brand)/30 text-(--color-brand) px-3 py-1.5 hover:bg-(--color-brand-light) transition shrink-0"
          >
            ייצוא לאקסל
          </a>
        )}
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-black/50">לא נמצאו שגרירים התואמים לחיפוש.</p>
      ) : (
        <div className="space-y-1.5">
          <p className="text-xs text-black/40">לחיצה על שורה פותחת את פרטי השגריר לעריכה · לחיצה על כותרת עמודה ממיינת לפיה (לחיצה נוספת הופכת את הסדר).</p>
          <div className="rounded-xl bg-white border border-black/5 overflow-x-auto">
          <table className="w-full text-xs min-w-[1100px]">
            <thead>
              <tr className="border-b border-black/10 text-black/50 text-start">
                <SortableTh label="שם" sortKey="name" {...thProps} />
                <SortableTh label="מייל" sortKey="email" {...thProps} />
                <SortableTh label="טלפון" sortKey="phone" {...thProps} />
                <SortableTh label="מדינה" sortKey="country" {...thProps} />
                <SortableTh label="ארגון שולח" sortKey="organization" {...thProps} />
                <SortableTh label="מוסד / עיר פעילות" sortKey="institution" {...thProps} />
                <SortableTh label="תפקיד" sortKey="role" {...thProps} />
                <SortableTh label="רמת מעורבות" sortKey="activityLevel" {...thProps} />
                <SortableTh label="תאריכי שליחות" sortKey="missionStart" {...thProps} />
                <SortableTh label="נרשם בתאריך" sortKey="createdAt" {...thProps} />
                <SortableTh label="סטטוס" sortKey="status" {...thProps} />
                <th className="px-3 py-2 font-medium text-start">עדכון סטטוס / פרטים</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {filtered.map((r) => {
                const href = `/kkal/reps/${r.profileId}`;
                const rowPending = isPending && pendingId === r.profileId;
                return (
                <tr
                  key={r.profileId}
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(r.profileId, href)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      navigate(r.profileId, href);
                    }
                  }}
                  className={
                    rowPending
                      ? "cursor-wait opacity-60"
                      : "cursor-pointer hover:bg-(--color-brand-light)/50"
                  }
                >
                  <td className="px-3 py-2 font-medium whitespace-nowrap">
                    {r.displayName}
                    {r.localName && (
                      <span className="text-black/40 font-normal">
                        {" "}
                        ({r.localName})
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap text-black/70">
                    {r.email ?? "—"}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap text-black/70">
                    {r.whatsappPhone ?? r.missionPhone ?? "—"}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap text-black/70">
                    {formatCountryWithState(r.country, r.state) || "—"}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap text-black/70">
                    {r.organization ?? "—"}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap text-black/70">
                    {[r.institutionType, r.institutionCity]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap text-black/70">
                    {r.mainRole ?? "—"}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap text-black/70">
                    {r.activityLevel
                      ? PARTICIPATION_LABEL_HE[r.activityLevel] ?? r.activityLevel
                      : "—"}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap text-black/70">
                    {r.missionStartDate || r.missionEndDateExpected
                      ? `${formatDate(r.missionStartDate)} – ${formatDate(r.missionEndDateExpected)}`
                      : "—"}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap text-black/50">
                    {formatDate(r.createdAt)}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <StatusBadge status={r.status} />
                  </td>
                  <td
                    className="px-3 py-2 whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-2">
                      <RepStatusSelect profileId={r.profileId} status={r.status} />
                      <span className="text-(--color-brand)" aria-hidden="true">
                        {rowPending ? <RowSpinner /> : "←"}
                      </span>
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  );
}
