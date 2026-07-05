import { createContext, useContext, useMemo, useReducer, type ReactNode } from "react";

export type HoldingType = "egyptian_stock" | "mutual_fund" | "gold" | "usd" | "cash";

export interface Holding {
  id: string;
  name: string;
  type: HoldingType;
  amountInvested: number; // EGP
  currentValue: number; // EGP
}

export type AllocationCategory = "usd" | "emergency" | "investments" | "gold" | "cash";

export interface AllocationRule {
  phase: 1 | 2;
  splits: Record<AllocationCategory, number>; // percentages, sum 100
}

export interface AllocationLogEntry {
  id: string;
  date: string; // ISO
  surplus: number;
  breakdown: Record<AllocationCategory, number>;
}

export interface Profile {
  monthlyIncome: number;
  monthlyExpenses: number;
  emergencyFund: number;
  hasDebt: boolean;
  riskTolerance: "conservative" | "balanced" | "aggressive";
  yearsInvesting: number;
  disciplineScore: number; // 0-10 self-report
  knowledgeScore: number; // 0-10 self-report
}

export interface DecisionEntry {
  id: string;
  date: string;
  asset: string;
  kind: "buy" | "sell";
  score: number; // 0-100
  verdict: string;
  notes?: string;
}

export interface LearningTopic {
  id: string;
  title: string;
  complete: boolean;
  notes: string;
}

export interface ReviewEntry {
  id: string;
  date: string;
  kind: "monthly" | "quarterly" | "yearly";
  answers: Record<string, string>;
}

export interface NetWorthPoint {
  date: string;
  value: number;
}

export interface WealthState {
  profile: Profile;
  allocationRules: AllocationRule;
  allocationLog: AllocationLogEntry[];
  holdings: Holding[];
  decisions: DecisionEntry[];
  learning: LearningTopic[];
  reviews: ReviewEntry[];
  netWorthHistory: NetWorthPoint[];
}

type Action =
  | { type: "updateProfile"; patch: Partial<Profile> }
  | { type: "setAllocationPhase"; phase: 1 | 2 }
  | { type: "setAllocationSplit"; category: AllocationCategory; value: number }
  | { type: "logAllocation"; entry: AllocationLogEntry }
  | { type: "addHolding"; holding: Holding }
  | { type: "updateHolding"; id: string; patch: Partial<Holding> }
  | { type: "removeHolding"; id: string }
  | { type: "addDecision"; entry: DecisionEntry }
  | { type: "toggleLearning"; id: string }
  | { type: "setLearningNotes"; id: string; notes: string }
  | { type: "addReview"; entry: ReviewEntry };

const PHASE_1_SPLITS: Record<AllocationCategory, number> = {
  emergency: 60,
  usd: 15,
  investments: 15,
  gold: 5,
  cash: 5,
};

const PHASE_2_SPLITS: Record<AllocationCategory, number> = {
  emergency: 0,
  usd: 20,
  investments: 55,
  gold: 15,
  cash: 10,
};

function makeSeed(): WealthState {
  const holdings: Holding[] = [
    { id: "h1", name: "COMI (CIB)", type: "egyptian_stock", amountInvested: 260, currentValue: 295 },
    { id: "h2", name: "SWDY (Sewedy Electric)", type: "egyptian_stock", amountInvested: 220, currentValue: 240 },
    { id: "h3", name: "EAST (Eastern Company)", type: "egyptian_stock", amountInvested: 180, currentValue: 205 },
    { id: "h4", name: "TMGH (Talaat Moustafa)", type: "egyptian_stock", amountInvested: 160, currentValue: 172 },
    { id: "h5", name: "ETEL (Telecom Egypt)", type: "egyptian_stock", amountInvested: 140, currentValue: 130 },
    { id: "h6", name: "MNHD (Madinet Nasr)", type: "egyptian_stock", amountInvested: 120, currentValue: 138 },
    { id: "h7", name: "ORWE (Oriental Weavers)", type: "egyptian_stock", amountInvested: 110, currentValue: 118 },
    { id: "h8", name: "ABUK (Abou Kir Fertilizers)", type: "egyptian_stock", amountInvested: 150, currentValue: 165 },
    { id: "h9", name: "EFIH (EFG Holding)", type: "egyptian_stock", amountInvested: 100, currentValue: 96 },
    { id: "h10", name: "JUFO (Juhayna)", type: "egyptian_stock", amountInvested: 90, currentValue: 94 },
    { id: "h11", name: "PHDC (Palm Hills)", type: "egyptian_stock", amountInvested: 80, currentValue: 88 },
    { id: "h12", name: "SKPC (Sidi Kerir Petro)", type: "egyptian_stock", amountInvested: 95, currentValue: 101 },
    { id: "h13", name: "AZ Equity Fund", type: "mutual_fund", amountInvested: 260, currentValue: 278 },
    { id: "h14", name: "HSBC Money Market Fund", type: "mutual_fund", amountInvested: 220, currentValue: 232 },
    { id: "h15", name: "Gold (grams, physical)", type: "gold", amountInvested: 240, currentValue: 268 },
    { id: "h16", name: "Gold ETF (EGX)", type: "gold", amountInvested: 130, currentValue: 142 },
    { id: "h17", name: "USD cash reserve", type: "usd", amountInvested: 180, currentValue: 190 },
    { id: "h18", name: "EGP savings buffer", type: "cash", amountInvested: 65, currentValue: 65 },
  ];

  const today = new Date();
  const netWorthHistory: NetWorthPoint[] = Array.from({ length: 12 }).map((_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth() - (11 - i), 1);
    const value = 8000 + i * 1350 + (i % 3) * 400;
    return { date: d.toISOString(), value };
  });

  return {
    profile: {
      monthlyIncome: 26000,
      monthlyExpenses: 13500,
      emergencyFund: 15000,
      hasDebt: false,
      riskTolerance: "balanced",
      yearsInvesting: 1,
      disciplineScore: 7,
      knowledgeScore: 6,
    },
    allocationRules: { phase: 1, splits: { ...PHASE_1_SPLITS } },
    allocationLog: [
      {
        id: "log-seed-1",
        date: new Date(today.getFullYear(), today.getMonth() - 1, 5).toISOString(),
        surplus: 12500,
        breakdown: {
          emergency: 7500,
          usd: 1875,
          investments: 1875,
          gold: 625,
          cash: 625,
        },
      },
    ],
    holdings,
    decisions: [],
    learning: [
      { id: "t1", title: "Budgeting", complete: true, notes: "50/30/20 baseline, tracked in spreadsheet." },
      { id: "t2", title: "Asset Allocation", complete: true, notes: "" },
      { id: "t3", title: "Risk & Return", complete: false, notes: "" },
      { id: "t4", title: "Mutual Funds", complete: false, notes: "" },
      { id: "t5", title: "Financial Statements", complete: false, notes: "" },
      { id: "t6", title: "Valuation", complete: false, notes: "" },
      { id: "t7", title: "Behavioral Finance", complete: false, notes: "" },
      { id: "t8", title: "Egyptian Market Fundamentals", complete: false, notes: "" },
      { id: "t9", title: "International Investing", complete: false, notes: "" },
    ],
    reviews: [],
    netWorthHistory,
  };
}

function reducer(state: WealthState, action: Action): WealthState {
  switch (action.type) {
    case "updateProfile":
      return { ...state, profile: { ...state.profile, ...action.patch } };
    case "setAllocationPhase": {
      const splits = action.phase === 1 ? PHASE_1_SPLITS : PHASE_2_SPLITS;
      return { ...state, allocationRules: { phase: action.phase, splits: { ...splits } } };
    }
    case "setAllocationSplit":
      return {
        ...state,
        allocationRules: {
          ...state.allocationRules,
          splits: { ...state.allocationRules.splits, [action.category]: action.value },
        },
      };
    case "logAllocation":
      return { ...state, allocationLog: [action.entry, ...state.allocationLog] };
    case "addHolding":
      return { ...state, holdings: [...state.holdings, action.holding] };
    case "updateHolding":
      return {
        ...state,
        holdings: state.holdings.map((h) => (h.id === action.id ? { ...h, ...action.patch } : h)),
      };
    case "removeHolding":
      return { ...state, holdings: state.holdings.filter((h) => h.id !== action.id) };
    case "addDecision":
      return { ...state, decisions: [action.entry, ...state.decisions] };
    case "toggleLearning":
      return {
        ...state,
        learning: state.learning.map((t) =>
          t.id === action.id ? { ...t, complete: !t.complete } : t,
        ),
      };
    case "setLearningNotes":
      return {
        ...state,
        learning: state.learning.map((t) => (t.id === action.id ? { ...t, notes: action.notes } : t)),
      };
    case "addReview":
      return { ...state, reviews: [action.entry, ...state.reviews] };
    default:
      return state;
  }
}

interface WealthContextValue {
  state: WealthState;
  dispatch: React.Dispatch<Action>;
  derived: {
    portfolioValue: number;
    portfolioCost: number;
    netWorth: number;
    monthlySurplus: number;
    savingsRate: number;
    emergencyTarget3: number;
    emergencyTarget6: number;
  };
}

const WealthContext = createContext<WealthContextValue | null>(null);

export function WealthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, makeSeed);

  const derived = useMemo(() => {
    const portfolioValue = state.holdings.reduce((s, h) => s + h.currentValue, 0);
    const portfolioCost = state.holdings.reduce((s, h) => s + h.amountInvested, 0);
    const netWorth = portfolioValue + state.profile.emergencyFund;
    const monthlySurplus = state.profile.monthlyIncome - state.profile.monthlyExpenses;
    const savingsRate = state.profile.monthlyIncome
      ? (monthlySurplus / state.profile.monthlyIncome) * 100
      : 0;
    return {
      portfolioValue,
      portfolioCost,
      netWorth,
      monthlySurplus,
      savingsRate,
      emergencyTarget3: state.profile.monthlyExpenses * 3,
      emergencyTarget6: state.profile.monthlyExpenses * 6,
    };
  }, [state]);

  const value = useMemo(() => ({ state, dispatch, derived }), [state, derived]);

  return <WealthContext.Provider value={value}>{children}</WealthContext.Provider>;
}

export function useWealth() {
  const ctx = useContext(WealthContext);
  if (!ctx) throw new Error("useWealth must be used inside WealthProvider");
  return ctx;
}

export const HOLDING_TYPE_LABEL: Record<HoldingType, string> = {
  egyptian_stock: "Egyptian Stock",
  mutual_fund: "Mutual Fund",
  gold: "Gold",
  usd: "USD",
  cash: "Cash",
};

export const TARGET_ALLOCATION = {
  egyptian_stock: 35,
  mutual_fund: 30,
  gold: 15,
  usd: 15,
  cash: 5,
} as const;

export const ALLOCATION_CATEGORY_LABEL: Record<AllocationCategory, string> = {
  emergency: "Emergency Fund",
  usd: "USD Savings",
  investments: "Investments",
  gold: "Gold",
  cash: "Cash Buffer",
};