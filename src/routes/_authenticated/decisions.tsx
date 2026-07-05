import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AlertOctagon, CheckCircle2, XCircle } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useWealth } from "@/context/wealth-context";
import { formatDate } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/decisions")({
  head: () => ({
    meta: [
      { title: "Decision Checklist — Wealth Playbook" },
      {
        name: "description",
        content: "Score every buy and sell against the rules before you act.",
      },
    ],
  }),
  component: DecisionsPage,
});

interface Question {
  id: string;
  text: string;
  weight?: number;
}
interface Section {
  id: string;
  title: string;
  questions: Question[];
}

const BUY_SECTIONS: Section[] = [
  {
    id: "biz",
    title: "Business Understanding",
    questions: [
      { id: "b1", text: "Can you explain how the business makes money in one sentence?" },
      { id: "b2", text: "Do you understand the industry it operates in?" },
      { id: "b3", text: "Is the competitive advantage clear and durable?" },
    ],
  },
  {
    id: "fin",
    title: "Financials",
    questions: [
      { id: "f1", text: "Is revenue growing (or stable with clear reason)?" },
      { id: "f2", text: "Are margins healthy vs peers?" },
      { id: "f3", text: "Is debt manageable (D/E under 1 for most sectors)?" },
      { id: "f4", text: "Are cash flows positive and consistent?" },
    ],
  },
  {
    id: "val",
    title: "Valuation",
    questions: [
      { id: "v1", text: "Is the P/E reasonable vs sector and history?" },
      { id: "v2", text: "Is the price supported by fundamentals, not hype?" },
      { id: "v3", text: "Would you buy more if it dropped 20% (conviction check)?" },
    ],
  },
  {
    id: "risk",
    title: "Risk",
    questions: [
      { id: "r1", text: "Would this holding stay under 10% of your portfolio?" },
      { id: "r2", text: "Can you hold for 3+ years without needing this money?" },
      { id: "r3", text: "Are you comfortable with the sector's specific risks?" },
    ],
  },
];

const SELL_QUESTIONS: Question[] = [
  { id: "s1", text: "Has the original investment thesis been broken?" },
  { id: "s2", text: "Have fundamentals materially deteriorated (not just price)?" },
  { id: "s3", text: "Do you need this cash for a defined life goal?" },
  { id: "s4", text: "Are you rebalancing back to target weights?" },
];

export function DecisionsPage() {
  return (
    <div className="pb-16">
      <PageHeader
        title="Decision Checklist"
        description="Slow down. Score it. Then act."
      />

      <div className="px-6 py-6 md:px-8">
        <Tabs defaultValue="buy" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="buy">Buy Checklist</TabsTrigger>
            <TabsTrigger value="sell">Sell Checklist</TabsTrigger>
            <TabsTrigger value="log">History</TabsTrigger>
          </TabsList>
          <TabsContent value="buy">
            <BuyChecklist />
          </TabsContent>
          <TabsContent value="sell">
            <SellChecklist />
          </TabsContent>
          <TabsContent value="log">
            <DecisionLog />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function BuyChecklist() {
  const { dispatch } = useWealth();
  const [asset, setAsset] = useState("");
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState<null | { score: number; verdict: string }>(null);

  const allQs = BUY_SECTIONS.flatMap((s) => s.questions);
  const yesCount = allQs.filter((q) => answers[q.id]).length;
  const score = Math.round((yesCount / allQs.length) * 100);

  function submit() {
    let verdict = "Do not buy";
    if (score >= 80) verdict = "Proceed";
    else if (score >= 60) verdict = "Reconsider";
    setSubmitted({ score, verdict });
    dispatch({
      type: "addDecision",
      entry: {
        id: `d-${Date.now()}`,
        date: new Date().toISOString(),
        asset: asset || "(unnamed)",
        kind: "buy",
        score,
        verdict,
      },
    });
  }

  function reset() {
    setAnswers({});
    setSubmitted(null);
    setAsset("");
  }

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-2 space-y-6">
        <div className="rounded-xl border border-border/60 bg-card p-6">
          <Label className="text-xs uppercase tracking-widest">Asset name</Label>
          <Input
            className="mt-2"
            placeholder="e.g. COMI (CIB)"
            value={asset}
            onChange={(e) => setAsset(e.target.value)}
          />
        </div>

        {BUY_SECTIONS.map((section) => (
          <div key={section.id} className="rounded-xl border border-border/60 bg-card p-6">
            <h3 className="font-display text-base font-semibold">{section.title}</h3>
            <ul className="mt-4 space-y-3">
              {section.questions.map((q) => (
                <li
                  key={q.id}
                  className="flex items-start justify-between gap-4 rounded-lg border border-border/40 bg-muted/20 p-3"
                >
                  <span className="text-sm">{q.text}</span>
                  <div className="flex shrink-0 gap-1">
                    {[
                      { label: "Yes", val: true },
                      { label: "No", val: false },
                    ].map((opt) => {
                      const active = answers[q.id] === opt.val;
                      return (
                        <button
                          key={opt.label}
                          onClick={() => setAnswers((a) => ({ ...a, [q.id]: opt.val }))}
                          className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                            active
                              ? opt.val
                                ? "bg-[color:var(--gain)] text-background"
                                : "bg-[color:var(--loss)] text-background"
                              : "border border-border/60 text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div className="flex gap-2">
          <Button onClick={submit}>Score decision</Button>
          <Button variant="outline" onClick={reset}>
            Reset
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-xl border border-border/60 bg-card p-6">
          <div className="text-xs uppercase tracking-widest text-muted-foreground">
            Live score
          </div>
          <div className="mt-2 font-display text-4xl font-semibold tabular text-[color:var(--gold)]">
            {score}
            <span className="ml-1 text-base text-muted-foreground">/100</span>
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {yesCount} of {allQs.length} criteria met
          </div>
        </div>
        {submitted && (
          <VerdictCard score={submitted.score} verdict={submitted.verdict} />
        )}
        <div className="rounded-xl border border-border/60 bg-muted/30 p-5 text-xs text-muted-foreground">
          <p className="font-medium text-foreground">Thresholds</p>
          <p className="mt-1">80+ · Proceed</p>
          <p>60–79 · Reconsider</p>
          <p>Below 60 · Do not buy</p>
        </div>
      </div>
    </div>
  );
}

function VerdictCard({ score, verdict }: { score: number; verdict: string }) {
  const tone =
    verdict === "Proceed"
      ? { border: "border-[color:var(--gain)]/40", bg: "bg-[color:var(--gain)]/10", icon: <CheckCircle2 className="h-5 w-5 text-[color:var(--gain)]" /> }
      : verdict === "Reconsider"
        ? { border: "border-[color:var(--gold)]/40", bg: "bg-[color:var(--gold)]/10", icon: <AlertOctagon className="h-5 w-5 text-[color:var(--gold)]" /> }
        : { border: "border-[color:var(--loss)]/40", bg: "bg-[color:var(--loss)]/10", icon: <XCircle className="h-5 w-5 text-[color:var(--loss)]" /> };

  return (
    <div className={`rounded-xl border ${tone.border} ${tone.bg} p-5`}>
      <div className="flex items-center gap-2">
        {tone.icon}
        <span className="font-display text-lg font-semibold">{verdict}</span>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Recorded with score {score}. Follow the rule, not the feeling.
      </p>
    </div>
  );
}

function SellChecklist() {
  const { dispatch } = useWealth();
  const [asset, setAsset] = useState("");
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const anyValidReason = SELL_QUESTIONS.some((q) => answers[q.id]);

  function log() {
    dispatch({
      type: "addDecision",
      entry: {
        id: `d-${Date.now()}`,
        date: new Date().toISOString(),
        asset: asset || "(unnamed)",
        kind: "sell",
        score: anyValidReason ? 100 : 0,
        verdict: anyValidReason ? "Valid reason to sell" : "No valid reason — do not sell",
      },
    });
  }

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-2 space-y-4">
        <div className="rounded-xl border border-[color:var(--loss)]/40 bg-[color:var(--loss)]/10 p-5">
          <div className="flex items-start gap-2">
            <AlertOctagon className="mt-0.5 h-5 w-5 text-[color:var(--loss)]" />
            <div>
              <p className="font-display text-base font-semibold text-foreground">
                Never sell because the price is temporarily down.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                A falling price is not a reason. Broken thesis is. Broken fundamentals are. A
                real goal is. Rebalancing is.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border/60 bg-card p-6">
          <Label className="text-xs uppercase tracking-widest">Asset to sell</Label>
          <Input
            className="mt-2"
            placeholder="e.g. TMGH"
            value={asset}
            onChange={(e) => setAsset(e.target.value)}
          />
          <ul className="mt-5 space-y-3">
            {SELL_QUESTIONS.map((q) => {
              const val = answers[q.id];
              return (
                <li
                  key={q.id}
                  className="flex items-start justify-between gap-4 rounded-lg border border-border/40 bg-muted/20 p-3"
                >
                  <span className="text-sm">{q.text}</span>
                  <button
                    onClick={() => setAnswers((a) => ({ ...a, [q.id]: !val }))}
                    className={`shrink-0 rounded-md px-3 py-1 text-xs font-medium ${
                      val
                        ? "bg-[color:var(--gain)] text-background"
                        : "border border-border/60 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {val ? "Yes" : "No"}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-5 flex gap-2">
            <Button onClick={log} disabled={!asset && !anyValidReason}>
              Log sell decision
            </Button>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-xl border border-border/60 bg-card p-6">
          <div className="text-xs uppercase tracking-widest text-muted-foreground">
            Recommendation
          </div>
          <div className="mt-3 font-display text-lg font-semibold">
            {anyValidReason ? (
              <span className="text-[color:var(--gain)]">Valid reason to sell</span>
            ) : (
              <span className="text-[color:var(--loss)]">No valid reason — do not sell</span>
            )}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            At least one criterion must be true. If none apply, hold.
          </p>
        </div>
      </div>
    </div>
  );
}

function DecisionLog() {
  const { state } = useWealth();
  if (state.decisions.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border/60 p-10 text-center text-sm text-muted-foreground">
        No decisions logged yet. Every buy and sell should leave a trail.
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-border/60 bg-card">
      <table className="w-full text-sm">
        <thead className="text-xs uppercase tracking-widest text-muted-foreground">
          <tr>
            <th className="px-5 py-3 text-left">Date</th>
            <th className="px-3 py-3 text-left">Asset</th>
            <th className="px-3 py-3 text-left">Kind</th>
            <th className="px-3 py-3 text-right">Score</th>
            <th className="px-3 py-3 text-left">Verdict</th>
          </tr>
        </thead>
        <tbody>
          {state.decisions.map((d) => (
            <tr key={d.id} className="border-t border-border/40">
              <td className="px-5 py-3">{formatDate(d.date)}</td>
              <td className="px-3 py-3 font-medium">{d.asset}</td>
              <td className="px-3 py-3 uppercase text-xs tracking-widest text-muted-foreground">
                {d.kind}
              </td>
              <td className="px-3 py-3 text-right tabular">{d.score}</td>
              <td className="px-3 py-3">{d.verdict}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}