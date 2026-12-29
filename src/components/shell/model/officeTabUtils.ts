export type TabId = "morning" | "noonday" | "evening" | "compline" | "litany";

// the sidebar's trailing info for the Today row mirrors the office tabs
export const OFFICE_LABEL: Record<TabId, string> = {
  morning: "Morning",
  noonday: "Noonday",
  evening: "Evening",
  compline: "Compline",
  litany: "The Litany",
};

export const OFFICE_LABEL_1662: Partial<Record<TabId, string>> = {
  morning: "Matins",
  evening: "Evensong",
  litany: "The Litany",
};

export const OFFICE_LABEL_1962: Partial<Record<TabId, string>> = {
  morning: "Morning",
  noonday: "Mid-day",
  evening: "Evening",
  compline: "Compline",
  litany: "The Litany",
};

// the IE serves Morning and Evening Prayer and the Litany
export const OFFICE_LABEL_1662IE: Partial<Record<TabId, string>> = {
  morning: "Morning",
  evening: "Evening",
  litany: "The Litany",
};

export const OFFICE_LABEL_1928: Partial<Record<TabId, string>> = {
  morning: "Morning",
  evening: "Evening",
  litany: "The Litany",
};

// the 1662 book has Matins, Evensong and the Litany, no other daily offices
export function is1662OfficeTab(tab: TabId): boolean {
  return tab === "morning" || tab === "evening" || tab === "litany";
}

// the 1928 US BCP has Morning and Evening Prayer and the Litany
export function is1928OfficeTab(tab: TabId): boolean {
  return tab === "morning" || tab === "evening" || tab === "litany";
}

// the 1962 book has Morning and Evening Prayer, Prayers at Mid-day, Compline
// and the Litany, with no 1979-only devotions
export function is1962OfficeTab(tab: TabId): boolean {
  return (
    tab === "morning" ||
    tab === "noonday" ||
    tab === "evening" ||
    tab === "compline" ||
    tab === "litany"
  );
}

// the IE has Morning and Evening Prayer and the Litany, with no mid-day,
// compline or devotions text
export function is1662ieOfficeTab(tab: TabId): boolean {
  return tab === "morning" || tab === "evening" || tab === "litany";
}
