import { createFileRoute } from "@tanstack/react-router";
import { Trophy } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { useWealth } from "@/context/wealth-context";
import { formatEGP, formatPct } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/milestones")({
  head: () => ({
    meta: [
      { title: "Milestones — Wealth Playbook" },
      { name: "description", content: "Net worth tiers and their focus themes." },
    ],
  }),
  component: MilestonesPage,
});

const TIERS = [
  { amount: 100_000, label: "100k", focus: "Build the habit. Emergency fund first." },
  { amount: 250_000, label: "250k", focus: "Diversify across mutual funds and gold." },
  { amount: 500_000, label: "500k", focus: "Refine allocation. Reduce single-stock risk." },
  { amount: 1_000_000, label: "1M", focus: "Compound. Add international exposure." },
  { amount: 3_000_000, label: "3M+", focus: "Preserve. Shift toward capital protection." },
];

function MilestonesPage() {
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

  // Live pace pulled from real expenses + income (shared derived value).
  const pace = derived.annualSavingsPace;
  const remaining = Math.max(0, (nextTier?.amount ?? 0) - nw);
  const monthsToNext = pace > 0 ? Math.ceil((remaining / pace) * 12) : null;

  return (
    <div className="pb-16">
      <PageHeader
        title="Milestones"
        description="Each tier changes the game. Know which one you're playing."
      />

      <div className="px-6 py-6 md:px-8">
        <div className="rounded-xl border border-border/60 bg-card p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-widest text-muted-foreground">
                Current net worth
              </div>
              <div className="mt-2 font-display text-3xl font-semibold tabular text-[color:var(--gold)]">
                {formatEGP(nw)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs uppercase tracking-widest text-muted-foreground">
                Progress to {nextTier.label}
              </div>
              <div className="mt-2 font-display text-2xl font-semibold tabular">
                {formatPct(progressToNext, 1)}
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-4 border-t border-border/40 pt-5 sm:grid-cols-3">
            <div>
              <div className="text-xs uppercase tracking-widest text-muted-foreground">
                Live monthly surplus
              </div>
              <div className="mt-1 font-display text-lg tabular">
                {formatEGP(derived.liveSurplus)}
              </div>
              <div className="text-xs text-muted-foreground">from income − expenses</div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-widest text-muted-foreground">
                Annual savings pace
              </div>
              <div className="mt-1 font-display text-lg tabular">
                {formatEGP(pace)}
              </div>
              <div className="text-xs text-muted-foreground">at current pace</div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-widest text-muted-foreground">
                ETA to {nextTier.label}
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
              <div className="text-xs text-muted-foreground">
                {formatEGP(remaining)} to go
              </div>
            </div>
          </div>

          {/* Track */}
          <div className="relative mt-10 h-2 w-full rounded-full bg-muted">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-[color:var(--gold)]"
              style={{
                width: `${Math.min(100, (activeIndex / (TIERS.length - 1)) * 100 + progressToNext / (TIERS.length - 1))}%`,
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
            <div className="mt-6 flex w-full justify-between text-xs tabular text-muted-foreground">
              {TIERS.map((t) => (
                <span key={t.label}>{t.label}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 px-6 md:grid-cols-2 md:px-8 lg:grid-cols-3">
        {TIERS.map((t, i) => {
          const reached = nw >= t.amount;
          const active = i === activeIndex && !reached;
          return (
            <div
              key={t.label}
              className={`rounded-xl border p-6 transition-colors ${
                active
                  ? "border-[color:var(--gold)]/60 bg-[color:var(--gold)]/5"
                  : reached
                    ? "border-[color:var(--gain)]/40 bg-[color:var(--gain)]/5"
                    : "border-border/60 bg-card"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="font-display text-xl font-semibold">{t.label}</div>
                {reached && <Trophy className="h-5 w-5 text-[color:var(--gain)]" />}
              </div>
              <div className="mt-1 text-xs tabular text-muted-foreground">
                {formatEGP(t.amount)}
              </div>
              <p className="mt-4 text-sm text-foreground/90">{t.focus}</p>
              {active && (
                <div className="mt-4 text-xs uppercase tracking-widest text-[color:var(--gold)]">
                  Current focus
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}