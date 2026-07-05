import { useCallback, useEffect, useState } from "react";
import { RefreshCcw, X, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  getInsights,
  refreshInsights,
  dismissInsight,
  type Insight,
} from "@/lib/insights.functions";

interface Props {
  limit?: number;
  compact?: boolean;
  title?: string;
  description?: string;
}

export function InsightsPanel({ limit, compact, title, description }: Props) {
  const [items, setItems] = useState<Insight[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await getInsights();
      setItems(data);
    } catch (err) {
      console.error(err);
      setError("Could not load insights.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const data = await refreshInsights();
      setItems(data);
    } catch (err) {
      console.error(err);
      setError("Refresh failed. Try again in a moment.");
    } finally {
      setRefreshing(false);
    }
  };

  const onDismiss = async (id: string) => {
    setItems((prev) => (prev ? prev.filter((i) => i.id !== id) : prev));
    try {
      await dismissInsight({ data: { id } });
    } catch (err) {
      console.error(err);
      void load();
    }
  };

  const visible = (items ?? []).filter((i) => !i.dismissed);
  const shown = limit ? visible.slice(0, limit) : visible;

  return (
    <div className="rounded-xl border border-border/60 bg-card p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[color:var(--gold)]" />
            {title ?? "Tips & Insights"}
          </h2>
          {description && (
            <p className="text-sm text-muted-foreground">{description}</p>
          )}
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={onRefresh}
          disabled={refreshing}
        >
          <RefreshCcw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          <span className="ml-1.5">Refresh</span>
        </Button>
      </div>

      {error && (
        <p className="mt-4 text-xs text-[color:var(--loss)]">{error}</p>
      )}

      {items === null ? (
        <p className="mt-6 text-sm text-muted-foreground">Loading insights…</p>
      ) : shown.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">
          No active insights. You're following the playbook.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {shown.map((it) => (
            <li
              key={it.id}
              className="group relative rounded-lg border border-border/50 bg-background/40 p-4 pl-5 border-l-2 border-l-[color:var(--gold)]"
            >
              <button
                type="button"
                onClick={() => onDismiss(it.id)}
                className="absolute right-2 top-2 rounded-md p-1 text-muted-foreground opacity-70 transition hover:bg-muted hover:text-foreground"
                aria-label="Dismiss insight"
              >
                <X className="h-3.5 w-3.5" />
              </button>
              <div className="pr-6">
                <p className="font-semibold text-sm leading-snug text-foreground">
                  {it.headline}
                </p>
                {!compact && it.explanation && (
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {it.explanation}
                  </p>
                )}
                <div className="mt-2 flex items-center gap-2 text-[10px] uppercase tracking-widest text-muted-foreground/70">
                  <span>{it.type === "ai" ? "AI · advisory" : "Rule"}</span>
                  {it.severity !== "info" && (
                    <span
                      className={
                        it.severity === "alert"
                          ? "text-[color:var(--loss)]"
                          : "text-[color:var(--gold)]"
                      }
                    >
                      {it.severity}
                    </span>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
