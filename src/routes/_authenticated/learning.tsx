import { createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Textarea } from "@/components/ui/textarea";
import { useWealth } from "@/context/wealth-context";

export const Route = createFileRoute("/_authenticated/learning")({
  head: () => ({
    meta: [
      { title: "Learning Roadmap — Wealth Playbook" },
      { name: "description", content: "Progress through the topics that make you a better investor." },
    ],
  }),
  component: LearningPage,
});

export function LearningPage() {
  const { state, dispatch } = useWealth();
  const done = state.learning.filter((t) => t.complete).length;
  const pct = Math.round((done / state.learning.length) * 100);

  return (
    <div className="pb-16">
      <PageHeader
        title="Learning Roadmap"
        description="Order matters. Master each stage before jumping ahead."
      />

      <div className="px-6 py-6 md:px-8">
        <div className="rounded-xl border border-border/60 bg-card p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs uppercase tracking-widest text-muted-foreground">
                Overall progress
              </div>
              <div className="mt-1 font-display text-2xl font-semibold tabular">
                {done} / {state.learning.length}
              </div>
            </div>
            <div className="font-display text-3xl font-semibold tabular text-[color:var(--gold)]">
              {pct}%
            </div>
          </div>
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-[color:var(--gold)] transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="space-y-3 px-6 md:px-8">
        {state.learning.map((t, i) => (
          <div key={t.id} className="rounded-xl border border-border/60 bg-card p-5">
            <div className="flex items-start gap-4">
              <button
                onClick={() => dispatch({ type: "toggleLearning", id: t.id })}
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                  t.complete
                    ? "border-[color:var(--gain)] bg-[color:var(--gain)] text-background"
                    : "border-border text-transparent hover:border-[color:var(--gold)]"
                }`}
                aria-label={t.complete ? "Mark incomplete" : "Mark complete"}
              >
                <Check className="h-3.5 w-3.5" />
              </button>
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <span className="text-xs tabular text-muted-foreground">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3
                    className={`font-display text-base font-semibold ${
                      t.complete ? "text-muted-foreground line-through" : ""
                    }`}
                  >
                    {t.title}
                  </h3>
                </div>
                <Textarea
                  className="mt-3 min-h-[60px] text-sm"
                  placeholder="Your notes…"
                  value={t.notes}
                  onChange={(e) =>
                    dispatch({ type: "setLearningNotes", id: t.id, notes: e.target.value })
                  }
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}