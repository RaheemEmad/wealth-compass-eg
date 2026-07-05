import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type InsightSeverity = "info" | "warn" | "alert";
export interface Insight {
  id: string;
  type: "rule" | "ai";
  rule_key: string | null;
  headline: string;
  explanation: string;
  severity: InsightSeverity;
  generated_at: string;
  dismissed: boolean;
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const TARGET_ALLOCATION: Record<string, number> = {
  egyptian_stock: 35,
  mutual_fund: 30,
  gold: 15,
  usd: 15,
  cash: 5,
};

const TYPE_LABEL: Record<string, string> = {
  egyptian_stock: "Egyptian Stocks",
  mutual_fund: "Mutual Funds",
  gold: "Gold",
  usd: "USD",
  cash: "Cash",
};

interface RuleSeed {
  rule_key: string;
  headline: string;
  severity: InsightSeverity;
  context: string;
}

function fmtEGP(n: number): string {
  return new Intl.NumberFormat("en-EG", { maximumFractionDigits: 0 }).format(Math.round(n)) + " EGP";
}
function pct(n: number, d = 0): string {
  return `${n.toFixed(d)}%`;
}
function monthKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}
function lastNMonthKeys(n: number): string[] {
  const now = new Date();
  const keys: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    keys.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return keys;
}
function upwardStreak(series: number[]): number {
  let s = 0;
  for (let i = series.length - 1; i > 0; i--) {
    if (series[i - 1] > 0 && series[i] > series[i - 1]) s++;
    else break;
  }
  return s;
}

async function buildRules(supabase: any, userId: string): Promise<RuleSeed[]> {
  const [profileRes, rulesRes, holdingsRes, expensesRes, assessRes, pulseRes, decisionsRes] = await Promise.all([
    supabase.from("profile").select("*").eq("user_id", userId).maybeSingle(),
    supabase.from("allocation_rules").select("*").eq("user_id", userId).maybeSingle(),
    supabase.from("holdings").select("*").eq("user_id", userId),
    supabase.from("expenses").select("date,amount").eq("user_id", userId),
    supabase.from("behavioral_assessments").select("question_id,score").eq("user_id", userId),
    supabase
      .from("behavioral_pulse_checks")
      .select("month,followed_rules,impulsive_action,mood,notes")
      .eq("user_id", userId)
      .order("month", { ascending: false })
      .limit(6),
    supabase
      .from("decisions")
      .select("kind,verdict,score,date")
      .eq("user_id", userId)
      .order("date", { ascending: false })
      .limit(10),
  ]);

  const profile = profileRes.data ?? {};
  const holdings = (holdingsRes.data ?? []) as any[];
  const expenses = (expensesRes.data ?? []) as { date: string; amount: number }[];

  const seeds: RuleSeed[] = [];
  const totalPortfolio = holdings.reduce((s, h) => s + Number(h.current_value || 0), 0);

  // 1. Allocation drift by holding type vs playbook targets
  if (totalPortfolio > 0) {
    const byType: Record<string, number> = {};
    for (const h of holdings) {
      const t = String(h.type);
      byType[t] = (byType[t] || 0) + Number(h.current_value || 0);
    }
    for (const [type, target] of Object.entries(TARGET_ALLOCATION)) {
      const actual = ((byType[type] || 0) / totalPortfolio) * 100;
      const drift = actual - target;
      if (Math.abs(drift) >= 5) {
        const label = TYPE_LABEL[type] ?? type;
        const dir = drift > 0 ? "over" : "under";
        seeds.push({
          rule_key: `drift_${type}`,
          headline: `${label} is ${pct(Math.abs(drift), 1)} ${dir} the ${target}% target (currently ${pct(actual, 1)}).`,
          severity: Math.abs(drift) >= 10 ? "warn" : "info",
          context: `Portfolio total ${fmtEGP(totalPortfolio)}. ${label} = ${fmtEGP(byType[type] || 0)} (${pct(actual, 1)}), target ${target}%. Consider redirecting next month's surplus.`,
        });
      }
    }
  }

  // 2. Emergency fund pace
  const monthlyExpenses = Number(profile.monthly_expenses || 0);
  const monthlyIncome = Number(profile.monthly_income || 0);
  const ef = Number(profile.emergency_fund || 0);
  const target6 = monthlyExpenses * 6;
  if (target6 > 0) {
    const pctDone = Math.min(100, (ef / target6) * 100);
    const surplus = Math.max(0, monthlyIncome - monthlyExpenses);
    const efSlice = Number(((rulesRes.data?.splits as any)?.emergency ?? 60)) / 100;
    const monthlyToEF = surplus * efSlice;
    const remaining = Math.max(0, target6 - ef);
    const monthsLeft = monthlyToEF > 0 ? Math.ceil(remaining / monthlyToEF) : null;
    if (pctDone < 100) {
      seeds.push({
        rule_key: "emergency_pace",
        headline:
          monthsLeft != null
            ? `Emergency fund ${pct(pctDone, 0)} complete — ~${monthsLeft} months to full 6-month buffer at current pace.`
            : `Emergency fund ${pct(pctDone, 0)} complete — no monthly surplus is currently flowing to it.`,
        severity: pctDone < 50 ? "warn" : "info",
        context: `Emergency fund ${fmtEGP(ef)} of ${fmtEGP(target6)} target. Monthly surplus ${fmtEGP(surplus)} × ${Math.round(efSlice * 100)}% emergency slice = ${fmtEGP(monthlyToEF)}/mo to EF.`,
      });
    }
  }

  // 3. Spending trend
  const months = lastNMonthKeys(4);
  const totals: Record<string, number> = Object.fromEntries(months.map((m) => [m, 0]));
  for (const e of expenses) {
    const k = monthKey(e.date);
    if (k in totals) totals[k] += Number(e.amount || 0);
  }
  const series = months.map((m) => totals[m]);
  const streak = upwardStreak(series);
  if (streak >= 2) {
    seeds.push({
      rule_key: "spending_streak",
      headline: `Spending has risen for ${streak} consecutive months.`,
      severity: streak >= 3 ? "alert" : "warn",
      context: `Monthly totals: ${months.map((m, i) => `${m}=${fmtEGP(series[i])}`).join(", ")}. Latest month is ${fmtEGP(series[series.length - 1])}.`,
    });
  }

  // 4. Concentration >10% single position
  if (totalPortfolio > 0) {
    for (const h of holdings) {
      const share = (Number(h.current_value || 0) / totalPortfolio) * 100;
      if (share > 10) {
        seeds.push({
          rule_key: `concentration_${h.id}`,
          headline: `${h.name} is ${pct(share, 1)} of the portfolio — above the 10% single-position limit.`,
          severity: share > 20 ? "alert" : "warn",
          context: `${h.name} = ${fmtEGP(Number(h.current_value || 0))} of ${fmtEGP(totalPortfolio)} portfolio (${pct(share, 1)}). Playbook caps a single position at 10%.`,
        });
      }
    }
  }

  // 5. Behavioural flags (loss aversion, FOMO, impulsive pulses)
  const assessments = (assessRes.data ?? []) as { question_id: string; score: number }[];
  const pulses = (pulseRes.data ?? []) as {
    month: string;
    followed_rules: boolean;
    impulsive_action: boolean;
    mood: string;
    notes: string;
  }[];
  const decisions = (decisionsRes.data ?? []) as {
    kind: string;
    verdict: string;
    score: number;
    date: string;
  }[];

  const dimByPrefix: Record<string, { sum: number; max: number }> = {};
  for (const a of assessments) {
    const prefix = a.question_id.split("_")[0];
    const rec = dimByPrefix[prefix] ?? { sum: 0, max: 0 };
    rec.sum += a.score;
    rec.max += 3;
    dimByPrefix[prefix] = rec;
  }
  const fomoScore = dimByPrefix.fomo ? dimByPrefix.fomo.sum / dimByPrefix.fomo.max : null;
  const lossScore = dimByPrefix.loss ? dimByPrefix.loss.sum / dimByPrefix.loss.max : null;
  const recentImpulsive = pulses.filter((p) => p.impulsive_action).length;
  const recentOffPlan = pulses.filter((p) => !p.followed_rules).length;

  if (fomoScore !== null && fomoScore < 0.5) {
    const recentBuys = decisions.filter(
      (d) => d.kind === "buy" && Number(d.score) < 60,
    );
    const buyNote =
      recentBuys.length > 0
        ? ` Recent low-score buys: ${recentBuys.length} in the last 10 decisions (avg score ${Math.round(recentBuys.reduce((s, d) => s + Number(d.score), 0) / recentBuys.length)}).`
        : "";
    seeds.push({
      rule_key: "behavior_fomo",
      headline: `FOMO tendency is elevated (${Math.round(fomoScore * 100)}% score) — pattern-match new buy ideas against your checklist before acting.`,
      severity: fomoScore < 0.3 ? "alert" : "warn",
      context: `Behavioural profile: FOMO resistance ${Math.round(fomoScore * 100)}%. ${recentImpulsive}/${pulses.length || 0} recent pulse checks reported impulsive action.${buyNote} Advisory only — surface caution when a proposed buy skipped the Decision Checklist.`,
    });
  }

  if (lossScore !== null && lossScore < 0.5) {
    seeds.push({
      rule_key: "behavior_loss_aversion",
      headline: `Loss-aversion score is low (${Math.round(lossScore * 100)}%) — pre-commit to your sell rules before the next drawdown.`,
      severity: "warn",
      context: `Behavioural profile: loss aversion ${Math.round(lossScore * 100)}%. Historic tendency is to sell during drops. Revisit the Decision Checklist "sell only if thesis breaks" rule now, while conditions are calm.`,
    });
  }

  if (recentImpulsive >= 2 || recentOffPlan >= 2) {
    const moods = pulses.map((p) => p.mood).filter(Boolean).slice(0, 3).join(", ");
    seeds.push({
      rule_key: "behavior_recent_impulses",
      headline: `${recentImpulsive} of the last ${pulses.length} pulse checks flagged impulsive action.`,
      severity: "warn",
      context: `Recent pulse checks: ${recentImpulsive} impulsive, ${recentOffPlan} off-plan out of ${pulses.length}. Recent moods: ${moods || "n/a"}. Consider tightening the pre-trade checklist for the next month.`,
    });
  }

  return seeds;
}

async function generateExplanations(seeds: RuleSeed[]): Promise<Record<string, string>> {
  const key = process.env.LOVABLE_API_KEY;
  if (!key || seeds.length === 0) return {};
  const items = seeds.map((s) => ({
    rule_key: s.rule_key,
    headline: s.headline,
    context: s.context,
  }));
  const sys = `You are a decision-support advisor inside a personal-finance app called Wealth Playbook. For each rule finding, write a 2-3 sentence plain-language explanation that references the user's actual numbers from the context. Frame everything as advisory guidance — never say "buy", "sell", or "execute". Prefer verbs like "consider", "review", "redirect", "revisit". Do not add generic disclaimers. Output STRICT JSON only, no code fences.`;
  const user = `Rules:\n${JSON.stringify(items, null, 2)}\n\nReturn JSON of shape {"explanations":[{"rule_key":"...","text":"..."}]}. One entry per rule.`;
  try {
    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: sys },
          { role: "user", content: user },
        ],
        response_format: { type: "json_object" },
      }),
    });
    if (!res.ok) {
      console.warn("insights AI call failed", res.status, await res.text());
      return {};
    }
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(content);
    const out: Record<string, string> = {};
    for (const it of parsed.explanations ?? []) {
      if (it?.rule_key && typeof it.text === "string") out[it.rule_key] = it.text;
    }
    return out;
  } catch (err) {
    console.warn("insights AI error", err);
    return {};
  }
}

async function readInsights(supabase: any, userId: string): Promise<Insight[]> {
  const { data } = await supabase
    .from("insights")
    .select("*")
    .eq("user_id", userId)
    .order("generated_at", { ascending: false });
  return (data ?? []) as Insight[];
}

async function regenerate(supabase: any, userId: string): Promise<Insight[]> {
  const seeds = await buildRules(supabase, userId);
  const explanations = await generateExplanations(seeds);
  // Wipe previous auto-generated insights for this user (keep nothing; we regenerate)
  await supabase.from("insights").delete().eq("user_id", userId);
  if (seeds.length === 0) {
    await supabase.from("insights").insert({
      user_id: userId,
      type: "rule",
      rule_key: "all_clear",
      headline: "No playbook alerts right now — allocations, spending, and concentration all look in-range.",
      explanation:
        "Your holdings sit within the target bands, the emergency fund is progressing, and spending shows no upward streak. Keep following the plan and check back after your next monthly review.",
      severity: "info",
    });
  } else {
    const rows = seeds.map((s) => ({
      user_id: userId,
      type: explanations[s.rule_key] ? "ai" : "rule",
      rule_key: s.rule_key,
      headline: s.headline,
      explanation: explanations[s.rule_key] ?? s.context,
      severity: s.severity,
    }));
    await supabase.from("insights").insert(rows);
  }
  return readInsights(supabase, userId);
}

export const getInsights = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as any;
    let list = await readInsights(supabase, userId);
    const newest = list[0]?.generated_at ? new Date(list[0].generated_at).getTime() : 0;
    if (!newest || Date.now() - newest > WEEK_MS) {
      list = await regenerate(supabase, userId);
    }
    return list;
  });

export const refreshInsights = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as any;
    return regenerate(supabase, userId);
  });

export const dismissInsight = createServerFn({ method: "POST" })
  .inputValidator((d: { id: string }) => d)
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await supabase.from("insights").update({ dismissed: true }).eq("id", data.id).eq("user_id", userId);
    return { ok: true };
  });
