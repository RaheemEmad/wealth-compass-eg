import type { ExpenseEntry } from "@/context/wealth-context";

export const BASELINE_MONTHLY_EGP = 13500;

export function monthKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function currentMonthKey(now: Date = new Date()): string {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function lastNMonthKeys(n: number, now: Date = new Date()): string[] {
  const keys: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    keys.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return keys;
}

export function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1, 1));
  return d.toLocaleDateString("en-GB", { month: "short", year: "2-digit" });
}

export function totalsByMonth(expenses: ExpenseEntry[], keys: string[]): Record<string, number> {
  const totals: Record<string, number> = Object.fromEntries(keys.map((k) => [k, 0]));
  for (const e of expenses) {
    const k = monthKey(e.date);
    if (k in totals) totals[k] += e.amount;
  }
  return totals;
}

export function byMonthAndCategory(
  expenses: ExpenseEntry[],
  keys: string[],
): { month: string; label: string; total: number; [category: string]: number | string }[] {
  const rows = keys.map((k) => ({ month: k, label: monthLabel(k), total: 0 } as any));
  const idx = new Map(rows.map((r, i) => [r.month, i]));
  for (const e of expenses) {
    const k = monthKey(e.date);
    const i = idx.get(k);
    if (i == null) continue;
    const row = rows[i];
    row[e.category] = (Number(row[e.category]) || 0) + e.amount;
    row.total += e.amount;
  }
  return rows;
}

/**
 * Detects whether the last N months (excluding oldest) each rose vs the prior month.
 * Returns the streak length (0 = no upward trend).
 */
export function upwardStreak(monthlyTotals: number[]): number {
  let streak = 0;
  for (let i = monthlyTotals.length - 1; i > 0; i--) {
    const prev = monthlyTotals[i - 1];
    const curr = monthlyTotals[i];
    if (prev > 0 && curr > prev) streak++;
    else break;
  }
  return streak;
}

export function categoriesUsed(expenses: ExpenseEntry[]): string[] {
  const set = new Set<string>();
  for (const e of expenses) set.add(e.category);
  return [...set];
}

export const DEFAULT_CATEGORIES = ["rent", "food", "transport", "subscriptions", "other"] as const;