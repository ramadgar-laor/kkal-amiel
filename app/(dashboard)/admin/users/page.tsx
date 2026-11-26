import { createClient } from "@/lib/supabase/server";
import { AdminRoleSelect } from "@/components/admin-role-select";
import { AdminCreateUserForm } from "@/components/admin-create-user-form";
import { getCountryName } from "@/lib/data/countries";
import { getUsStateName } from "@/lib/data/us-states";
import { describeUsArea } from "@/lib/data/us-regions";
import { AdminPhoneField } from "@/components/admin-phone-field";

const ROLE_LABEL: Record<string, string> = {
  rep: "שגריר",
  kkal: 'קק"ל',
  amiel: "עמיאל",
  admin: "מנהל מערכת",
};

export default async function AdminUsersPage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const currentUserId = userData.user?.id;

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, role, email, display_name, phone, created_at, responsible_countries, responsible_us_states, responsible_us_regions")
    .order("created_at", { ascending: false });

  const counts = (profiles ?? []).reduce<Record<string, number>>((acc, p) => {
    acc[p.role] = (acc[p.role] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-(--color-brand-dark)">
          ניהול משתמשים
        </h1>
        <p className="text-sm text-black/60 mt-1">
          הוספת משתמשי צוות (קק&quot;ל / עמיאל / מנהל מערכת) ועריכת הרשאות
          גישה למשתמשים קיימים.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        {Object.entries(ROLE_LABEL).map(([role, label]) => (
          <div
            key={role}
            className="rounded-lg bg-white border border-black/5 px-4 py-2.5 shadow-sm text-sm"
          >
            <span className="font-semibold text-(--color-brand-dark)">
              {counts[role] ?? 0}
            </span>
            <span className="text-black/50 mx-1.5">·</span>
            <span className="text-black/70">{label}</span>
          </div>
        ))}
      </div>

      <AdminCreateUserForm />

      <div>
        <h2 className="font-semibold text-(--color-brand-dark) mb-3">
          כל המשתמשים ({profiles?.length ?? 0})
        </h2>

        {!profiles || profiles.length === 0 ? (
          <p className="text-sm text-black/50">אין משתמשים במערכת.</p>
        ) : (
          <div className="rounded-xl bg-white border border-black/5 divide-y divide-black/5">
            {profiles.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-4 px-5 py-3"
              >
                <div className="min-w-0">
                  <div className="font-medium truncate">
                    {p.display_name || p.email}
                    {p.id === currentUserId && (
                      <span className="text-black/40 font-normal"> (זה אני)</span>
                    )}
                  </div>
                  <div className="text-xs text-black/50 truncate">
                    {p.email}
                  </div>
                  {p.role === "kkal" &&
                    (p.responsible_countries ?? []).length > 0 && (
                      <div className="text-xs text-black/60 mt-0.5">
                        מדינות באחריות:{" "}
                        {(p.responsible_countries as string[])
                          .map((c) => getCountryName(c))
                          .join(", ")}
                        {((p.responsible_us_regions ?? []).length > 0 ||
                          (p.responsible_us_states ?? []).length > 0) &&
                          ` (ארה״ב: ${describeUsArea(
                            (p.responsible_us_regions ?? []) as string[],
                            (p.responsible_us_states ?? []) as string[],
                            (s) => getUsStateName(s)
                          )})`}
                      </div>
                    )}
                  {p.role !== "rep" && (
                    <AdminPhoneField profileId={p.id} phone={p.phone} />
                  )}
                </div>
                <AdminRoleSelect
                  profileId={p.id}
                  role={p.role}
                  disabled={p.id === currentUserId}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
