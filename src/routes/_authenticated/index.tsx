import { createFileRoute } from "@tanstack/react-router";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ArrowDown, ArrowUp, ShieldCheck, TrendingUp, Wallet, Activity } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { StatTile } from "@/components/stat-tile";
import { InsightsPanel } from "@/components/insights-panel";
import {
  ALLOCATION_CATEGORY_LABEL,
  useWealth,
  type AllocationCategory,
} from "@/context/wealth-context";
import { formatEGP, formatPct } from "@/lib/format";
import { computeHealthScore } from "@/lib/health-score";
import { currentMonthKey, lastNMonthKeys, totalsByMonth } from "@/lib/expenses";

export const Route = createFileRoute("/_authenticated/")({
  component: Dashboard,
});

const CHART_COLORS: Record<AllocationCategory, string> = {
  emergency: "oklch(0.74 0.17 155)",
  usd: "oklch(0.66 0.14 235)",
  investments: "oklch(0.82 0.15 82)",
  gold: "oklch(0.7 0.12 300)",
  cash: "oklch(0.68 0.02 260)",
};

function Dashboard() {
  const { state, derived } = useWealth();
  const health = computeHealthScore(state, derived);

  const months = lastNMonthKeys(2);
  const totals = totalsByMonth(state.expenses, months);
  const currentMonthSpend = totals[currentMonthKey()] ?? 0;
  const prevMonthSpend = totals[months[0]] ?? 0;
  const spendDelta = currentMonthSpend - prevMonthSpend;
  const liveSurplus = state.profile.monthlyIncome - currentMonthSpend;

  const surplus = Math.max(liveSurplus, 0);
  const splits = state.allocationRules.splits;
  const allocationData = (Object.keys(splits) as AllocationCategory[])
    .filter((k) => splits[k] > 0)
    .map((k) => ({
      name: ALLOCATION_CATEGORY_LABEL[k],
      key: k,
      value: Math.round((surplus * splits[k]) / 100),
    }));

  const ef = state.profile.emergencyFund;
  const t3 = derived.emergencyTarget3;
  const t6 = derived.emergencyTarget6;
  const efPct3 = t3 ? Math.min(100, (ef / t3) * 100) : 0;
  const efPct6 = t6 ? Math.min(100, (ef / t6) * 100) : 0;

  return (
    <div className="pb-16">
      <PageHeader
        title="Dashboard"
        description="Your financial health at a glance. Rules over reactions."
      />

      <div className="grid gap-4 px-6 py-6 md:grid-cols-4 md:px-8">
        <StatTile
          label="Monthly Income"
          value={formatEGP(state.profile.monthlyIncome)}
          hint="EGP · take-home"
          icon={<Wallet className="h-4 w-4" />}
        />
        <StatTile
          label="Monthly Expenses"
          value={formatEGP(currentMonthSpend)}
          hint={
            prevMonthSpend > 0
              ? `${spendDelta >= 0 ? "+" : ""}${formatEGP(spendDelta)} vs last month`
              : `Surplus ${formatEGP(liveSurplus)}`
          }
          tone={spendDelta > 0 && prevMonthSpend > 0 ? "loss" : spendDelta < 0 ? "gain" : "default"}
          icon={<Activity className="h-4 w-4" />}
        />
        <StatTile
          label="Savings Rate"
          value={formatPct(derived.savingsRate, 0)}
          hint={derived.savingsRate >= 40 ? "Strong" : "Aim for 40%+"}
          tone={derived.savingsRate >= 40 ? "gain" : "default"}
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <StatTile
          label="Net Worth"
          value={formatEGP(derived.netWorth)}
          hint="Portfolio + Emergency fund"
          tone="gold"
          icon={<ShieldCheck className="h-4 w-4" />}
        />
      </div>

      <div className="grid gap-4 px-6 md:grid-cols-3 md:px-8">
        {/* Health Score */}
        <div className="rounded-xl border border-border/60 bg-card p-6 md:col-span-2">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold">Financial Health Score</h2>
              <p className="text-sm text-muted-foreground">0–10, weighted across 8 categories.</p>
            </div>
            <div className="text-right">
              <div className="font-display text-4xl font-semibold tabular text-[color:var(--gold)]">
                {health.total.toFixed(1)}
              </div>
              <div className="text-xs uppercase tracking-widest text-muted-foreground">
                / 10
              </div>
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {health.categories.map((c) => (
              <div key={c.key}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{c.label}</span>
                  <span className="tabular text-foreground">{c.score.toFixed(1)}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-[color:var(--gold)]"
                    style={{ width: `${(c.score / 10) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Allocation donut */}
        <div className="rounded-xl border border-border/60 bg-card p-6">
          <h2 className="font-display text-lg font-semibold">This Month's Allocation</h2>
          <p className="text-sm text-muted-foreground">
            Surplus split by your Phase {state.allocationRules.phase} rules.
          </p>
          <div className="mt-4 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={allocationData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={85}
                  strokeWidth={0}
                  isAnimationActive={false}
                >
                  {allocationData.map((d) => (
                    <Cell key={d.key} fill={CHART_COLORS[d.key]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(v: number) => formatEGP(v)}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-2 space-y-1 text-xs">
            {allocationData.map((d) => (
              <li key={d.key} className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: CHART_COLORS[d.key] }}
                  />
                  <span className="text-muted-foreground">{d.name}</span>
                </span>
                <span className="tabular">{formatEGP(d.value)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Emergency fund */}
      <div className="px-6 py-6 md:px-8">
        <div className="rounded-xl border border-border/60 bg-card p-6">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold">Emergency Fund</h2>
              <p className="text-sm text-muted-foreground">
                Build this first. It's the foundation everything else stands on.
              </p>
            </div>
            <div className="text-right">
              <div className="font-display text-2xl font-semibold tabular">
                {formatEGP(ef)}
              </div>
              <div className="text-xs text-muted-foreground">
                {formatPct(efPct6, 0)} of 6-month target
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <TargetBar label="3-month buffer" current={ef} target={t3} pct={efPct3} />
            <TargetBar label="6-month buffer" current={ef} target={t6} pct={efPct6} />
          </div>
        </div>
      </div>

      {/* Portfolio pulse */}
      <div className="grid gap-4 px-6 md:grid-cols-2 md:px-8">
        <div className="rounded-xl border border-border/60 bg-card p-6">
          <h3 className="font-display text-base font-semibold">Portfolio Pulse</h3>
          <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-xs text-muted-foreground">Invested</div>
              <div className="font-display text-lg tabular">{formatEGP(derived.portfolioCost)}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Current value</div>
              <div className="font-display text-lg tabular">{formatEGP(derived.portfolioValue)}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Unrealized</div>
              <div
                className={`font-display text-lg tabular ${
                  derived.portfolioValue >= derived.portfolioCost
                    ? "text-[color:var(--gain)]"
                    : "text-[color:var(--loss)]"
                }`}
              >
                {derived.portfolioValue >= derived.portfolioCost ? (
                  <ArrowUp className="mr-1 inline h-4 w-4" />
                ) : (
                  <ArrowDown className="mr-1 inline h-4 w-4" />
                )}
                {formatEGP(derived.portfolioValue - derived.portfolioCost)}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Holdings</div>
              <div className="font-display text-lg tabular">{state.holdings.length}</div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[color:var(--gold)]/30 bg-[color:var(--gold)]/5 p-6">
          <h3 className="font-display text-base font-semibold text-[color:var(--gold)]">
            Rule of the day
          </h3>
          <p className="mt-2 text-sm text-foreground/90">
            "Never sell because the price is temporarily down. Sell only when the thesis or
            fundamentals break, when you need the cash for a real goal, or to rebalance."
          </p>
        </div>
      </div>

      <div className="px-6 py-6 md:px-8">
        <InsightsPanel
          limit={3}
          description="Top signals from your playbook rules. Full list in Insights."
        />
      </div>
    </div>
  );
}

function TargetBar({
  label,
  current,
  target,
  pct,
}: {
  label: string;
  current: number;
  target: number;
  pct: number;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="tabular text-muted-foreground">
          {formatEGP(current)} / {formatEGP(target)}
        </span>
      </div>
      <div className="relative h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-[color:var(--gain)]"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
