import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Trophy,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { InsightsPanel } from "@/components/insights-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  HOLDING_TYPE_LABEL,
  TARGET_ALLOCATION,
  useWealth,
  type HoldingType,
  type ReviewEntry,
  ALLOCATION_CATEGORY_LABEL,
  type AllocationCategory,
} from "@/context/wealth-context";
import { formatEGP, formatPct, formatDate } from "@/lib/format";
import {
  BASELINE_MONTHLY_EGP,
  DEFAULT_CATEGORIES,
  byMonthAndCategory,
  categoriesUsed,
  lastNMonthKeys,
  upwardStreak,
  totalsByMonth,
  currentMonthKey,
} from "@/lib/expenses";

export const Route = createFileRoute("/_authenticated/hub")({
  head: () => ({
    meta: [
      { title: "Financial Hub — Wealth Playbook" },
      {
        name: "description",
        content:
          "Portfolio, spending, decisions, learning, reviews and insights — one connected page.",
      },
    ],
  }),
  component: HubPage,
});

const TYPES: HoldingType[] = ["egyptian_stock", "mutual_fund", "gold", "usd", "cash"];
const DEFAULT_INCOME_CATEGORIES = ["salary", "bonus", "freelance", "dividends", "other"] as const;
const ALLOC_TYPES: HoldingType[] = ["egyptian_stock", "mutual_fund", "gold", "usd", "cash"];
const ALLOC_ORDER: AllocationCategory[] = [
  "emergency",
  "usd",
  "investments",
  "gold",
  "cash",
];
const TIERS = [
  { amount: 100_000, label: "100k", focus: "Build the habit. Emergency fund first." },
  { amount: 250_000, label: "250k", focus: "Diversify across mutual funds and gold." },
  { amount: 500_000, label: "500k", focus: "Refine allocation. Reduce single-stock risk." },
  { amount: 1_000_000, label: "1M", focus: "Compound. Add international exposure." },
  { amount: 3_000_000, label: "3M+", focus: "Preserve. Shift toward capital protection." },
];
const CATEGORY_COLORS = [
  "oklch(0.82 0.15 82)",
  "oklch(0.66 0.14 235)",
  "oklch(0.74 0.17 155)",
  "oklch(0.7 0.12 300)",
  "oklch(0.68 0.02 260)",
  "oklch(0.66 0.22 22)",
  "oklch(0.78 0.14 40)",
];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function HubPage() {
  const { state, derived, marketRates, refreshMarket, refreshing } = useWealth();
  const {
    portfolioValue,
    portfolioCost,
    netWorth,
    currentMonthSpend,
    prevMonthSpend,
    liveSurplus,
    savingsRate,
  } = derived;
  const spendDelta = currentMonthSpend - prevMonthSpend;
  const pnl = portfolioValue - portfolioCost;
  const overBaseline = currentMonthSpend > BASELINE_MONTHLY_EGP;

  const months6 = useMemo(() => lastNMonthKeys(6), []);
  const totals6 = useMemo(() => totalsByMonth(state.expenses, months6), [state.expenses, months6]);
  const series6 = months6.map((m) => totals6[m]);
  const streak = upwardStreak(series6);

  async function onRefresh() {
    try {
      const res = await refreshMarket();
      if (!res) return;
      const ok = res.updates.filter((u) => u.ok).length;
      if (ok === 0) toast.info("Add a ticker + quantity to a holding to auto-price it.");
      else
        toast.success(
          `Refreshed ${ok} holding${ok === 1 ? "" : "s"} · USD ${res.rates.usdEgp.toFixed(2)} EGP · Gold ${res.rates.goldEgpPerGram.toFixed(0)} EGP/g`,
        );
    } catch (err: any) {
      toast.error(err?.message ?? "Refresh failed");
    }
  }

  return (
    <div className="pb-16">
      <PageHeader
        title="Financial Hub"
        description="One connected view — every change here reflects everywhere else."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm" variant="outline" onClick={onRefresh} disabled={refreshing}>
              <RefreshCw className={`mr-1 h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              {refreshing ? "Refreshing…" : "Refresh prices"}
            </Button>
            {marketRates && (
              <span className="hidden text-xs text-muted-foreground md:inline">
                USD/EGP {marketRates.usdEgp.toFixed(2)} · Gold{" "}
                {marketRates.goldEgpPerGram.toFixed(0)}/g
              </span>
            )}
          </div>
        }
      />

      {/* Unified KPI strip — one snapshot instead of five */}
      <div className="grid gap-3 px-6 pt-2 md:grid-cols-5 md:px-8">
        <KPI label="Net worth" value={formatEGP(netWorth)} tone="gold" />
        <KPI
          label="Portfolio P&L"
          value={formatEGP(pnl)}
          hint={`Cost ${formatEGP(portfolioCost)}`}
          tone={pnl >= 0 ? "gain" : "loss"}
          icon={pnl >= 0 ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />}
        />
        <KPI
          label="This month"
          value={formatEGP(currentMonthSpend)}
          hint={
            prevMonthSpend > 0
              ? `${spendDelta >= 0 ? "+" : ""}${formatEGP(spendDelta)} vs last`
              : `Baseline ${formatEGP(BASELINE_MONTHLY_EGP)}`
          }
          tone={overBaseline ? "loss" : spendDelta < 0 ? "gain" : "default"}
        />
        <KPI
          label="Live surplus"
          value={formatEGP(liveSurplus)}
          hint={`${formatPct(savingsRate, 0)} savings rate`}
          tone={savingsRate >= 40 ? "gain" : "default"}
        />
        <KPI
          label="Discipline"
          value={`${state.decisions.length}`}
          hint={`${state.learning.filter((l) => l.complete).length}/${state.learning.length} topics · ${state.reviews.length} reviews`}
        />
      </div>

      {/* INCOME & CASHFLOW — the single source of truth for every calculation */}
      <SectionHeader
        title="Income & Cashflow"
        caption="Enter once. Every module downstream uses this number."
      />
      <div className="grid gap-4 px-6 md:grid-cols-3 md:px-8">
        <div className="md:col-span-1">
          <IncomeCard />
        </div>
        <div className="md:col-span-2">
          <AllocationPlanner />
        </div>
      </div>

      {/* Insights + warnings — cross-module signals */}
      <div className="grid gap-4 px-6 py-6 md:grid-cols-3 md:px-8">
        <div className="md:col-span-2">
          <InsightsPanel description="Live signals from your holdings, spending, decisions and behaviour." />
        </div>
        <div className="space-y-3">
          {overBaseline && (
            <Warn>
              Spend {formatEGP(currentMonthSpend)} exceeds baseline{" "}
              {formatEGP(BASELINE_MONTHLY_EGP)}. That's{" "}
              {formatEGP(currentMonthSpend - BASELINE_MONTHLY_EGP)} that couldn't be invested.
            </Warn>
          )}
          {streak >= 2 && (
            <Warn>Spending has climbed {streak} months in a row. Review recurring categories.</Warn>
          )}
          {pnl < 0 && portfolioCost > 0 && (
            <Warn>Portfolio unrealised loss {formatEGP(pnl)}. Check the thesis before acting.</Warn>
          )}
          {!overBaseline && streak < 2 && pnl >= 0 && (
            <div className="rounded-xl border border-[color:var(--gold)]/30 bg-[color:var(--gold)]/5 p-4 text-sm text-foreground/90">
              <div className="flex items-start gap-2">
                <Sparkles className="mt-0.5 h-4 w-4 text-[color:var(--gold)]" />
                <p>
                  On track. Live surplus of {formatEGP(liveSurplus)} available to allocate this
                  month.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MONEY — Portfolio + Spending merged into one narrative */}
      <SectionHeader title="Money" caption="What you own, what you spend, how they trend." />
      <div className="grid gap-4 px-6 md:grid-cols-2 md:px-8">
        <Card title="Allocation drift" caption="Target vs actual by asset class">
          <AllocationDrift />
        </Card>
        <Card title="Spending · last 6 months" caption="Stacked by category">
          <SpendingChart />
        </Card>
      </div>

      <div className="px-6 pt-4 md:px-8">
        <Card title="Holdings" caption="Edit values inline — everything else recomputes.">
          <HoldingsTable />
        </Card>
      </div>

      <div className="grid gap-4 px-6 pt-4 md:grid-cols-2 md:px-8">
        <Card title="Income log" caption="Salary, bonus, freelance — dated & categorised">
          <IncomePanel />
        </Card>
        <Card title="Expenses" caption="Recent entries · add below">
          <ExpensesPanel />
        </Card>
      </div>

      <div className="px-6 pt-4 md:px-8">
        <Card title="Net worth · trend">
          <NetWorthChart />
        </Card>
      </div>

      <div className="px-6 pt-4 md:px-8">
        <Card
          title="Savings vs Spending"
          caption="Monthly income, tracked spend, and what's left to save."
        >
          <SavingsFlowChart />
        </Card>
      </div>

      {/* MILESTONES — live progress from real balances */}
      <SectionHeader title="Milestones" caption="Live progress, no manual updates." />
      <div className="px-6 md:px-8">
        <MilestonesPanel />
      </div>

      {/* PLAYBOOK — Decisions + Learning + Reviews merged */}
      <SectionHeader title="Playbook" caption="Score decisions, learn, reflect. All linked." />
      <div className="grid gap-4 px-6 md:grid-cols-2 md:px-8">
        <Card title="Score a decision" caption="Buy or sell — same rulebook.">
          <DecisionScorer />
        </Card>
        <Card title="Recent decisions" caption="Every buy and sell leaves a trail.">
          <DecisionLog />
        </Card>
      </div>

      <div className="grid gap-4 px-6 pt-4 md:grid-cols-2 md:px-8">
        <Card title="Learning roadmap" caption="Master each stage before jumping ahead.">
          <LearningList />
        </Card>
        <Card title="Reflection" caption="Regular reviews beat occasional overhaul.">
          <ReviewPanel />
        </Card>
      </div>
    </div>
  );
}

/* ----------------------------- shared UI ----------------------------- */

function KPI({
  label,
  value,
  hint,
  tone = "default",
  icon,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "gain" | "loss" | "gold";
  icon?: React.ReactNode;
}) {
  const toneClass =
    tone === "gain"
      ? "text-[color:var(--gain)]"
      : tone === "loss"
        ? "text-[color:var(--loss)]"
        : tone === "gold"
          ? "text-[color:var(--gold)]"
          : "text-foreground";
  return (
    <div className="rounded-xl border border-border/60 bg-card p-4">
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className={`mt-1 flex items-center gap-1 font-display text-lg font-semibold tabular ${toneClass}`}>
        {icon}
        {value}
      </div>
      {hint && <div className="mt-0.5 text-[11px] text-muted-foreground">{hint}</div>}
    </div>
  );
}

function SectionHeader({ title, caption }: { title: string; caption: string }) {
  return (
    <div className="mt-8 flex items-baseline justify-between border-b border-border/40 px-6 pb-2 md:px-8">
      <h2 className="font-display text-2xl font-semibold tracking-tight">{title}</h2>
      <span className="text-xs text-muted-foreground">{caption}</span>
    </div>
  );
}

function Card({
  title,
  caption,
  children,
}: {
  title: string;
  caption?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border/60 bg-card p-5">
      <div className="mb-3 flex items-baseline justify-between">
        <h3 className="font-display text-base font-semibold">{title}</h3>
        {caption && <span className="text-[11px] text-muted-foreground">{caption}</span>}
      </div>
      {children}
    </div>
  );
}

function Warn({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-[color:var(--loss)]/40 bg-[color:var(--loss)]/10 p-3 text-sm">
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--loss)]" />
        <div>{children}</div>
      </div>
    </div>
  );
}

/* ----------------------------- Money widgets ----------------------------- */

function AllocationDrift() {
  const { state, derived } = useWealth();
  const total = derived.portfolioValue || 1;
  const data = ALLOC_TYPES.map((t) => {
    const actual =
      state.holdings.filter((h) => h.type === t).reduce((s, h) => s + h.currentValue, 0) / total;
    return {
      name: HOLDING_TYPE_LABEL[t],
      target: TARGET_ALLOCATION[t],
      actual: Math.round(actual * 1000) / 10,
    };
  });
  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="name" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} />
          <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} tickFormatter={(v) => `${v}%`} />
          <Tooltip
            contentStyle={{
              background: "var(--popover)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              fontSize: 12,
            }}
            formatter={(v: number) => `${v}%`}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar dataKey="target" name="Target" fill="oklch(0.55 0.02 260)" radius={[3, 3, 0, 0]} />
          <Bar dataKey="actual" name="Actual" fill="oklch(0.82 0.15 82)" radius={[3, 3, 0, 0]}>
            {data.map((d, i) => (
              <Cell
                key={i}
                fill={d.actual > d.target * 1.2 ? "oklch(0.66 0.22 22)" : "oklch(0.82 0.15 82)"}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function SpendingChart() {
  const { state } = useWealth();
  const months = useMemo(() => lastNMonthKeys(6), []);
  const data = useMemo(() => byMonthAndCategory(state.expenses, months), [state.expenses, months]);
  const cats = useMemo(() => {
    const set = new Set<string>();
    for (const r of data) for (const k of Object.keys(r)) if (!["month", "label", "total"].includes(k)) set.add(k);
    return [...set];
  }, [data]);
  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} />
          <YAxis
            tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
            tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v))}
          />
          <Tooltip
            contentStyle={{
              background: "var(--popover)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              fontSize: 12,
            }}
            formatter={(v: number) => formatEGP(v)}
          />
          {cats.map((c, i) => (
            <Bar
              key={c}
              dataKey={c}
              stackId="s"
              name={c}
              fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]}
              radius={i === cats.length - 1 ? [3, 3, 0, 0] : undefined}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function NetWorthChart() {
  const { state } = useWealth();
  const chart = state.netWorthHistory.map((p) => ({
    date: formatDate(p.date).replace(/,.*$/, ""),
    value: p.value,
  }));
  if (chart.length === 0)
    return (
      <div className="flex h-56 items-center justify-center text-sm text-muted-foreground">
        No history yet. Log allocations monthly to build a curve.
      </div>
    );
  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chart}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="date" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} />
          <YAxis
            tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
            tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
          />
          <Tooltip
            contentStyle={{
              background: "var(--popover)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              fontSize: 12,
            }}
            formatter={(v: number) => formatEGP(v)}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke="oklch(0.82 0.15 82)"
            strokeWidth={2.5}
            dot={{ r: 2, fill: "oklch(0.82 0.15 82)" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function SavingsFlowChart() {
  const { state } = useWealth();
  const months = useMemo(() => lastNMonthKeys(6), []);
  const totals = useMemo(() => totalsByMonth(state.expenses, months), [state.expenses, months]);
  const incomeTotals = useMemo(
    () => totalsByMonth(state.incomeEntries as any, months),
    [state.incomeEntries, months],
  );
  const fallbackIncome = state.profile.monthlyIncome || 0;
  const data = months.map((m) => {
    const spend = Math.round(totals[m] ?? 0);
    const income = Math.round(incomeTotals[m] || fallbackIncome);
    const savings = Math.max(income - spend, 0);
    const label = new Date(m + "-01").toLocaleString("en", { month: "short" });
    return { label, income, spend, savings };
  });
  if (data.every((d) => d.income === 0 && d.spend === 0)) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-muted-foreground">
        Log income and expenses below to see the flow.
      </div>
    );
  }
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} />
          <YAxis
            tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
            tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v))}
          />
          <Tooltip
            contentStyle={{
              background: "var(--popover)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              fontSize: 12,
            }}
            formatter={(v: number) => formatEGP(v)}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar dataKey="spend" name="Spending" fill="oklch(0.65 0.18 25)" radius={[3, 3, 0, 0]} />
          <Bar dataKey="savings" name="Savings" fill="oklch(0.72 0.16 155)" radius={[3, 3, 0, 0]} />
          <Line type="monotone" dataKey="income" name="Income" stroke="oklch(0.82 0.15 82)" strokeWidth={2} dot={{ r: 3 }} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function IncomePanel() {
  const { state, dispatch } = useWealth();
  const cats = useMemo(() => {
    const set = new Set<string>([...DEFAULT_INCOME_CATEGORIES]);
    for (const e of state.incomeEntries) set.add(e.category);
    return [...set];
  }, [state.incomeEntries]);
  const [cat, setCat] = useState<string>(cats[0] ?? "salary");
  const [custom, setCustom] = useState("");
  const [amount, setAmount] = useState<number>(0);
  const [date, setDate] = useState<string>(todayIso());

  function add() {
    const finalCat = (custom.trim() || cat).toLowerCase();
    if (!finalCat || amount <= 0) return;
    dispatch({
      type: "addIncome",
      entry: {
        id: `i-${Date.now()}`,
        date: new Date(date).toISOString(),
        category: finalCat,
        amount,
      },
    });
    setAmount(0);
    setCustom("");
    setDate(todayIso());
  }

  const recent = state.incomeEntries.slice(0, 6);

  return (
    <div>
      <ul className="space-y-1.5">
        {recent.length === 0 && (
          <li className="rounded-lg border border-dashed border-border/50 p-3 text-center text-xs text-muted-foreground">
            No income logged yet.
          </li>
        )}
        {recent.map((e) => (
          <li
            key={e.id}
            className="flex items-center justify-between rounded-lg border border-border/40 bg-muted/20 px-3 py-1.5 text-sm"
          >
            <div className="flex items-center gap-2">
              <span className="capitalize">{e.category}</span>
              <span className="text-xs text-muted-foreground">{formatDate(e.date)}</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="tabular text-[color:var(--gain)]">+{formatEGP(e.amount)}</span>
              <Button
                size="icon"
                variant="ghost"
                className="h-6 w-6"
                onClick={() => dispatch({ type: "removeIncome", id: e.id })}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {state.incomeEntries.length > recent.length && (
        <div className="mt-2 text-right text-[11px] text-muted-foreground">
          {state.incomeEntries.length - recent.length} older entries
        </div>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border/40 pt-3">
        <Select value={cat} onValueChange={setCat}>
          <SelectTrigger className="h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {cats.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          className="h-9"
          placeholder="or new source"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
        />
        <Input
          className="h-9 tabular"
          type="number"
          placeholder="Amount"
          value={amount || ""}
          onChange={(e) => setAmount(Number(e.target.value) || 0)}
        />
        <Input
          className="h-9"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <Button onClick={add} size="sm" className="col-span-2">
          <Plus className="mr-1 h-4 w-4" /> Log income
        </Button>
      </div>
    </div>
  );
}

function HoldingsTable() {
  const { state, dispatch, derived } = useWealth();
  const [name, setName] = useState("");
  const [type, setType] = useState<HoldingType>("egyptian_stock");
  const [invested, setInvested] = useState<number>(0);
  const [value, setValue] = useState<number>(0);
  const [ticker, setTicker] = useState("");
  const [qty, setQty] = useState<number>(0);
  const total = derived.portfolioValue || 1;

  function add() {
    if (!name.trim()) return;
    dispatch({
      type: "addHolding",
      holding: {
        id: `h-${Date.now()}`,
        name: name.trim(),
        type,
        amountInvested: invested,
        currentValue: value || invested,
        ticker: ticker.trim() || null,
        quantity: qty || null,
      },
    });
    setName("");
    setInvested(0);
    setValue(0);
    setTicker("");
    setQty(0);
  }

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-[10px] uppercase tracking-widest text-muted-foreground">
            <tr>
              <th className="py-2 text-left">Name</th>
              <th className="px-2 py-2 text-left">Type</th>
              <th className="px-2 py-2 text-left">Ticker</th>
              <th className="px-2 py-2 text-right">Qty</th>
              <th className="px-2 py-2 text-right">Invested</th>
              <th className="px-2 py-2 text-right">Value</th>
              <th className="px-2 py-2 text-right">P&L</th>
              <th className="px-2 py-2 text-right">%</th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody>
            {state.holdings.length === 0 && (
              <tr>
                <td colSpan={9} className="py-6 text-center text-muted-foreground">
                  No holdings yet. Add your first below.
                </td>
              </tr>
            )}
            {state.holdings.map((h) => {
              const pct = (h.currentValue / total) * 100;
              const gl = h.currentValue - h.amountInvested;
              const conc = pct > 10;
              return (
                <tr key={h.id} className="border-t border-border/40">
                  <td className="py-2 pr-2 font-medium">{h.name}</td>
                  <td className="px-2 py-2 text-xs text-muted-foreground">
                    {HOLDING_TYPE_LABEL[h.type]}
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      className="h-8 w-20 text-xs uppercase"
                      value={h.ticker ?? ""}
                      onChange={(e) =>
                        dispatch({
                          type: "updateHolding",
                          id: h.id,
                          patch: { ticker: e.target.value.trim() || null },
                        })
                      }
                    />
                  </td>
                  <td className="px-2 py-2 text-right">
                    <Input
                      className="ml-auto h-8 w-16 text-right tabular"
                      type="number"
                      value={h.quantity ?? ""}
                      onChange={(e) =>
                        dispatch({
                          type: "updateHolding",
                          id: h.id,
                          patch: { quantity: e.target.value === "" ? null : Number(e.target.value) || 0 },
                        })
                      }
                    />
                  </td>
                  <td className="px-2 py-2 text-right">
                    <Input
                      className="ml-auto h-8 w-24 text-right tabular"
                      type="number"
                      value={h.amountInvested}
                      onChange={(e) =>
                        dispatch({
                          type: "updateHolding",
                          id: h.id,
                          patch: { amountInvested: Number(e.target.value) || 0 },
                        })
                      }
                    />
                  </td>
                  <td className="px-2 py-2 text-right">
                    <Input
                      className="ml-auto h-8 w-24 text-right tabular"
                      type="number"
                      value={h.currentValue}
                      onChange={(e) =>
                        dispatch({
                          type: "updateHolding",
                          id: h.id,
                          patch: { currentValue: Number(e.target.value) || 0 },
                        })
                      }
                    />
                  </td>
                  <td
                    className={`px-2 py-2 text-right tabular ${
                      gl >= 0 ? "text-[color:var(--gain)]" : "text-[color:var(--loss)]"
                    }`}
                  >
                    {gl >= 0 ? "+" : ""}
                    {formatEGP(gl)}
                  </td>
                  <td className="px-2 py-2 text-right tabular">
                    <span
                      className={
                        conc
                          ? "inline-flex items-center gap-1 rounded-full bg-[color:var(--loss)]/15 px-1.5 text-[color:var(--loss)]"
                          : ""
                      }
                    >
                      {conc && <AlertTriangle className="h-3 w-3" />}
                      {formatPct(pct, 1)}
                    </span>
                  </td>
                  <td className="py-2 text-right">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => dispatch({ type: "removeHolding", id: h.id })}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-border/40 pt-4">
        <Input
          className="w-40"
          placeholder="Name (e.g. COMI)"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Select value={type} onValueChange={(v) => setType(v as HoldingType)}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {HOLDING_TYPE_LABEL[t]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          className="w-24 uppercase"
          placeholder="Ticker"
          value={ticker}
          onChange={(e) => setTicker(e.target.value)}
          disabled={type === "usd" || type === "gold" || type === "cash"}
        />
        <Input
          className="w-20 tabular"
          type="number"
          placeholder="Qty"
          value={qty || ""}
          onChange={(e) => setQty(Number(e.target.value) || 0)}
        />
        <Input
          className="w-28 tabular"
          type="number"
          placeholder="Invested"
          value={invested || ""}
          onChange={(e) => setInvested(Number(e.target.value) || 0)}
        />
        <Input
          className="w-28 tabular"
          type="number"
          placeholder="Current"
          value={value || ""}
          onChange={(e) => setValue(Number(e.target.value) || 0)}
        />
        <Button onClick={add} size="sm">
          <Plus className="mr-1 h-4 w-4" /> Add
        </Button>
      </div>
    </div>
  );
}

function ExpensesPanel() {
  const { state, dispatch } = useWealth();
  const allCategories = useMemo(() => {
    const set = new Set<string>([...DEFAULT_CATEGORIES, ...categoriesUsed(state.expenses)]);
    return [...set];
  }, [state.expenses]);
  const [cat, setCat] = useState<string>(allCategories[0] ?? "other");
  const [custom, setCustom] = useState("");
  const [amount, setAmount] = useState<number>(0);
  const [date, setDate] = useState<string>(todayIso());

  function add() {
    const finalCat = (custom.trim() || cat).toLowerCase();
    if (!finalCat || amount <= 0) return;
    dispatch({
      type: "addExpense",
      entry: {
        id: `e-${Date.now()}`,
        date: new Date(date).toISOString(),
        category: finalCat,
        amount,
      },
    });
    setAmount(0);
    setCustom("");
    setDate(todayIso());
  }

  const recent = state.expenses.slice(0, 6);

  return (
    <div>
      <ul className="space-y-1.5">
        {recent.length === 0 && (
          <li className="rounded-lg border border-dashed border-border/50 p-3 text-center text-xs text-muted-foreground">
            No expenses yet.
          </li>
        )}
        {recent.map((e) => (
          <li
            key={e.id}
            className="flex items-center justify-between rounded-lg border border-border/40 bg-muted/20 px-3 py-1.5 text-sm"
          >
            <div className="flex items-center gap-2">
              <span className="capitalize">{e.category}</span>
              <span className="text-xs text-muted-foreground">{formatDate(e.date)}</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="tabular">{formatEGP(e.amount)}</span>
              <Button
                size="icon"
                variant="ghost"
                className="h-6 w-6"
                onClick={() => dispatch({ type: "removeExpense", id: e.id })}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {state.expenses.length > recent.length && (
        <div className="mt-2 text-right text-[11px] text-muted-foreground">
          {state.expenses.length - recent.length} older entries
        </div>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border/40 pt-3">
        <Select value={cat} onValueChange={setCat}>
          <SelectTrigger className="h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {allCategories.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          className="h-9"
          placeholder="or new category"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
        />
        <Input
          className="h-9 tabular"
          type="number"
          placeholder="Amount"
          value={amount || ""}
          onChange={(e) => setAmount(Number(e.target.value) || 0)}
        />
        <Input
          className="h-9"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <Button onClick={add} size="sm" className="col-span-2">
          <Plus className="mr-1 h-4 w-4" /> Log expense
        </Button>
      </div>
    </div>
  );
}

/* ----------------------------- Playbook widgets ----------------------------- */

const BUY_QUESTIONS = [
  { id: "b1", section: "Business", text: "Can I explain how it makes money in one sentence?" },
  { id: "b2", section: "Business", text: "Is the competitive advantage clear and durable?" },
  { id: "f1", section: "Financials", text: "Is revenue growing (or stable for a clear reason)?" },
  { id: "f2", section: "Financials", text: "Are margins healthy and debt manageable?" },
  { id: "f3", section: "Financials", text: "Are cash flows positive and consistent?" },
  { id: "v1", section: "Valuation", text: "Is P/E reasonable vs sector and history?" },
  { id: "v2", section: "Valuation", text: "Would I buy more if it dropped 20% (conviction)?" },
  { id: "r1", section: "Risk", text: "Will this stay under 10% of portfolio?" },
  { id: "r2", section: "Risk", text: "Can I hold for 3+ years without needing the cash?" },
  { id: "r3", section: "Risk", text: "Am I comfortable with the sector's specific risks?" },
];

const SELL_QUESTIONS = [
  { id: "s1", text: "Has the original thesis been broken?" },
  { id: "s2", text: "Have fundamentals materially deteriorated (not just price)?" },
  { id: "s3", text: "Do I need this cash for a defined life goal?" },
  { id: "s4", text: "Am I rebalancing back to target weights?" },
];

function DecisionScorer() {
  const { dispatch } = useWealth();
  const [kind, setKind] = useState<"buy" | "sell">("buy");
  const [asset, setAsset] = useState("");
  const [ans, setAns] = useState<Record<string, boolean>>({});

  const qs = kind === "buy" ? BUY_QUESTIONS : SELL_QUESTIONS.map((q) => ({ ...q, section: "Sell" }));
  const yes = qs.filter((q) => ans[q.id]).length;
  const score = kind === "buy" ? Math.round((yes / qs.length) * 100) : yes > 0 ? 100 : 0;
  const verdict =
    kind === "buy"
      ? score >= 80
        ? "Proceed"
        : score >= 60
          ? "Reconsider"
          : "Do not buy"
      : yes > 0
        ? "Valid reason to sell"
        : "No valid reason — hold";

  function log() {
    dispatch({
      type: "addDecision",
      entry: {
        id: `d-${Date.now()}`,
        date: new Date().toISOString(),
        asset: asset.trim() || "(unnamed)",
        kind,
        score,
        verdict,
      },
    });
    setAns({});
    setAsset("");
  }

  const grouped = qs.reduce<Record<string, typeof qs>>((acc, q) => {
    (acc[q.section] ??= []).push(q);
    return acc;
  }, {});

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-md border border-border/60 p-0.5">
          {(["buy", "sell"] as const).map((k) => (
            <button
              key={k}
              onClick={() => {
                setKind(k);
                setAns({});
              }}
              className={`rounded px-3 py-1 text-xs font-medium uppercase tracking-widest ${
                kind === k ? "bg-primary text-primary-foreground" : "text-muted-foreground"
              }`}
            >
              {k}
            </button>
          ))}
        </div>
        <Input
          className="h-9 flex-1"
          placeholder="Asset (e.g. COMI)"
          value={asset}
          onChange={(e) => setAsset(e.target.value)}
        />
      </div>

      <div className="space-y-3">
        {Object.entries(grouped).map(([section, list]) => (
          <div key={section}>
            <div className="mb-1 text-[10px] uppercase tracking-widest text-muted-foreground">
              {section}
            </div>
            <ul className="space-y-1">
              {list.map((q) => {
                const active = ans[q.id];
                return (
                  <li
                    key={q.id}
                    className="flex items-start gap-2 rounded-md border border-border/40 bg-muted/20 px-2 py-1.5"
                  >
                    <button
                      onClick={() => setAns((a) => ({ ...a, [q.id]: !a[q.id] }))}
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                        active
                          ? "border-[color:var(--gain)] bg-[color:var(--gain)] text-background"
                          : "border-border"
                      }`}
                      aria-label={active ? "Unset" : "Set"}
                    >
                      {active && <Check className="h-3 w-3" />}
                    </button>
                    <span className="text-sm">{q.text}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between border-t border-border/40 pt-3">
        <div className="text-sm">
          <span className="text-muted-foreground">Score</span>{" "}
          <span className="tabular font-semibold text-[color:var(--gold)]">{score}</span>
          <span className="ml-2 text-xs text-muted-foreground">· {verdict}</span>
        </div>
        <Button size="sm" onClick={log}>
          Log decision
        </Button>
      </div>
    </div>
  );
}

function DecisionLog() {
  const { state } = useWealth();
  if (state.decisions.length === 0)
    return (
      <p className="rounded-lg border border-dashed border-border/50 p-4 text-center text-sm text-muted-foreground">
        No decisions logged yet.
      </p>
    );
  return (
    <ul className="space-y-1.5">
      {state.decisions.slice(0, 8).map((d) => (
        <li
          key={d.id}
          className="flex items-center justify-between rounded-md border border-border/40 bg-muted/20 px-3 py-1.5 text-sm"
        >
          <div>
            <span className="font-medium">{d.asset}</span>
            <span className="ml-2 text-[10px] uppercase tracking-widest text-muted-foreground">
              {d.kind}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="tabular text-xs text-muted-foreground">{formatDate(d.date)}</span>
            <span className="tabular font-semibold text-[color:var(--gold)]">{d.score}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

function LearningList() {
  const { state, dispatch } = useWealth();
  const [openId, setOpenId] = useState<string | null>(null);
  const done = state.learning.filter((t) => t.complete).length;
  const pct = state.learning.length ? Math.round((done / state.learning.length) * 100) : 0;
  return (
    <div>
      <div className="mb-3 flex items-center justify-between text-xs">
        <span className="text-muted-foreground">
          {done} / {state.learning.length} complete
        </span>
        <span className="tabular font-semibold text-[color:var(--gold)]">{pct}%</span>
      </div>
      <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div className="h-full bg-[color:var(--gold)]" style={{ width: `${pct}%` }} />
      </div>
      <ul className="space-y-1.5">
        {state.learning.map((t, i) => {
          const open = openId === t.id;
          return (
            <li key={t.id} className="rounded-md border border-border/40 bg-muted/20">
              <div className="flex items-center gap-2 px-2 py-1.5">
                <button
                  onClick={() => dispatch({ type: "toggleLearning", id: t.id })}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    t.complete
                      ? "border-[color:var(--gain)] bg-[color:var(--gain)] text-background"
                      : "border-border"
                  }`}
                >
                  {t.complete && <Check className="h-3 w-3" />}
                </button>
                <span className="text-[11px] tabular text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span
                  className={`flex-1 text-sm ${t.complete ? "text-muted-foreground line-through" : ""}`}
                >
                  {t.title}
                </span>
                <button
                  onClick={() => setOpenId(open ? null : t.id)}
                  className="text-xs text-muted-foreground hover:text-foreground"
                  aria-label="Toggle notes"
                >
                  <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
                </button>
              </div>
              {open && (
                <div className="border-t border-border/40 px-2 py-2">
                  <Textarea
                    className="min-h-[60px] text-sm"
                    placeholder="Your notes…"
                    value={t.notes}
                    onChange={(e) =>
                      dispatch({ type: "setLearningNotes", id: t.id, notes: e.target.value })
                    }
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const REVIEW_PROMPTS: Record<ReviewEntry["kind"], string[]> = {
  monthly: [
    "Did I stick to my allocation rule this month?",
    "Biggest win or mistake?",
    "Any emotional decisions?",
    "One thing to do differently.",
  ],
  quarterly: [
    "Any holding above 10% of portfolio?",
    "Any thesis to revisit?",
    "Do I need to rebalance?",
    "Are cash reserves healthy?",
  ],
  yearly: [
    "How did net worth change this year?",
    "Did I hit last year's goals?",
    "Goals for next year?",
    "Life changes that shift risk tolerance?",
  ],
};

function ReviewPanel() {
  const { state, dispatch } = useWealth();
  const [kind, setKind] = useState<ReviewEntry["kind"]>("monthly");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  function submit() {
    dispatch({
      type: "addReview",
      entry: {
        id: `rv-${Date.now()}`,
        date: new Date().toISOString(),
        kind,
        answers,
      },
    });
    setAnswers({});
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-1 rounded-md border border-border/60 p-0.5">
        {(["monthly", "quarterly", "yearly"] as const).map((k) => (
          <button
            key={k}
            onClick={() => {
              setKind(k);
              setAnswers({});
            }}
            className={`flex-1 rounded px-2 py-1 text-xs font-medium capitalize ${
              kind === k ? "bg-primary text-primary-foreground" : "text-muted-foreground"
            }`}
          >
            {k}
          </button>
        ))}
      </div>
      <ul className="space-y-2">
        {REVIEW_PROMPTS[kind].map((q) => (
          <li key={q}>
            <label className="text-[11px] text-muted-foreground">{q}</label>
            <Textarea
              className="mt-1 min-h-[42px] text-sm"
              value={answers[q] ?? ""}
              onChange={(e) => setAnswers((a) => ({ ...a, [q]: e.target.value }))}
            />
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between border-t border-border/40 pt-3">
        <span className="text-xs text-muted-foreground">
          {state.reviews.length} review{state.reviews.length === 1 ? "" : "s"} logged
          {saved && <span className="ml-2 text-[color:var(--gain)]">· saved</span>}
        </span>
        <Button size="sm" onClick={submit}>
          Save review
        </Button>
      </div>
      {state.reviews.length > 0 && (
        <ul className="space-y-1 border-t border-border/40 pt-3">
          {state.reviews.slice(0, 4).map((r) => (
            <li key={r.id} className="flex items-center justify-between text-xs">
              <span className="capitalize">{r.kind} review</span>
              <span className="tabular text-muted-foreground">{formatDate(r.date)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// touched to keep import used
void currentMonthKey;

/* ----------------------------- Income & Allocation ----------------------------- */

function IncomeCard() {
  const { state, dispatch, derived } = useWealth();
  const [income, setIncome] = useState<number>(state.profile.monthlyIncome);
  useEffect(() => {
    setIncome(state.profile.monthlyIncome);
  }, [state.profile.monthlyIncome]);

  function commit(v: number) {
    if (v === state.profile.monthlyIncome) return;
    dispatch({ type: "updateProfile", patch: { monthlyIncome: v } });
  }

  const spent = derived.currentMonthSpend;
  const surplus = derived.liveSurplus;
  const rate = derived.savingsRate;

  return (
    <div className="rounded-xl border-2 border-[color:var(--gold)]/40 bg-gradient-to-br from-[color:var(--gold)]/5 to-transparent p-5">
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-muted-foreground">
        <Wallet className="h-3.5 w-3.5 text-[color:var(--gold)]" />
        Monthly income (EGP)
      </div>
      <div className="mt-2">
        <Input
          type="number"
          value={income || ""}
          placeholder="0"
          onChange={(e) => setIncome(Number(e.target.value) || 0)}
          onBlur={() => commit(income)}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          }}
          className="h-14 border-none bg-transparent px-0 font-display text-3xl font-semibold tabular text-[color:var(--gold)] shadow-none focus-visible:ring-0"
        />
      </div>
      <p className="text-[11px] text-muted-foreground">
        Edit once — allocation, milestones, insights and projections all update.
      </p>

      <div className="mt-4 grid grid-cols-3 gap-3 border-t border-border/40 pt-4 text-xs">
        <div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Spent</div>
          <div className="mt-0.5 tabular font-semibold">{formatEGP(spent)}</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Surplus</div>
          <div
            className={`mt-0.5 tabular font-semibold ${
              surplus > 0 ? "text-[color:var(--gain)]" : "text-muted-foreground"
            }`}
          >
            {formatEGP(surplus)}
          </div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Rate</div>
          <div className="mt-0.5 tabular font-semibold">{formatPct(rate, 0)}</div>
        </div>
      </div>
    </div>
  );
}

function AllocationPlanner() {
  const { state, dispatch, derived } = useWealth();
  const splits = state.allocationRules.splits;
  const phase = state.allocationRules.phase;
  const surplus = derived.liveSurplus;
  const sum = ALLOC_ORDER.reduce((s, k) => s + splits[k], 0);
  const balanced = Math.round(sum) === 100;

  const breakdown = ALLOC_ORDER.reduce(
    (acc, k) => {
      acc[k] = Math.round((surplus * splits[k]) / 100);
      return acc;
    },
    {} as Record<AllocationCategory, number>,
  );

  function logMonth() {
    dispatch({
      type: "logAllocation",
      entry: {
        id: `log-${Date.now()}`,
        date: new Date().toISOString(),
        surplus,
        breakdown,
      },
    });
    toast.success("Month logged. Milestones & net worth updated.");
  }

  return (
    <div className="rounded-xl border border-border/60 bg-card p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-semibold">Monthly Allocation Planner</h3>
          <p className="text-[11px] text-muted-foreground">
            Splitting {formatEGP(surplus)} of live surplus by rule — not by mood.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-full border border-border/60 bg-muted/40 p-1">
          {[1, 2].map((p) => (
            <button
              key={p}
              onClick={() =>
                dispatch({ type: "setAllocationPhase", phase: p as 1 | 2 })
              }
              className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                phase === p
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Phase {p}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-2">
        {ALLOC_ORDER.map((k) => (
          <div key={k} className="flex items-center gap-3">
            <div className="w-32 text-sm">{ALLOCATION_CATEGORY_LABEL[k]}</div>
            <Input
              type="number"
              min={0}
              max={100}
              value={splits[k]}
              onChange={(e) => {
                const v = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                dispatch({ type: "setAllocationSplit", category: k, value: v });
              }}
              className="h-8 w-20 tabular"
            />
            <span className="text-xs text-muted-foreground">%</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-[color:var(--gold)]"
                style={{ width: `${Math.min(100, splits[k])}%` }}
              />
            </div>
            <div className="w-24 text-right tabular text-sm">{formatEGP(breakdown[k])}</div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-border/40 pt-3">
        <div className="text-xs">
          Total{" "}
          <span
            className={`tabular font-semibold ${
              balanced ? "text-[color:var(--gain)]" : "text-[color:var(--loss)]"
            }`}
          >
            {sum}%
          </span>
          {!balanced && (
            <span className="ml-2 text-muted-foreground">must sum to 100</span>
          )}
        </div>
        <Button size="sm" onClick={logMonth} disabled={!balanced || surplus <= 0}>
          Log this month
        </Button>
      </div>

      {state.allocationLog.length > 0 && (
        <div className="mt-3 text-[11px] text-muted-foreground">
          {state.allocationLog.length} month
          {state.allocationLog.length === 1 ? "" : "s"} logged · last{" "}
          {formatDate(state.allocationLog[0].date)}
        </div>
      )}
    </div>
  );
}

/* ----------------------------- Milestones ----------------------------- */

function MilestonesPanel() {
  const { derived } = useWealth();
  const nw = derived.netWorth;
  const currentIndex = TIERS.findIndex((t) => nw < t.amount);
  const activeIndex = currentIndex === -1 ? TIERS.length - 1 : currentIndex;
  const nextTier = TIERS[activeIndex];
  const prevAmount = activeIndex > 0 ? TIERS[activeIndex - 1].amount : 0;
  const progressToNext =
    nextTier && nw < nextTier.amount
      ? Math.min(100, ((nw - prevAmount) / (nextTier.amount - prevAmount)) * 100)
      : 100;
  const pace = derived.annualSavingsPace;
  const remaining = Math.max(0, (nextTier?.amount ?? 0) - nw);
  const monthsToNext = pace > 0 ? Math.ceil((remaining / pace) * 12) : null;

  return (
    <div className="rounded-xl border border-border/60 bg-card p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Net worth
          </div>
          <div className="mt-1 font-display text-2xl font-semibold tabular text-[color:var(--gold)]">
            {formatEGP(nw)}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
            To {nextTier.label}
          </div>
          <div className="mt-1 font-display text-lg tabular">
            {monthsToNext == null
              ? "—"
              : monthsToNext > 240
                ? "20+ yrs"
                : monthsToNext >= 12
                  ? `${Math.round(monthsToNext / 12)} yrs`
                  : `${monthsToNext} mo`}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {formatEGP(remaining)} · pace {formatEGP(pace)}/yr
          </div>
        </div>
      </div>

      <div className="relative mt-8 h-2 w-full rounded-full bg-muted">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-[color:var(--gold)]"
          style={{
            width: `${Math.min(
              100,
              (activeIndex / (TIERS.length - 1)) * 100 +
                progressToNext / (TIERS.length - 1),
            )}%`,
          }}
        />
        <div className="absolute -top-1 flex w-full justify-between">
          {TIERS.map((t, i) => {
            const reached = nw >= t.amount || i < activeIndex;
            return (
              <div
                key={t.label}
                className={`flex h-4 w-4 items-center justify-center rounded-full border-2 ${
                  reached
                    ? "border-[color:var(--gold)] bg-[color:var(--gold)]"
                    : i === activeIndex
                      ? "border-[color:var(--gold)] bg-background"
                      : "border-border bg-background"
                }`}
              />
            );
          })}
        </div>
        <div className="mt-6 flex w-full justify-between text-[11px] tabular text-muted-foreground">
          {TIERS.map((t) => (
            <span key={t.label}>{t.label}</span>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-3 lg:grid-cols-5">
        {TIERS.map((t, i) => {
          const reached = nw >= t.amount;
          const active = i === activeIndex && !reached;
          return (
            <div
              key={t.label}
              className={`rounded-lg border p-3 text-sm transition-colors ${
                active
                  ? "border-[color:var(--gold)]/60 bg-[color:var(--gold)]/5"
                  : reached
                    ? "border-[color:var(--gain)]/40 bg-[color:var(--gain)]/5"
                    : "border-border/60"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="font-display text-base font-semibold">{t.label}</div>
                {reached && <Trophy className="h-4 w-4 text-[color:var(--gain)]" />}
              </div>
              <div className="mt-0.5 text-[11px] tabular text-muted-foreground">
                {formatEGP(t.amount)}
              </div>
              <p className="mt-2 text-xs text-foreground/80">{t.focus}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}