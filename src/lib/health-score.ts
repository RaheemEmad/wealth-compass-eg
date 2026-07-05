import type { WealthState } from "@/context/wealth-context";
import {
  BASELINE_MONTHLY_EGP,
  lastNMonthKeys,
  totalsByMonth,
  upwardStreak,
} from "./expenses";

export interface HealthCategory {
  key: string;
  label: string;
  score: number; // 0-10
}

export interface HealthResult {
  total: number;
  categories: HealthCategory[];
}

interface Derived {
  portfolioValue: number;
  savingsRate: number;
  emergencyTarget6: number;
}

export function computeHealthScore(state: WealthState, derived: Derived): HealthResult {
  const { profile, holdings, expenses } = state;

  const income = clamp01(profile.monthlyIncome / 25000) * 10;
  const savings = clamp01(derived.savingsRate / 50) * 10;
  const debt = profile.hasDebt ? 4 : 10;
  const risk =
    profile.riskTolerance === "balanced" ? 9 : profile.riskTolerance === "aggressive" ? 7 : 6;
  // Discipline: start from self-report, then adjust based on real spending trend.
  // - Streak of 2+ months of rising spend → penalty.
  // - Current month over the 13,500 EGP baseline → penalty scaled to overage.
  // - Current month below baseline with no upward streak → small bonus.
  const months = lastNMonthKeys(6);
  const totals = totalsByMonth(expenses, months);
  const series = months.map((m) => totals[m]);
  const current = series[series.length - 1] ?? 0;
  const streak = upwardStreak(series);
  let discipline = clamp(profile.disciplineScore, 0, 10);
  if (streak >= 2) discipline -= Math.min(3, streak);
  if (current > BASELINE_MONTHLY_EGP) {
    const over = (current - BASELINE_MONTHLY_EGP) / BASELINE_MONTHLY_EGP;
    discipline -= Math.min(3, over * 6);
  } else if (current > 0 && streak === 0) {
    discipline += 0.5;
  }
  discipline = clamp(discipline, 0, 10);
  const knowledge = clamp(profile.knowledgeScore, 0, 10);
  const emergency = derived.emergencyTarget6
    ? clamp01(profile.emergencyFund / derived.emergencyTarget6) * 10
    : 0;

  // Portfolio structure: penalize if any single holding > 10% or > 10 individual stocks
  const total = holdings.reduce((s, h) => s + h.currentValue, 0);
  let structure = 10;
  if (total > 0) {
    const maxShare = Math.max(...holdings.map((h) => h.currentValue / total));
    if (maxShare > 0.1) structure -= (maxShare - 0.1) * 40;
    const stockCount = holdings.filter((h) => h.type === "egyptian_stock").length;
    if (stockCount > 10) structure -= (stockCount - 10) * 0.5;
    structure = clamp(structure, 0, 10);
  }

  const categories: HealthCategory[] = [
    { key: "income", label: "Income Stability", score: income },
    { key: "savings", label: "Savings Rate", score: savings },
    { key: "debt", label: "Debt Load", score: debt },
    { key: "risk", label: "Risk Tolerance", score: risk },
    { key: "discipline", label: "Discipline", score: discipline },
    { key: "knowledge", label: "Investing Knowledge", score: knowledge },
    { key: "emergency", label: "Emergency Fund", score: emergency },
    { key: "structure", label: "Portfolio Structure", score: structure },
  ];

  const total10 =
    categories.reduce((s, c) => s + c.score, 0) / categories.length;

  return { total: total10, categories };
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}
function clamp01(n: number) {
  return clamp(n, 0, 1);
}