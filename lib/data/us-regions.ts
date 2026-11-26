// US regions (East / Central / West) -- the level KKL splits the United
// States by between its representatives. A KKL user can be responsible for
// whole regions (profiles.responsible_us_regions) and/or individual states
// (profiles.responsible_us_states); the "my countries" filter uses both.
//
// The split follows US time zones: Eastern -> East, Central + Mountain ->
// Central, Pacific + Alaska + Hawaii -> West. States that span two zones
// go with the zone most of the state is in. To move a state, change it
// here -- nothing is stored per state in the database.

export type UsRegion = "east" | "central" | "west";

export const US_REGIONS: { code: UsRegion; he: string; en: string }[] = [
  { code: "east", he: "מזרח", en: "East Coast" },
  { code: "central", he: "מרכז", en: "Central" },
  { code: "west", he: "מערב", en: "West Coast" },
];

export const US_REGION_CODES = new Set<string>(US_REGIONS.map((r) => r.code));

export const US_REGION_STATES: Record<UsRegion, string[]> = {
  east: [
    "CT", "DE", "DC", "FL", "GA", "IN", "KY", "ME", "MD", "MA", "MI",
    "NH", "NJ", "NY", "NC", "OH", "PA", "RI", "SC", "VT", "VA", "WV",
  ],
  central: [
    "AL", "AR", "IL", "IA", "KS", "LA", "MN", "MS", "MO", "NE", "ND",
    "OK", "SD", "TN", "TX", "WI",
    "AZ", "CO", "ID", "MT", "NM", "UT", "WY",
  ],
  west: ["CA", "OR", "WA", "NV", "AK", "HI"],
};

const REGION_BY_STATE: Record<string, UsRegion> = Object.fromEntries(
  (Object.keys(US_REGION_STATES) as UsRegion[]).flatMap((region) =>
    US_REGION_STATES[region].map((state) => [state, region])
  )
);

export function getUsRegionOfState(state: string | null | undefined): UsRegion | null {
  if (!state) return null;
  return REGION_BY_STATE[state] ?? null;
}

export function getUsRegionName(
  region: string | null | undefined,
  locale: "he" | "en" = "he"
): string {
  const r = US_REGIONS.find((x) => x.code === region);
  if (!r) return region ?? "";
  return locale === "en" ? r.en : r.he;
}

// Every state covered by the given regions.
export function statesInRegions(regions: string[]): string[] {
  return regions.flatMap((r) =>
    US_REGION_CODES.has(r) ? US_REGION_STATES[r as UsRegion] : []
  );
}

// Short description of a US responsibility area, e.g. "מזרח, מרכז + Texas"
// -- regions first, then any extra states not already inside them.
export function describeUsArea(
  regions: string[],
  states: string[],
  stateName: (code: string) => string,
  locale: "he" | "en" = "he"
): string {
  const covered = new Set(statesInRegions(regions));
  const regionPart = US_REGIONS.filter((r) => regions.includes(r.code)).map(
    (r) => (locale === "en" ? r.en : r.he)
  );
  const extra = states.filter((s) => !covered.has(s)).map(stateName);
  return [...regionPart, ...extra].join(", ");
}
