// Indian-calendar date helpers for admin filters. Dates are "YYYY-MM-DD" in IST.

const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });

export function istToday(): string {
  return fmt.format(new Date());
}

export function istDaysAgo(n: number): string {
  return fmt.format(new Date(Date.now() - n * 24 * 3600 * 1000));
}

export type RangeKey = "today" | "yesterday" | "7d" | "30d" | "90d" | "all" | "custom";

export const RANGE_TABS: { key: Exclude<RangeKey, "custom">; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "7d", label: "Last 7 days" },
  { key: "30d", label: "Last 30 days" },
  { key: "90d", label: "Last 90 days" },
  { key: "all", label: "All time" },
];

/** from/to (inclusive, IST days) for a preset; empty strings mean "no limit". */
export function rangeFor(key: RangeKey): { from: string; to: string } {
  switch (key) {
    case "today":
      return { from: istToday(), to: istToday() };
    case "yesterday":
      return { from: istDaysAgo(1), to: istDaysAgo(1) };
    case "7d":
      return { from: istDaysAgo(6), to: istToday() };
    case "30d":
      return { from: istDaysAgo(29), to: istToday() };
    case "90d":
      return { from: istDaysAgo(89), to: istToday() };
    default:
      return { from: "", to: "" };
  }
}

export function formatIST(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}
