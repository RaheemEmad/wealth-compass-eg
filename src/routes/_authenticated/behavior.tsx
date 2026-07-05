import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Brain, ArrowUpRight, ArrowDownRight, Minus, RefreshCcw } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  getBehavioralData,
  submitAssessment,
  submitPulseCheck,
} from "@/lib/behavior.functions";
import {
  QUESTIONS,
  computeProfile,
  type ProfileSnapshot,
} from "@/lib/behavior-model";
import { useWealth } from "@/context/wealth-context";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/behavior")({
  component: BehaviorPage,
});

type Assessment = { id: string; question_id: string; answer: string; score: number; taken_at: string };
type Pulse = { id: string; month: string; followed_rules: boolean; impulsive_action: boolean; mood: string; notes: string; submitted_at: string };

const CURRENT_MONTH = (() => {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
})();

function BehaviorPage() {
  const { state } = useWealth();
  const [loading, setLoading] = useState(true);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [pulses, setPulses] = useState<Pulse[]>([]);
  const [retaking, setRetaking] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const data = await getBehavioralData();
      setAssessments(data.assessments);
      setPulses(data.pulses);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);

  const overrideRate = useMemo(() => {
    if (state.decisions.length === 0) return 0;
    const overrides = state.decisions.filter((d) => {
      const verdict = (d.verdict || "").toLowerCase();
      // "override" style verdicts or low-score buys that were still executed
      if (verdict.includes("override") || verdict.includes("skip")) return true;
      return d.score < 60;
    }).length;
    return overrides / state.decisions.length;
  }, [state.decisions]);

  const profile: ProfileSnapshot | null = useMemo(() => {
    if (assessments.length === 0) return null;
    return computeProfile({
      assessments,
      pulses,
      decisionOverrideRate: overrideRate,
    });
  }, [assessments, pulses, overrideRate]);

  const currentPulse = pulses.find((p) => p.month === CURRENT_MONTH);

  return (
    <div className="pb-16" data-behavior-scope>
      <PageHeader
        title="Behavioural Profile"
        description="Track investing psychology over time — separate from the money numbers."
      />

      <div className="px-6 py-6 md:px-8 space-y-6">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : !profile || retaking ? (
          <AssessmentForm
            initialAnswers={
              retaking
                ? Object.fromEntries(assessments.map((a) => [a.question_id, a.answer]))
                : undefined
            }
            onDone={async () => {
              setRetaking(false);
              await load();
            }}
            onCancel={retaking ? () => setRetaking(false) : undefined}
          />
        ) : (
          <>
            <ProfileCard profile={profile} onRetake={() => setRetaking(true)} />
            <div className="grid gap-6 md:grid-cols-2">
              <PulseCheckForm current={currentPulse} onSaved={load} />
              <PulseHistory pulses={pulses} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ProfileCard({
  profile,
  onRetake,
}: {
  profile: ProfileSnapshot;
  onRetake: () => void;
}) {
  const pctScore = Math.round(profile.normalized * 100);
  const TrendIcon =
    profile.trend === "improving"
      ? ArrowUpRight
      : profile.trend === "declining"
        ? ArrowDownRight
        : Minus;
  const trendColor =
    profile.trend === "improving"
      ? "text-[color:var(--gain)]"
      : profile.trend === "declining"
        ? "text-[color:var(--loss)]"
        : "text-muted-foreground";
  return (
    <div className="rounded-xl border border-[color:var(--violet)]/30 bg-[color:var(--violet-soft)] p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[color:var(--violet)]">
            <Brain className="h-5 w-5" />
            <span className="text-xs uppercase tracking-widest">Archetype</span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-semibold">{profile.archetype}</h2>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            {profile.archetypeSummary}
          </p>
        </div>
        <div className="text-right">
          <div className="font-display text-4xl font-semibold tabular text-[color:var(--violet)]">
            {pctScore}
          </div>
          <div className="text-xs uppercase tracking-widest text-muted-foreground">/ 100</div>
          <div className={`mt-2 flex items-center justify-end gap-1 text-xs ${trendColor}`}>
            <TrendIcon className="h-3.5 w-3.5" />
            {profile.trend === "insufficient" ? "Need more pulses" : profile.trend}
          </div>
        </div>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {profile.dimensions.map((d) => (
          <div key={d.dimension}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">{d.label}</span>
              <span className="tabular">{Math.round(d.score * 100)}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-[color:var(--violet)]"
                style={{ width: `${d.score * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6 flex justify-end">
        <Button size="sm" variant="outline" onClick={onRetake}>
          <RefreshCcw className="h-3.5 w-3.5" />
          <span className="ml-1.5">Retake assessment</span>
        </Button>
      </div>
    </div>
  );
}

function AssessmentForm({
  initialAnswers,
  onDone,
  onCancel,
}: {
  initialAnswers?: Record<string, string>;
  onDone: () => void;
  onCancel?: () => void;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers ?? {});
  const [submitting, setSubmitting] = useState(false);
  const allAnswered = QUESTIONS.every((q) => answers[q.id]);

  async function onSubmit() {
    if (!allAnswered) {
      toast.error("Please answer every question.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = QUESTIONS.map((q) => {
        const opt = q.options.find((o) => o.value === answers[q.id])!;
        return { question_id: q.id, answer: opt.label, score: opt.score };
      });
      await submitAssessment({ data: { answers: payload } });
      toast.success("Assessment saved.");
      onDone();
    } catch (err) {
      console.error(err);
      toast.error("Could not save assessment.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-xl border border-[color:var(--violet)]/30 bg-[color:var(--violet-soft)] p-6">
      <div className="flex items-center gap-2 text-[color:var(--violet)]">
        <Brain className="h-5 w-5" />
        <span className="text-xs uppercase tracking-widest">One-time assessment</span>
      </div>
      <h2 className="mt-1 font-display text-xl font-semibold">
        Investing Psychology · {QUESTIONS.length} questions
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Answer honestly — this establishes your baseline archetype.
      </p>

      <ol className="mt-6 space-y-5">
        {QUESTIONS.map((q, i) => (
          <li key={q.id} className="rounded-lg border border-border/50 bg-card/50 p-4">
            <p className="mb-3 text-sm">
              <span className="text-muted-foreground mr-2">{i + 1}.</span>
              {q.prompt}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {q.options.map((opt) => {
                const selected = answers[q.id] === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setAnswers((p) => ({ ...p, [q.id]: opt.value }))}
                    className={`rounded-md border px-3 py-2 text-left text-sm transition ${
                      selected
                        ? "border-[color:var(--violet)] bg-[color:var(--violet-soft)] text-foreground"
                        : "border-border/60 bg-background/40 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-6 flex justify-end gap-2">
        {onCancel && (
          <Button variant="ghost" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        )}
        <Button onClick={onSubmit} disabled={submitting || !allAnswered}>
          {submitting ? "Saving…" : "Save assessment"}
        </Button>
      </div>
    </div>
  );
}

const MOODS = [
  { value: "calm", label: "Calm" },
  { value: "anxious", label: "Anxious" },
  { value: "excited", label: "Excited / FOMO" },
  { value: "panicked", label: "Panicked" },
  { value: "detached", label: "Detached — didn't check" },
];

function PulseCheckForm({
  current,
  onSaved,
}: {
  current?: Pulse;
  onSaved: () => void;
}) {
  const [followed, setFollowed] = useState<boolean>(current?.followed_rules ?? true);
  const [impulsive, setImpulsive] = useState<boolean>(current?.impulsive_action ?? false);
  const [mood, setMood] = useState<string>(current?.mood ?? "calm");
  const [notes, setNotes] = useState<string>(current?.notes ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (current) {
      setFollowed(current.followed_rules);
      setImpulsive(current.impulsive_action);
      setMood(current.mood);
      setNotes(current.notes);
    }
  }, [current?.id]);

  async function save() {
    setSaving(true);
    try {
      await submitPulseCheck({
        data: {
          month: CURRENT_MONTH,
          followed_rules: followed,
          impulsive_action: impulsive,
          mood,
          notes: notes.slice(0, 500),
        },
      });
      toast.success(current ? "Pulse check updated." : "Pulse check saved.");
      onSaved();
    } catch (err) {
      console.error(err);
      toast.error("Could not save pulse check.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl border border-border/60 bg-card p-6">
      <h3 className="font-display text-base font-semibold">Monthly Pulse · {CURRENT_MONTH}</h3>
      <p className="text-xs text-muted-foreground">3 quick questions. Overwrites this month.</p>

      <div className="mt-4 space-y-4 text-sm">
        <YesNo
          label="Did you follow your own buy/sell rules this month?"
          value={followed}
          onChange={setFollowed}
        />
        <YesNo
          label="Did you make any impulsive decisions?"
          value={impulsive}
          onChange={setImpulsive}
          invert
        />
        <div>
          <div className="mb-2 text-muted-foreground">How did you feel during market movement?</div>
          <div className="flex flex-wrap gap-2">
            {MOODS.map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => setMood(m.value)}
                className={`rounded-md border px-3 py-1.5 text-xs transition ${
                  mood === m.value
                    ? "border-[color:var(--violet)] bg-[color:var(--violet-soft)]"
                    : "border-border/60 text-muted-foreground hover:text-foreground"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 text-muted-foreground">Notes (optional)</div>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Anything specific that tested you this month?"
          />
        </div>
      </div>
      <div className="mt-4 flex justify-end">
        <Button size="sm" onClick={save} disabled={saving}>
          {saving ? "Saving…" : current ? "Update pulse" : "Save pulse"}
        </Button>
      </div>
    </div>
  );
}

function YesNo({
  label,
  value,
  onChange,
  invert,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  invert?: boolean;
}) {
  // "yes" is healthy for follow-rules, unhealthy for impulsive
  const goodValue = invert ? false : true;
  return (
    <div>
      <div className="mb-2 text-muted-foreground">{label}</div>
      <div className="flex gap-2">
        {[true, false].map((v) => {
          const selected = value === v;
          const isGood = v === goodValue;
          return (
            <button
              key={String(v)}
              type="button"
              onClick={() => onChange(v)}
              className={`rounded-md border px-4 py-1.5 text-sm transition ${
                selected
                  ? isGood
                    ? "border-[color:var(--gain)] bg-[color:var(--gain)]/10"
                    : "border-[color:var(--loss)] bg-[color:var(--loss)]/10"
                  : "border-border/60 text-muted-foreground hover:text-foreground"
              }`}
            >
              {v ? "Yes" : "No"}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function PulseHistory({ pulses }: { pulses: Pulse[] }) {
  return (
    <div className="rounded-xl border border-border/60 bg-card p-6">
      <h3 className="font-display text-base font-semibold">Pulse History</h3>
      {pulses.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">No pulse checks yet.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {pulses.map((p) => (
            <li
              key={p.id}
              className="rounded-md border border-border/50 bg-background/40 p-3 text-sm"
            >
              <div className="flex items-center justify-between">
                <span className="font-display">{p.month}</span>
                <div className="flex items-center gap-2 text-xs">
                  <span
                    className={
                      p.followed_rules
                        ? "text-[color:var(--gain)]"
                        : "text-[color:var(--loss)]"
                    }
                  >
                    {p.followed_rules ? "Followed rules" : "Off-plan"}
                  </span>
                  <span className="text-muted-foreground">·</span>
                  <span
                    className={
                      p.impulsive_action
                        ? "text-[color:var(--loss)]"
                        : "text-muted-foreground"
                    }
                  >
                    {p.impulsive_action ? "Impulsive action" : "No impulse"}
                  </span>
                </div>
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                Mood: {p.mood}
                {p.notes ? ` · ${p.notes}` : ""}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
