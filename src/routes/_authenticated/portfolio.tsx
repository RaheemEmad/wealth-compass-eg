import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  HOLDING_TYPE_LABEL,
  TARGET_ALLOCATION,
  useWealth,
  type HoldingType,
} from "@/context/wealth-context";
import { formatEGP, formatPct } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/portfolio")({
  head: () => ({
    meta: [
      { title: "Portfolio — Wealth Playbook" },
      { name: "description", content: "Track holdings, drift, and concentration warnings." },
    ],
  }),
  component: PortfolioPage,
});

const TYPES: HoldingType[] = ["egyptian_stock", "mutual_fund", "gold", "usd", "cash"];

function PortfolioPage() {
  const { state, dispatch, derived } = useWealth();
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<HoldingType>("egyptian_stock");
  const [newInvested, setNewInvested] = useState<number>(0);
  const [newValue, setNewValue] = useState<number>(0);

  const total = derived.portfolioValue || 1;
  const stockCount = state.holdings.filter((h) => h.type === "egyptian_stock").length;

  const chartData = useMemo(() => {
    const actual = TYPES.reduce(
      (acc, t) => {
        acc[t] = 0;
        return acc;
      },
      {} as Record<HoldingType, number>,
    );
    for (const h of state.holdings) actual[h.type] += h.currentValue;
    return TYPES.map((t) => ({
      name: HOLDING_TYPE_LABEL[t],
      target: TARGET_ALLOCATION[t],
      actual: Math.round((actual[t] / total) * 1000) / 10,
    }));
  }, [state.holdings, total]);

  function addHolding() {
    if (!newName.trim()) return;
    dispatch({
      type: "addHolding",
      holding: {
        id: `h-${Date.now()}`,
        name: newName.trim(),
        type: newType,
        amountInvested: newInvested,
        currentValue: newValue || newInvested,
      },
    });
    setNewName("");
    setNewInvested(0);
    setNewValue(0);
  }

  return (
    <div className="pb-16">
      <PageHeader
        title="Portfolio"
        description="Concentration is risk. Diversification is the free lunch."
      />

      <div className="grid gap-6 px-6 py-6 md:grid-cols-3 md:px-8">
        <div className="rounded-xl border border-border/60 bg-card p-6 md:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Target vs actual</h2>
            <span className="text-xs text-muted-foreground">Drift shown per asset class</span>
          </div>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
                <YAxis
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(v: number) => `${v}%`}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="target" name="Target %" fill="oklch(0.55 0.02 260)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="actual" name="Actual %" fill="oklch(0.82 0.15 82)" radius={[4, 4, 0, 0]}>
                  {chartData.map((d, i) => (
                    <Cell
                      key={i}
                      fill={d.actual > d.target * 1.2 ? "oklch(0.66 0.22 22)" : "oklch(0.82 0.15 82)"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-border/60 bg-card p-6">
            <div className="text-xs uppercase tracking-widest text-muted-foreground">
              Portfolio value
            </div>
            <div className="mt-2 font-display text-2xl font-semibold tabular">
              {formatEGP(derived.portfolioValue)}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              Cost {formatEGP(derived.portfolioCost)} · {state.holdings.length} holdings
            </div>
          </div>
          {stockCount > 10 && (
            <WarningCard>
              You hold {stockCount} individual stocks. Consider consolidating; more than 10 is
              hard to monitor deeply.
            </WarningCard>
          )}
        </div>
      </div>

      {/* Holdings table */}
      <div className="px-6 md:px-8">
        <div className="rounded-xl border border-border/60 bg-card">
          <div className="flex items-center justify-between border-b border-border/60 p-5">
            <h3 className="font-display text-base font-semibold">Holdings</h3>
            <Badge variant="outline">{state.holdings.length}</Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-widest text-muted-foreground">
                <tr>
                  <th className="px-5 py-3 text-left">Name</th>
                  <th className="px-3 py-3 text-left">Type</th>
                  <th className="px-3 py-3 text-right">Invested</th>
                  <th className="px-3 py-3 text-right">Current</th>
                  <th className="px-3 py-3 text-right">Gain/Loss</th>
                  <th className="px-3 py-3 text-right">% Portfolio</th>
                  <th className="px-3 py-3" />
                </tr>
              </thead>
              <tbody>
                {state.holdings.map((h) => {
                  const pct = (h.currentValue / total) * 100;
                  const gl = h.currentValue - h.amountInvested;
                  const glPct = h.amountInvested ? (gl / h.amountInvested) * 100 : 0;
                  const concentrated = pct > 10;
                  return (
                    <tr key={h.id} className="border-t border-border/40 hover:bg-muted/20">
                      <td className="px-5 py-3 font-medium">{h.name}</td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {HOLDING_TYPE_LABEL[h.type]}
                      </td>
                      <td className="px-3 py-3 text-right tabular">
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
                      <td className="px-3 py-3 text-right tabular">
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
                        className={`px-3 py-3 text-right tabular ${
                          gl >= 0 ? "text-[color:var(--gain)]" : "text-[color:var(--loss)]"
                        }`}
                      >
                        {gl >= 0 ? "+" : ""}
                        {formatEGP(gl)} · {formatPct(glPct, 1)}
                      </td>
                      <td className="px-3 py-3 text-right tabular">
                        <span
                          className={
                            concentrated
                              ? "inline-flex items-center gap-1 rounded-full bg-[color:var(--loss)]/15 px-2 py-0.5 text-[color:var(--loss)]"
                              : ""
                          }
                        >
                          {concentrated && <AlertTriangle className="h-3 w-3" />}
                          {formatPct(pct, 1)}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right">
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

          {/* Add row */}
          <div className="flex flex-wrap items-end gap-3 border-t border-border/60 p-5">
            <div className="grow min-w-[180px]">
              <label className="text-xs uppercase tracking-widest text-muted-foreground">
                Name
              </label>
              <Input
                className="mt-1"
                placeholder="e.g. COMI"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>
            <div className="w-40">
              <label className="text-xs uppercase tracking-widest text-muted-foreground">
                Type
              </label>
              <Select value={newType} onValueChange={(v) => setNewType(v as HoldingType)}>
                <SelectTrigger className="mt-1">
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
            </div>
            <div className="w-32">
              <label className="text-xs uppercase tracking-widest text-muted-foreground">
                Invested
              </label>
              <Input
                className="mt-1 tabular"
                type="number"
                value={newInvested}
                onChange={(e) => setNewInvested(Number(e.target.value) || 0)}
              />
            </div>
            <div className="w-32">
              <label className="text-xs uppercase tracking-widest text-muted-foreground">
                Current
              </label>
              <Input
                className="mt-1 tabular"
                type="number"
                value={newValue}
                onChange={(e) => setNewValue(Number(e.target.value) || 0)}
              />
            </div>
            <Button onClick={addHolding}>
              <Plus className="mr-1 h-4 w-4" /> Add holding
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function WarningCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-[color:var(--loss)]/40 bg-[color:var(--loss)]/10 p-4 text-sm text-foreground/90">
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 text-[color:var(--loss)]" />
        <div>{children}</div>
      </div>
    </div>
  );
}