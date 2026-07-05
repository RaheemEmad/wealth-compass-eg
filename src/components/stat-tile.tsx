import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function StatTile({
  label,
  value,
  hint,
  tone = "default",
  icon,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "default" | "gain" | "loss" | "gold";
  icon?: ReactNode;
}) {
  const toneClass = {
    default: "text-foreground",
    gain: "text-[color:var(--gain)]",
    loss: "text-[color:var(--loss)]",
    gold: "text-[color:var(--gold)]",
  }[tone];

  return (
    <div className="rounded-xl border border-border/60 bg-card p-5 shadow-[0_1px_0_rgba(255,255,255,0.04)_inset]">
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-widest text-muted-foreground">{label}</span>
        {icon && <span className="text-muted-foreground">{icon}</span>}
      </div>
      <div className={cn("mt-3 font-display text-2xl font-semibold tabular", toneClass)}>
        {value}
      </div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}