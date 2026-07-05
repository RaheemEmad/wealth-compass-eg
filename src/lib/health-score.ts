import type { WealthState } from "@/context/wealth-context";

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
  const { profile, holdings } = state;

  const income = clamp01(profile.monthlyIncome / 25000) * 10;
  const savings = clamp01(derived.savingsRate / 50) * 10;
  const debt = profile.hasDebt ? 4 : 10;
  const risk =
    profile.riskTolerance === "balanced" ? 9 : profile.riskTolerance === "aggressive" ? 7 : 6;
  const discipline = clamp(profile.disciplineScore, 0, 10);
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