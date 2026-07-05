import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, Plus, Trash2, TrendingDown, TrendingUp } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useWealth } from "@/context/wealth-context";
import { formatEGP, formatDate, formatPct } from "@/lib/format";
import {
  BASELINE_MONTHLY_EGP,
  DEFAULT_CATEGORIES,
  byMonthAndCategory,
  categoriesUsed,
  currentMonthKey,
  lastNMonthKeys,
  totalsByMonth,
  upwardStreak,
} from "@/lib/expenses";

export const Route = createFileRoute("/_authenticated/spending")({
  head: () => ({
    meta: [
      { title: "Spending — Wealth Playbook" },
      { name: "description", content: "Track monthly spending, compare to last month, and watch for upward trends." },
    ],
  }),
  component: SpendingPage,
});

const CATEGORY_COLORS = [
  "oklch(0.82 0.15 82)", // gold
  "oklch(0.66 0.14 235)", // blue
  "oklch(0.74 0.17 155)", // green
  "oklch(0.7 0.12 300)", // purple
  "oklch(0.68 0.02 260)", // grey
  "oklch(0.66 0.22 22)", // red
  "oklch(0.78 0.14 40)", // amber
];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function SpendingPage() {
  const { state, dispatch } = useWealth();
  const { expenses } = state;

  const allCategories = useMemo(() => {
    const set = new Set<string>([...DEFAULT_CATEGORIES, ...categoriesUsed(expenses)]);
    return [...set];
  }, [expenses]);

  const [category, setCategory] = useState<string>(allCategories[0] ?? "other");
  const [customCategory, setCustomCategory] = useState("");
  const [amount, setAmount] = useState<number>(0);
  const [date, setDate] = useState<string>(todayIso());

  const months6 = useMemo(() => lastNMonthKeys(6), []);
  const totals6 = useMemo(() => totalsByMonth(expenses, months6), [expenses, months6]);
  const series6 = months6.map((m) => totals6[m]);
  const currentTotal = totals6[currentMonthKey()] ?? 0;
  const prevKey = months6[months6.length - 2];
  const prevTotal = prevKey ? totals6[prevKey] : 0;
  const delta = currentTotal - prevTotal;
  const deltaPct = prevTotal > 0 ? (delta / prevTotal) * 100 : 0;
  const streak = upwardStreak(series6);
  const overBaseline = currentTotal > BASELINE_MONTHLY_EGP;

  const chartData = useMemo(() => byMonthAndCategory(expenses, months6), [expenses, months6]);
  const chartCategories = useMemo(() => {
    const set = new Set<string>();
    for (const row of chartData) {
      for (const k of Object.keys(row)) {
        if (k !== "month" && k !== "label" && k !== "total") set.add(k);
      }
    }
    return [...set];
  }, [chartData]);

  function addExpense() {
    const finalCategory = (customCategory.trim() || category).toLowerCase();
    if (!finalCategory || amount <= 0) return;
    dispatch({
      type: "addExpense",
      entry: {
        id: `e-${Date.now()}`,
        date: new Date(date).toISOString(),
        category: finalCategory,
        amount,
      },
    });
    setAmount(0);
    setCustomCategory("");
    setDate(todayIso());
  }

  const trendGood = delta <= 0 && prevTotal > 0;

  return (
    <div className="pb-16">
      <PageHeader
        title="Spending"
        description="What you spend is what you don't invest. Watch the trend, not the noise."
      />

      <div className="grid gap-4 px-6 py-6 md:grid-cols-3 md:px-8">
        {/* Current month summary */}
        <div className="rounded-xl border border-border/60 bg-card p-6">
          <div className="text-xs uppercase tracking-widest text-muted-foreground">
            This month
          </div>
          <div
            className={`mt-2 font-display text-3xl font-semibold tabular ${
              overBaseline ? "text-[color:var(--loss)]" : "text-foreground"
            }`}
          >
            {formatEGP(currentTotal)}
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs">
            {prevTotal > 0 ? (
              <>
                {trendGood ? (
                  <TrendingDown className="h-3.5 w-3.5 text-[color:var(--gain)]" />
                ) : (
                  <TrendingUp className="h-3.5 w-3.5 text-[color:var(--loss)]" />
                )}
                <span
                  className={
                    trendGood ? "text-[color:var(--gain)]" : "text-[color:var(--loss)]"
                  }
                >
                  {delta >= 0 ? "+" : ""}
                  {formatEGP(delta)} · {formatPct(deltaPct, 1)}
                </span>
                <span className="text-muted-foreground">vs last month</span>
              </>
            ) : (
              <span className="text-muted-foreground">No prior month to compare</span>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-border/60 bg-card p-6">
          <div className="text-xs uppercase tracking-widest text-muted-foreground">
            Baseline
          </div>
          <div className="mt-2 font-display text-3xl font-semibold tabular">
            {formatEGP(BASELINE_MONTHLY_EGP)}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {overBaseline
              ? `${formatEGP(currentTotal - BASELINE_MONTHLY_EGP)} over`
              : `${formatEGP(BASELINE_MONTHLY_EGP - currentTotal)} under budget`}
          </div>
        </div>

        <div className="rounded-xl border border-border/60 bg-card p-6">
          <div className="text-xs uppercase tracking-widest text-muted-foreground">
            Entries
          </div>
          <div className="mt-2 font-display text-3xl font-semibold tabular">
            {expenses.length}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            Across {categoriesUsed(expenses).length || 0} categor
            {categoriesUsed(expenses).length === 1 ? "y" : "ies"}
          </div>
        </div>
      </div>

      {(overBaseline || streak >= 2) && (
        <div className="px-6 md:px-8">
          <div className="space-y-2">
            {overBaseline && (
              <WarningRow>
                Current month spend {formatEGP(currentTotal)} exceeds your{" "}
                {formatEGP(BASELINE_MONTHLY_EGP)} baseline. Trim before it becomes the new normal.
              </WarningRow>
            )}
            {streak >= 2 && (
              <WarningRow>
                Spending has climbed for {streak} months in a row. Review recurring categories
                (subscriptions, food) before the trend compounds.
              </WarningRow>
            )}
          </div>
        </div>
      )}

      {/* Stacked bar chart */}
      <div className="px-6 py-6 md:px-8">
        <div className="rounded-xl border border-border/60 bg-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Last 6 months</h2>
            <span className="text-xs text-muted-foreground">Stacked by category</span>
          </div>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
                <YAxis
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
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
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {chartCategories.map((cat, i) => (
                  <Bar
                    key={cat}
                    dataKey={cat}
                    stackId="spend"
                    name={cat}
                    fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]}
                    radius={i === chartCategories.length - 1 ? [4, 4, 0, 0] : undefined}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Add + list */}
      <div className="px-6 md:px-8">
        <div className="rounded-xl border border-border/60 bg-card">
          <div className="flex items-center justify-between border-b border-border/60 p-5">
            <h3 className="font-display text-base font-semibold">Expense entries</h3>
            <Badge variant="outline">{expenses.length}</Badge>
          </div>

          <div className="flex flex-wrap items-end gap-3 border-b border-border/60 p-5">
            <div className="w-44">
              <label className="text-xs uppercase tracking-widest text-muted-foreground">
                Category
              </label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="mt-1">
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
            </div>
            <div className="w-40">
              <label className="text-xs uppercase tracking-widest text-muted-foreground">
                Or new category
              </label>
              <Input
                className="mt-1"
                placeholder="e.g. utilities"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
              />
            </div>
            <div className="w-32">
              <label className="text-xs uppercase tracking-widest text-muted-foreground">
                Amount
              </label>
              <Input
                className="mt-1 tabular"
                type="number"
                min={0}
                value={amount || ""}
                onChange={(e) => setAmount(Number(e.target.value) || 0)}
              />
            </div>
            <div className="w-44">
              <label className="text-xs uppercase tracking-widest text-muted-foreground">
                Date
              </label>
              <Input
                className="mt-1"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <Button onClick={addExpense}>
              <Plus className="mr-1 h-4 w-4" /> Add expense
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-widest text-muted-foreground">
                <tr>
                  <th className="px-5 py-3 text-left">Date</th>
                  <th className="px-3 py-3 text-left">Category</th>
                  <th className="px-3 py-3 text-right">Amount</th>
                  <th className="px-3 py-3" />
                </tr>
              </thead>
              <tbody>
                {expenses.length === 0 && (
                  <tr>
                    <td className="px-5 py-8 text-center text-muted-foreground" colSpan={4}>
                      No expenses logged yet.
                    </td>
                  </tr>
                )}
                {expenses.map((e) => (
                  <tr key={e.id} className="border-t border-border/40 hover:bg-muted/20">
                    <td className="px-5 py-3 tabular">{formatDate(e.date)}</td>
                    <td className="px-3 py-3 capitalize">{e.category}</td>
                    <td className="px-3 py-3 text-right tabular">{formatEGP(e.amount)}</td>
                    <td className="px-3 py-3 text-right">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => dispatch({ type: "removeExpense", id: e.id })}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function WarningRow({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-[color:var(--loss)]/40 bg-[color:var(--loss)]/10 p-4 text-sm text-foreground/90">
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 text-[color:var(--loss)]" />
        <div>{children}</div>
      </div>
    </div>
  );
}