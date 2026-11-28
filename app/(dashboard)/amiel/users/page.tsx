import { createClient } from "@/lib/supabase/server";
import { getCountryName } from "@/lib/data/countries";
import { getUsStateName } from "@/lib/data/us-states";
import { describeUsArea } from "@/lib/data/us-regions";
import {
  StaffCreateUserForm,
  StaffUsersList,
  type ManagedRole,
  type StaffUserRow,
} from "@/components/staff-users-manager";

// User management for Amiel staff: KKL and Amiel users only (no admins, no
// ambassadors). Create / edit / delete go through database functions that
// enforce the same limits -- see lib/actions/staff-users.ts.
export default async function AmielUsersPage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const me = userData.user?.id;

  const { data: profiles } = await supabase
    .from("profiles")
    .select(
      "id, role, email, display_name, phone, responsible_countries, responsible_us_states, responsible_us_regions"
    )
    .in("role", ["kkal", "amiel"])
    .order("display_name", { ascending: true });

  const rows: StaffUserRow[] = (profiles ?? []).map((p) => {
    const countries = (p.responsible_countries ?? []) as string[];
    const regions = (p.responsible_us_regions ?? []) as string[];
    const states = (p.responsible_us_states ?? []) as string[];
    const areas =
      p.role === "kkal" && countries.length
        ? countries
            .map((c) =>
              c === "US" && (regions.length || states.length)
                ? `${getCountryName(c)} (${describeUsArea(regions, states, (s) =>
                    getUsStateName(s)
                  )})`
                : getCountryName(c)
            )
            .join(", ")
        : null;
    return {
      id: p.id,
      email: p.email ?? "",
      displayName: p.display_name ?? "",
      phone: p.phone ?? null,
      role: p.role as ManagedRole,
      areas,
      isSelf: p.id === me,
    };
  });

  const kkal = rows.filter((r) => r.role === "kkal");
  const amiel = rows.filter((r) => r.role === "amiel");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-(--color-brand-dark)">משתמשים</h1>
        <p className="text-sm text-black/60 mt-1">
          ניהול המשתמשים של צוות קק&quot;ל וצוות עמיאל: הוספה, עריכה ומחיקה.
          שגרירים נרשמים בעצמם דרך עמוד ההרשמה.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        {[
          { label: 'קק"ל', count: kkal.length },
          { label: "עמיאל", count: amiel.length },
        ].map((c) => (
          <div
            key={c.label}
            className="rounded-lg bg-white border border-black/5 px-4 py-2.5 shadow-sm text-sm"
          >
            <span className="font-semibold text-(--color-brand-dark)">{c.count}</span>
            <span className="text-black/50 mx-1.5">·</span>
            <span className="text-black/70">{c.label}</span>
          </div>
        ))}
      </div>

      <StaffCreateUserForm />

      <section>
        <h2 className="font-semibold text-(--color-brand-dark) mb-3">
          צוות קק&quot;ל ({kkal.length})
        </h2>
        <StaffUsersList users={kkal} />
      </section>

      <section>
        <h2 className="font-semibold text-(--color-brand-dark) mb-3">
          צוות עמיאל ({amiel.length})
        </h2>
        <StaffUsersList users={amiel} />
      </section>
    </div>
  );
}
