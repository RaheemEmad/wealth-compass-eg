import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  ALLOCATION_CATEGORY_LABEL,
  useWealth,
  type AllocationCategory,
} from "@/context/wealth-context";
import { formatEGP, formatDate } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/allocation")({
  head: () => ({
    meta: [
      { title: "Monthly Allocation — Wealth Playbook" },
      {
        name: "description",
        content: "Split every EGP of surplus by rule, not by mood.",
      },
    ],
  }),
  component: AllocationPage,
});

const ORDER: AllocationCategory[] = ["emergency", "usd", "investments", "gold", "cash"];

function AllocationPage() {
  const { state, dispatch, derived } = useWealth();
  const [surplus, setSurplus] = useState<number>(derived.liveSurplus);
  // Keep surplus reactive to live expenses/income until the user overrides.
  const [touched, setTouched] = useState(false);
  if (!touched && surplus !== derived.liveSurplus) {
    // Sync when live surplus changes and user hasn't manually edited.
    setSurplus(derived.liveSurplus);
  }
  const splits = state.allocationRules.splits;
  const sum = ORDER.reduce((s, k) => s + splits[k], 0);
  const balanced = Math.round(sum) === 100;

  const breakdown = ORDER.reduce(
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
  }

  return (
    <div className="pb-16">
      <PageHeader
        title="Monthly Allocation Planner"
        description="Enter this month's surplus. The playbook splits it — no negotiations."
        actions={
          <div className="flex items-center gap-2 rounded-full border border-border/60 bg-muted/40 p-1">
            {[1, 2].map((p) => (
              <button
                key={p}
                onClick={() => dispatch({ type: "setAllocationPhase", phase: p as 1 | 2 })}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  state.allocationRules.phase === p
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Phase {p} {p === 1 ? "· Building EF" : "· EF Complete"}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid gap-6 px-6 py-6 md:grid-cols-3 md:px-8">
        <div className="rounded-xl border border-border/60 bg-card p-6 md:col-span-2">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="surplus" className="text-xs uppercase tracking-widest">
                This month's surplus (EGP)
              </Label>
              <Input
                id="surplus"
                type="number"
                value={surplus}
                onChange={(e) => {
                  setTouched(true);
                  setSurplus(Number(e.target.value) || 0);
                }}
                className="mt-2 h-11 font-display text-lg tabular"
              />
            </div>
            <div className="flex flex-col justify-end text-sm text-muted-foreground">
              <span>Income {formatEGP(state.profile.monthlyIncome)}</span>
              <span>
                Spent this month{" "}
                <span className="text-foreground tabular">
                  {formatEGP(derived.currentMonthSpend)}
                </span>
              </span>
              <span>
                Live surplus{" "}
                <span className="text-foreground tabular">
                  {formatEGP(derived.liveSurplus)}
                </span>
                {touched && (
                  <button
                    onClick={() => {
                      setTouched(false);
                      setSurplus(derived.liveSurplus);
                    }}
                    className="ml-2 text-xs text-[color:var(--gold)] underline"
                  >
                    reset
                  </button>
                )}
              </span>
            </div>
          </div>

          <div className="mt-8 space-y-5">
            {ORDER.map((k) => (
              <div key={k}>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-medium">{ALLOCATION_CATEGORY_LABEL[k]}</span>
                  <span className="tabular text-muted-foreground">
                    {formatEGP(breakdown[k])}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={splits[k]}
                    onChange={(e) => {
                      const v = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                      dispatch({ type: "setAllocationSplit", category: k, value: v });
                    }}
                    className="h-9 w-24 tabular"
                  />
                  <span className="text-sm text-muted-foreground">%</span>
                  <div className="ml-2 h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-[color:var(--gold)]"
                      style={{ width: `${Math.min(100, splits[k])}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-border/60 pt-4">
            <div className="text-sm">
              Total:{" "}
              <span
                className={`tabular font-semibold ${
                  balanced ? "text-[color:var(--gain)]" : "text-[color:var(--loss)]"
                }`}
              >
                {sum}%
              </span>
              {!balanced && (
                <span className="ml-2 text-xs text-muted-foreground">
                  Rules should sum to 100%.
                </span>
              )}
            </div>
            <Button onClick={logMonth} disabled={!balanced || surplus <= 0}>
              Log this month
            </Button>
          </div>
        </div>

        <div className="rounded-xl border border-border/60 bg-card p-6">
          <h3 className="font-display text-base font-semibold">Live breakdown</h3>
          <ul className="mt-4 space-y-3">
            {ORDER.map((k) => (
              <li
                key={k}
                className="flex items-center justify-between rounded-lg border border-border/40 bg-muted/20 px-3 py-2 text-sm"
              >
                <span>{ALLOCATION_CATEGORY_LABEL[k]}</span>
                <span className="tabular font-medium">{formatEGP(breakdown[k])}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="px-6 md:px-8">
        <div className="rounded-xl border border-border/60 bg-card">
          <div className="flex items-center justify-between border-b border-border/60 p-5">
            <h3 className="font-display text-base font-semibold">Allocation log</h3>
            <Badge variant="outline">{state.allocationLog.length} entries</Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-widest text-muted-foreground">
                <tr>
                  <th className="px-5 py-3 text-left">Date</th>
                  <th className="px-3 py-3 text-right">Surplus</th>
                  {ORDER.map((k) => (
                    <th key={k} className="px-3 py-3 text-right">
                      {ALLOCATION_CATEGORY_LABEL[k]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {state.allocationLog.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-8 text-center text-muted-foreground">
                      No entries yet. Log your first month above.
                    </td>
                  </tr>
                )}
                {state.allocationLog.map((e) => (
                  <tr key={e.id} className="border-t border-border/40">
                    <td className="px-5 py-3">{formatDate(e.date)}</td>
                    <td className="px-3 py-3 text-right tabular">{formatEGP(e.surplus)}</td>
                    {ORDER.map((k) => (
                      <td key={k} className="px-3 py-3 text-right tabular">
                        {formatEGP(e.breakdown[k])}
                      </td>
                    ))}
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