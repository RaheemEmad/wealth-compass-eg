import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { supabase } from "@/integrations/supabase/client";
import {
  getMarketRates,
  refreshHoldingPrices,
  type MarketRates,
  type RefreshResult,
} from "@/lib/market.functions";
import {
  currentMonthKey,
  lastNMonthKeys,
  totalsByMonth,
} from "@/lib/expenses";

export type HoldingType = "egyptian_stock" | "mutual_fund" | "gold" | "usd" | "cash";

export interface Holding {
  id: string;
  name: string;
  type: HoldingType;
  amountInvested: number; // EGP
  currentValue: number; // EGP
  ticker?: string | null;
  quantity?: number | null;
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

export interface ExpenseEntry {
  id: string;
  date: string;
  category: string;
  amount: number;
}

export interface IncomeEntry {
  id: string;
  date: string;
  category: string;
  amount: number;
  note?: string;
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
  expenses: ExpenseEntry[];
  incomeEntries: IncomeEntry[];
}

type Action =
  | { type: "hydrate"; state: WealthState }
  | { type: "updateProfile"; patch: Partial<Profile> }
  | { type: "setAllocationPhase"; phase: 1 | 2 }
  | { type: "setAllocationSplit"; category: AllocationCategory; value: number }
  | { type: "logAllocation"; entry: AllocationLogEntry }
  | { type: "addHolding"; holding: Holding }
  | { type: "updateHolding"; id: string; patch: Partial<Holding> }
  | { type: "removeHolding"; id: string }
  | { type: "applyHoldingValues"; updates: { id: string; currentValue: number }[] }
  | { type: "addDecision"; entry: DecisionEntry }
  | { type: "toggleLearning"; id: string }
  | { type: "setLearningNotes"; id: string; notes: string }
  | { type: "addReview"; entry: ReviewEntry }
  | { type: "addExpense"; entry: ExpenseEntry }
  | { type: "removeExpense"; id: string }
  | { type: "addIncome"; entry: IncomeEntry }
  | { type: "removeIncome"; id: string };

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

const EMPTY_STATE: WealthState = {
  profile: {
    monthlyIncome: 0,
    monthlyExpenses: 0,
    emergencyFund: 0,
    hasDebt: false,
    riskTolerance: "balanced",
    yearsInvesting: 0,
    disciplineScore: 5,
    knowledgeScore: 5,
  },
  allocationRules: { phase: 1, splits: { ...PHASE_1_SPLITS } },
  allocationLog: [],
  holdings: [],
  decisions: [],
  learning: [],
  reviews: [],
  netWorthHistory: [],
  expenses: [],
  incomeEntries: [],
};

function reducer(state: WealthState, action: Action): WealthState {
  switch (action.type) {
    case "hydrate":
      return action.state;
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
    case "applyHoldingValues": {
      const map = new Map(action.updates.map((u) => [u.id, u.currentValue]));
      return {
        ...state,
        holdings: state.holdings.map((h) =>
          map.has(h.id) ? { ...h, currentValue: map.get(h.id)! } : h,
        ),
      };
    }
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
    case "addExpense":
      return { ...state, expenses: [action.entry, ...state.expenses] };
    case "removeExpense":
      return { ...state, expenses: state.expenses.filter((e) => e.id !== action.id) };
    case "addIncome":
      return { ...state, incomeEntries: [action.entry, ...state.incomeEntries] };
    case "removeIncome":
      return { ...state, incomeEntries: state.incomeEntries.filter((e) => e.id !== action.id) };
    default:
      return state;
  }
}

interface WealthContextValue {
  state: WealthState;
  dispatch: React.Dispatch<Action>;
  loading: boolean;
  derived: {
    portfolioValue: number;
    portfolioCost: number;
    netWorth: number;
    monthlySurplus: number;
    currentMonthSpend: number;
    prevMonthSpend: number;
    liveSurplus: number;
    annualSavingsPace: number;
    savingsRate: number;
    emergencyTarget3: number;
    emergencyTarget6: number;
  };
  marketRates: MarketRates | null;
  refreshMarket: () => Promise<RefreshResult | null>;
  refreshing: boolean;
}

const WealthContext = createContext<WealthContextValue | null>(null);

export function WealthProvider({ children }: { children: ReactNode }) {
  const [state, rawDispatch] = useReducer(reducer, EMPTY_STATE);
  const [loading, setLoading] = useState(true);
  const userIdRef = useRef<string | null>(null);
  const [marketRates, setMarketRates] = useState<MarketRates | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Load everything from the DB on mount / when the user changes.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id ?? null;
      userIdRef.current = uid;
      if (!uid) {
        setLoading(false);
        return;
      }
      const [profileRes, rulesRes, logRes, holdingsRes, decisionsRes, learningRes, reviewsRes, nwRes, expensesRes, incomeRes] =
        await Promise.all([
          supabase.from("profile").select("*").eq("user_id", uid).maybeSingle(),
          supabase.from("allocation_rules").select("*").eq("user_id", uid).maybeSingle(),
          supabase.from("allocation_log").select("*").eq("user_id", uid).order("date", { ascending: false }),
          supabase.from("holdings").select("*").eq("user_id", uid).order("created_at", { ascending: true }),
          supabase.from("decisions").select("*").eq("user_id", uid).order("date", { ascending: false }),
          supabase.from("learning_topics").select("*").eq("user_id", uid).order("position", { ascending: true }),
          supabase.from("reviews").select("*").eq("user_id", uid).order("date", { ascending: false }),
          supabase.from("net_worth_history").select("*").eq("user_id", uid).order("date", { ascending: true }),
          supabase.from("expenses").select("*").eq("user_id", uid).order("date", { ascending: false }),
          (supabase as any).from("income_entries").select("*").eq("user_id", uid).order("date", { ascending: false }),
        ]);
      if (cancelled) return;

      const profile: Profile = profileRes.data
        ? {
            monthlyIncome: Number(profileRes.data.monthly_income) || 0,
            monthlyExpenses: Number(profileRes.data.monthly_expenses) || 0,
            emergencyFund: Number(profileRes.data.emergency_fund) || 0,
            hasDebt: !!profileRes.data.has_debt,
            riskTolerance: (profileRes.data.risk_tolerance as Profile["riskTolerance"]) ?? "balanced",
            yearsInvesting: Number(profileRes.data.years_investing) || 0,
            disciplineScore: Number(profileRes.data.discipline_score) || 5,
            knowledgeScore: Number(profileRes.data.knowledge_score) || 5,
          }
        : EMPTY_STATE.profile;

      const allocationRules: AllocationRule = rulesRes.data
        ? {
            phase: (rulesRes.data.phase === 2 ? 2 : 1),
            splits: {
              ...PHASE_1_SPLITS,
              ...((rulesRes.data.splits ?? {}) as Record<AllocationCategory, number>),
            },
          }
        : { phase: 1, splits: { ...PHASE_1_SPLITS } };

      rawDispatch({
        type: "hydrate",
        state: {
          profile,
          allocationRules,
          allocationLog: (logRes.data ?? []).map((r: any) => ({
            id: r.id,
            date: r.date,
            surplus: Number(r.surplus) || 0,
            breakdown: r.breakdown as Record<AllocationCategory, number>,
          })),
          holdings: (holdingsRes.data ?? []).map((r: any) => ({
            id: r.id,
            name: r.name,
            type: r.type as HoldingType,
            amountInvested: Number(r.amount_invested) || 0,
            currentValue: Number(r.current_value) || 0,
            ticker: r.ticker ?? null,
            quantity: r.quantity == null ? null : Number(r.quantity),
          })),
          decisions: (decisionsRes.data ?? []).map((r: any) => ({
            id: r.id,
            date: r.date,
            asset: r.asset,
            kind: r.kind as DecisionEntry["kind"],
            score: Number(r.score) || 0,
            verdict: r.verdict,
            notes: r.notes ?? undefined,
          })),
          learning: (learningRes.data ?? []).map((r: any) => ({
            id: r.id,
            title: r.title,
            complete: !!r.complete,
            notes: r.notes ?? "",
          })),
          reviews: (reviewsRes.data ?? []).map((r: any) => ({
            id: r.id,
            date: r.date,
            kind: r.kind as ReviewEntry["kind"],
            answers: (r.answers ?? {}) as Record<string, string>,
          })),
          netWorthHistory: (nwRes.data ?? []).map((r: any) => ({
            date: r.date,
            value: Number(r.value) || 0,
          })),
          expenses: (expensesRes.data ?? []).map((r: any) => ({
            id: r.id,
            date: r.date,
            category: r.category,
            amount: Number(r.amount) || 0,
          })),
          incomeEntries: ((incomeRes as any)?.data ?? []).map((r: any) => ({
            id: r.id,
            date: r.date,
            category: r.category,
            amount: Number(r.amount) || 0,
            note: r.note ?? undefined,
          })),
        },
      });
      setLoading(false);
    })();
    // Fetch market rates in the background; don't block initial render.
    void (async () => {
      try {
        const rates = await getMarketRates();
        setMarketRates(rates);
      } catch (err) {
        console.warn("market rates fetch failed", err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Wrap dispatch: apply local update immediately, then persist to DB.
  const dispatch = useMemo<React.Dispatch<Action>>(() => {
    return (action: Action) => {
      rawDispatch(action);
      void persist(action, () => userIdRef.current, state);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const derived = useMemo(() => {
    const portfolioValue = state.holdings.reduce((s, h) => s + h.currentValue, 0);
    const portfolioCost = state.holdings.reduce((s, h) => s + h.amountInvested, 0);
    const netWorth = portfolioValue + state.profile.emergencyFund;
    const monthlySurplus = state.profile.monthlyIncome - state.profile.monthlyExpenses;
    // Live figures pulled from real expense entries — single source of truth
    // shared by Dashboard, Allocation, Spending and Milestones.
    const months = lastNMonthKeys(2);
    const totals = totalsByMonth(state.expenses, months);
    const currentMonthSpend = totals[currentMonthKey()] ?? 0;
    const prevMonthSpend = totals[months[0]] ?? 0;
    const liveSurplus = Math.max(
      state.profile.monthlyIncome - (currentMonthSpend || state.profile.monthlyExpenses),
      0,
    );
    const savingsRate = state.profile.monthlyIncome
      ? (liveSurplus / state.profile.monthlyIncome) * 100
      : 0;
    const annualSavingsPace = liveSurplus * 12;
    return {
      portfolioValue,
      portfolioCost,
      netWorth,
      monthlySurplus,
      currentMonthSpend,
      prevMonthSpend,
      liveSurplus,
      annualSavingsPace,
      savingsRate,
      emergencyTarget3: state.profile.monthlyExpenses * 3,
      emergencyTarget6: state.profile.monthlyExpenses * 6,
    };
  }, [state]);

  const refreshMarket = useMemo(
    () => async () => {
      if (!userIdRef.current) return null;
      setRefreshing(true);
      try {
        const res = await refreshHoldingPrices();
        setMarketRates(res.rates);
        const ok = res.updates.filter((u) => u.ok).map((u) => ({ id: u.id, currentValue: u.currentValue }));
        if (ok.length) rawDispatch({ type: "applyHoldingValues", updates: ok });
        return res;
      } finally {
        setRefreshing(false);
      }
    },
    [],
  );

  const value = useMemo(
    () => ({ state, dispatch, derived, loading, marketRates, refreshMarket, refreshing }),
    [state, derived, loading, dispatch, marketRates, refreshMarket, refreshing],
  );

  return <WealthContext.Provider value={value}>{children}</WealthContext.Provider>;
}

// Persist an action to Supabase. Uses stateBefore (pre-mutation snapshot) as
// context for actions that need the full row (e.g. updateProfile merges patch).
async function persist(
  action: Action,
  getUserId: () => string | null,
  stateBefore: WealthState,
): Promise<void> {
  const uid = getUserId();
  if (!uid) return;
  try {
    switch (action.type) {
      case "updateProfile": {
        const merged = { ...stateBefore.profile, ...action.patch };
        await supabase.from("profile").upsert({
          user_id: uid,
          monthly_income: merged.monthlyIncome,
          monthly_expenses: merged.monthlyExpenses,
          emergency_fund: merged.emergencyFund,
          has_debt: merged.hasDebt,
          risk_tolerance: merged.riskTolerance,
          years_investing: merged.yearsInvesting,
          discipline_score: merged.disciplineScore,
          knowledge_score: merged.knowledgeScore,
          updated_at: new Date().toISOString(),
        });
        return;
      }
      case "setAllocationPhase": {
        const splits = action.phase === 1 ? PHASE_1_SPLITS : PHASE_2_SPLITS;
        await supabase.from("allocation_rules").upsert({
          user_id: uid,
          phase: action.phase,
          splits,
          updated_at: new Date().toISOString(),
        });
        return;
      }
      case "setAllocationSplit": {
        const splits = { ...stateBefore.allocationRules.splits, [action.category]: action.value };
        await supabase.from("allocation_rules").upsert({
          user_id: uid,
          phase: stateBefore.allocationRules.phase,
          splits,
          updated_at: new Date().toISOString(),
        });
        return;
      }
      case "logAllocation": {
        await supabase.from("allocation_log").insert({
          user_id: uid,
          date: action.entry.date,
          surplus: action.entry.surplus,
          breakdown: action.entry.breakdown,
        });
        return;
      }
      case "addHolding": {
        await supabase.from("holdings").insert({
          user_id: uid,
          name: action.holding.name,
          type: action.holding.type,
          amount_invested: action.holding.amountInvested,
          current_value: action.holding.currentValue,
          ticker: action.holding.ticker ?? null,
          quantity: action.holding.quantity ?? null,
        });
        return;
      }
      case "updateHolding": {
        await supabase
          .from("holdings")
          .update({
            ...(action.patch.name !== undefined && { name: action.patch.name }),
            ...(action.patch.type !== undefined && { type: action.patch.type }),
            ...(action.patch.amountInvested !== undefined && {
              amount_invested: action.patch.amountInvested,
            }),
            ...(action.patch.currentValue !== undefined && {
              current_value: action.patch.currentValue,
            }),
            ...(action.patch.ticker !== undefined && { ticker: action.patch.ticker }),
            ...(action.patch.quantity !== undefined && { quantity: action.patch.quantity }),
          })
          .eq("id", action.id);
        return;
      }
      case "removeHolding": {
        await supabase.from("holdings").delete().eq("id", action.id);
        return;
      }
      case "applyHoldingValues": {
        // Prices are already written server-side by refreshHoldingPrices;
        // nothing to persist from the client.
        return;
      }
      case "addDecision": {
        await supabase.from("decisions").insert({
          user_id: uid,
          date: action.entry.date,
          asset: action.entry.asset,
          kind: action.entry.kind,
          score: action.entry.score,
          verdict: action.entry.verdict,
          notes: action.entry.notes ?? null,
        });
        return;
      }
      case "toggleLearning": {
        const topic = stateBefore.learning.find((t) => t.id === action.id);
        if (!topic) return;
        await supabase.from("learning_topics").update({ complete: !topic.complete }).eq("id", action.id);
        return;
      }
      case "setLearningNotes": {
        await supabase.from("learning_topics").update({ notes: action.notes }).eq("id", action.id);
        return;
      }
      case "addReview": {
        await supabase.from("reviews").insert({
          user_id: uid,
          date: action.entry.date,
          kind: action.entry.kind,
          answers: action.entry.answers,
        });
        return;
      }
      case "addExpense": {
        await supabase.from("expenses").insert({
          user_id: uid,
          date: action.entry.date,
          category: action.entry.category,
          amount: action.entry.amount,
        });
        return;
      }
      case "removeExpense": {
        await supabase.from("expenses").delete().eq("id", action.id);
        return;
      }
      case "addIncome": {
        await (supabase as any).from("income_entries").insert({
          user_id: uid,
          date: action.entry.date,
          category: action.entry.category,
          amount: action.entry.amount,
          note: action.entry.note ?? null,
        });
        return;
      }
      case "removeIncome": {
        await (supabase as any).from("income_entries").delete().eq("id", action.id);
        return;
      }
    }
  } catch (err) {
    console.error("wealth persist failed", action.type, err);
  }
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