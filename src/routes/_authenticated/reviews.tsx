import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CalendarClock, CalendarDays, CalendarRange } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useWealth, type ReviewEntry } from "@/context/wealth-context";
import { formatDate, formatEGP } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/reviews")({
  head: () => ({
    meta: [
      { title: "Reviews — Wealth Playbook" },
      { name: "description", content: "Monthly, quarterly, and yearly reflection cadence." },
    ],
  }),
  component: ReviewsPage,
});

const MONTHLY_Q = [
  "Did I stick to my allocation rule this month?",
  "What was my biggest financial win or mistake?",
  "Did I make any emotional decisions?",
  "One thing to do differently next month.",
];

const QUARTERLY_Q = [
  "Any holding now above 10% of portfolio?",
  "Any thesis I need to revisit?",
  "Do I need to rebalance to targets?",
  "Are cash reserves still healthy?",
];

const YEARLY_Q = [
  "How did net worth change this year?",
  "Did I achieve last year's goals?",
  "What are my goals for next year?",
  "Any life changes that shift my risk tolerance?",
];

export function ReviewsPage() {
  const { state, derived } = useWealth();
  const chart = state.netWorthHistory.map((p) => ({
    date: formatDate(p.date).replace(/,.*$/, ""),
    value: p.value,
  }));

  return (
    <div className="pb-16">
      <PageHeader
        title="Review Schedule"
        description="Regular reflection beats occasional overhaul."
      />

      <div className="grid gap-4 px-6 py-6 md:grid-cols-3 md:px-8">
        <ReviewCard
          kind="monthly"
          title="Monthly · 15 min"
          icon={<CalendarDays className="h-5 w-5" />}
          questions={MONTHLY_Q}
        />
        <ReviewCard
          kind="quarterly"
          title="Quarterly · 1 hr"
          icon={<CalendarRange className="h-5 w-5" />}
          questions={QUARTERLY_Q}
        />
        <ReviewCard
          kind="yearly"
          title="Yearly · Deep review"
          icon={<CalendarClock className="h-5 w-5" />}
          questions={YEARLY_Q}
        />
      </div>

      <div className="grid gap-6 px-6 md:grid-cols-3 md:px-8">
        <div className="rounded-xl border border-border/60 bg-card p-6 md:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold">Net worth trend · 12 months</h3>
            <span className="tabular font-display text-lg text-[color:var(--gold)]">
              {formatEGP(derived.netWorth)}
            </span>
          </div>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chart}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
                <YAxis
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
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
                  dot={{ r: 3, fill: "oklch(0.82 0.15 82)" }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-border/60 bg-card p-6">
          <h3 className="font-display text-base font-semibold">Review log</h3>
          {state.reviews.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              No reviews yet. Do the first one this weekend.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {state.reviews.map((r) => (
                <li
                  key={r.id}
                  className="rounded-lg border border-border/40 bg-muted/20 p-3 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium capitalize">{r.kind} review</span>
                    <span className="text-xs text-muted-foreground">{formatDate(r.date)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function ReviewCard({
  kind,
  title,
  icon,
  questions,
}: {
  kind: ReviewEntry["kind"];
  title: string;
  icon: React.ReactNode;
  questions: string[];
}) {
  const { dispatch } = useWealth();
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
    <div className="rounded-xl border border-border/60 bg-card p-6">
      <div className="flex items-center gap-2">
        <div className="text-[color:var(--gold)]">{icon}</div>
        <h3 className="font-display text-base font-semibold">{title}</h3>
      </div>
      <ul className="mt-4 space-y-3">
        {questions.map((q, i) => (
          <li key={i}>
            <label className="text-xs text-muted-foreground">{q}</label>
            <Textarea
              className="mt-1 min-h-[52px] text-sm"
              value={answers[q] ?? ""}
              onChange={(e) => setAnswers((a) => ({ ...a, [q]: e.target.value }))}
            />
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center gap-3">
        <Button size="sm" onClick={submit}>
          Save review
        </Button>
        {saved && <span className="text-xs text-[color:var(--gain)]">Saved.</span>}
      </div>
    </div>
  );
}