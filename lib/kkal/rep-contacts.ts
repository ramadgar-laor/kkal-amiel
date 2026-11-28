import { US_COUNTRY_CODE } from "@/lib/data/us-states";
import { statesInRegions } from "@/lib/data/us-regions";

// The KKL staff member(s) an ambassador should contact, shown on the
// ambassador dashboard. The database function get_my_kkal_contacts() returns
// every KKL user whose responsible_countries include the ambassador's
// country; for the US we narrow it down here by state, using the same
// regions logic as the KKL "my countries" filter (lib/kkal/scope.ts).

export type KkalContactRow = {
  display_name: string | null;
  email: string | null;
  phone: string | null;
  responsible_us_states: string[] | null;
  responsible_us_regions: string[] | null;
};

export type KkalContact = {
  name: string;
  email: string | null;
  phone: string | null;
  whatsappUrl: string | null;
};

export function pickKkalContacts(
  rows: KkalContactRow[],
  repCountry: string | null,
  repState: string | null
): KkalContact[] {
  const matching = rows.filter((row) => {
    if (repCountry !== US_COUNTRY_CODE || !repState) return true;
    const states = new Set([
      ...(row.responsible_us_states ?? []),
      ...statesInRegions(row.responsible_us_regions ?? []),
    ]);
    // A KKL user with the US but no regions/states covers all of it.
    return states.size === 0 || states.has(repState);
  });

  return matching.map((row) => ({
    name: row.display_name?.trim() || row.email || "",
    email: row.email,
    phone: row.phone?.trim() || null,
    whatsappUrl: whatsappUrl(row.phone),
  }));
}

// wa.me link from a phone number in international format. Israeli
// landlines (972 followed by anything but 5) can't receive WhatsApp, so no
// link for those; other numbers get one.
export function whatsappUrl(phone: string | null | undefined): string | null {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length < 8) return null;
  if (digits.startsWith("972") && digits[3] !== "5") return null;
  return `https://wa.me/${digits}`;
}

// "Michal Castiel" -> "MC"; Hebrew names work the same way.
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}
