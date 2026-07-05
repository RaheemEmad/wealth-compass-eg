export interface QOption {
  value: string;
  label: string;
  score: number; // 0-3, higher = more disciplined
}

export interface QuestionDef {
  id: string;
  dimension:
    | "loss_aversion"
    | "fomo"
    | "discipline"
    | "patience"
    | "volatility"
    | "checking";
  prompt: string;
  options: QOption[];
}

export const QUESTIONS: QuestionDef[] = [
  {
    id: "loss_1",
    dimension: "loss_aversion",
    prompt: "A holding drops 15% overnight. Your first move is:",
    options: [
      { value: "a", label: "Sell to stop the bleeding", score: 0 },
      { value: "b", label: "Check the news obsessively for hours", score: 1 },
      { value: "c", label: "Re-read my thesis for that holding", score: 2 },
      { value: "d", label: "Do nothing until my next scheduled review", score: 3 },
    ],
  },
  {
    id: "loss_2",
    dimension: "loss_aversion",
    prompt: "You bought at 100 EGP, it's now 70 EGP. The fundamentals are unchanged. You:",
    options: [
      { value: "a", label: "Sell — I can't watch it drop further", score: 0 },
      { value: "b", label: "Wait until it recovers to breakeven then sell", score: 1 },
      { value: "c", label: "Hold, thesis is intact", score: 3 },
      { value: "d", label: "Add more if allocation allows", score: 2 },
    ],
  },
  {
    id: "fomo_1",
    dimension: "fomo",
    prompt: "A stock you don't own jumped 40% this week. You:",
    options: [
      { value: "a", label: "Buy in immediately before missing more", score: 0 },
      { value: "b", label: "Buy a small position 'just in case'", score: 1 },
      { value: "c", label: "Note it and research it on my normal schedule", score: 3 },
      { value: "d", label: "Ignore it — not on my playbook", score: 3 },
    ],
  },
  {
    id: "fomo_2",
    dimension: "fomo",
    prompt: "How often do you buy an asset within a week of first hearing about it?",
    options: [
      { value: "a", label: "Often — if the story is strong I move fast", score: 0 },
      { value: "b", label: "Sometimes, when it fits my allocation", score: 1 },
      { value: "c", label: "Rarely, I need time to study", score: 2 },
      { value: "d", label: "Almost never — I run my checklist first", score: 3 },
    ],
  },
  {
    id: "disc_1",
    dimension: "discipline",
    prompt: "When the market panics, how often do you deviate from your monthly plan?",
    options: [
      { value: "a", label: "Usually — I adapt to conditions", score: 0 },
      { value: "b", label: "Sometimes", score: 1 },
      { value: "c", label: "Rarely", score: 2 },
      { value: "d", label: "Never — the plan exists precisely for panics", score: 3 },
    ],
  },
  {
    id: "disc_2",
    dimension: "discipline",
    prompt: "You skipped this month's allocation because 'it didn't feel right'. How often?",
    options: [
      { value: "a", label: "More than once in the last 6 months", score: 0 },
      { value: "b", label: "Once in the last 6 months", score: 1 },
      { value: "c", label: "Not recently, but it's happened", score: 2 },
      { value: "d", label: "I have never skipped an allocation", score: 3 },
    ],
  },
  {
    id: "pat_1",
    dimension: "patience",
    prompt: "Your intended holding period for equity positions is:",
    options: [
      { value: "a", label: "Weeks — I trade around news", score: 0 },
      { value: "b", label: "Months", score: 1 },
      { value: "c", label: "1–3 years", score: 2 },
      { value: "d", label: "5+ years", score: 3 },
    ],
  },
  {
    id: "pat_2",
    dimension: "patience",
    prompt: "A position has done nothing for 12 months. Fundamentals still fine. You:",
    options: [
      { value: "a", label: "Sell and rotate into something moving", score: 0 },
      { value: "b", label: "Trim aggressively", score: 1 },
      { value: "c", label: "Hold, re-check thesis at quarterly review", score: 3 },
      { value: "d", label: "Add if it's undervalued", score: 3 },
    ],
  },
  {
    id: "vol_1",
    dimension: "volatility",
    prompt: "A 5% single-day market drop makes you feel:",
    options: [
      { value: "a", label: "Panicked — I want to act now", score: 0 },
      { value: "b", label: "Anxious", score: 1 },
      { value: "c", label: "Neutral", score: 2 },
      { value: "d", label: "Calm — normal market behaviour", score: 3 },
    ],
  },
  {
    id: "vol_2",
    dimension: "volatility",
    prompt: "During the worst month you've experienced, you:",
    options: [
      { value: "a", label: "Sold to protect capital", score: 0 },
      { value: "b", label: "Considered selling but didn't", score: 2 },
      { value: "c", label: "Held and stopped watching prices", score: 3 },
      { value: "d", label: "Bought more per my allocation plan", score: 3 },
    ],
  },
  {
    id: "chk_1",
    dimension: "checking",
    prompt: "How often do you check your portfolio value?",
    options: [
      { value: "a", label: "Multiple times a day", score: 0 },
      { value: "b", label: "Once a day", score: 1 },
      { value: "c", label: "A few times a week", score: 2 },
      { value: "d", label: "Weekly or less", score: 3 },
    ],
  },
  {
    id: "chk_2",
    dimension: "checking",
    prompt: "How does checking prices affect your decisions?",
    options: [
      { value: "a", label: "I often act on what I see", score: 0 },
      { value: "b", label: "It sometimes tempts me to trade", score: 1 },
      { value: "c", label: "It rarely changes my actions", score: 2 },
      { value: "d", label: "Checking and acting are separate for me", score: 3 },
    ],
  },
];

export const MAX_SCORE = QUESTIONS.length * 3;

export interface DimensionScore {
  dimension: QuestionDef["dimension"];
  label: string;
  score: number; // 0-1 normalized
}

export const DIMENSION_LABEL: Record<QuestionDef["dimension"], string> = {
  loss_aversion: "Loss Aversion",
  fomo: "FOMO Resistance",
  discipline: "Discipline Under Stress",
  patience: "Patience",
  volatility: "Volatility Tolerance",
  checking: "Checking Behaviour",
};

export function scoreByDimension(
  answers: { question_id: string; score: number }[],
): DimensionScore[] {
  const byDim = new Map<QuestionDef["dimension"], { sum: number; max: number }>();
  const byId = new Map(QUESTIONS.map((q) => [q.id, q]));
  for (const a of answers) {
    const q = byId.get(a.question_id);
    if (!q) continue;
    const rec = byDim.get(q.dimension) ?? { sum: 0, max: 0 };
    rec.sum += a.score;
    rec.max += 3;
    byDim.set(q.dimension, rec);
  }
  const out: DimensionScore[] = [];
  for (const [dimension, rec] of byDim) {
    out.push({
      dimension,
      label: DIMENSION_LABEL[dimension],
      score: rec.max ? rec.sum / rec.max : 0,
    });
  }
  return out;
}

export interface ProfileSnapshot {
  totalScore: number;
  maxScore: number;
  normalized: number; // 0-1
  archetype: string;
  archetypeSummary: string;
  dimensions: DimensionScore[];
  trend: "improving" | "declining" | "steady" | "insufficient";
}

export function computeProfile(input: {
  assessments: { question_id: string; score: number }[];
  pulses: { month: string; followed_rules: boolean; impulsive_action: boolean }[];
  decisionOverrideRate: number; // 0-1 (share of decisions that overrode the checklist verdict)
}): ProfileSnapshot {
  const totalScore = input.assessments.reduce((s, a) => s + a.score, 0);
  const maxScore = input.assessments.length * 3;
  let normalized = maxScore ? totalScore / maxScore : 0;

  // Pulse adjustment: recent 6 months
  const recent = input.pulses.slice(0, 6);
  if (recent.length) {
    const followRate = recent.filter((p) => p.followed_rules).length / recent.length;
    const impulseRate = recent.filter((p) => p.impulsive_action).length / recent.length;
    normalized = normalized * 0.7 + followRate * 0.2 - impulseRate * 0.15;
  }
  // Decision override penalty
  normalized -= input.decisionOverrideRate * 0.15;
  normalized = Math.max(0, Math.min(1, normalized));

  const dimensions = scoreByDimension(
    input.assessments as { question_id: string; score: number }[],
  );

  const archetype =
    normalized >= 0.8
      ? "Disciplined Long-Term Investor"
      : normalized >= 0.6
        ? "Measured Allocator"
        : normalized >= 0.4
          ? "Cautious but Reactive"
          : normalized >= 0.2
            ? "Impulsive Trader"
            : "Reactive Trader";

  const archetypeSummary =
    normalized >= 0.8
      ? "You consistently follow your rules, tolerate volatility, and act on process rather than emotion."
      : normalized >= 0.6
        ? "You mostly follow your playbook, with occasional deviations under stress. Steady progress."
        : normalized >= 0.4
          ? "You have a plan but frequently second-guess it. Volatility and FOMO periodically pull you off-course."
          : normalized >= 0.2
            ? "Emotion and market noise drive many of your decisions. Your plan exists but isn't yet trusted."
            : "You react rather than plan. Building trust in a fixed process is your highest-leverage change.";

  // Trend: compare oldest half vs newest half of pulses
  let trend: ProfileSnapshot["trend"] = "insufficient";
  if (input.pulses.length >= 4) {
    const chronological = [...input.pulses].reverse();
    const half = Math.floor(chronological.length / 2);
    const older = chronological.slice(0, half);
    const newer = chronological.slice(-half);
    const score = (arr: typeof older) =>
      arr.length
        ? arr.filter((p) => p.followed_rules && !p.impulsive_action).length / arr.length
        : 0;
    const diff = score(newer) - score(older);
    trend = diff > 0.15 ? "improving" : diff < -0.15 ? "declining" : "steady";
  }

  return { totalScore, maxScore, normalized, archetype, archetypeSummary, dimensions, trend };
}
