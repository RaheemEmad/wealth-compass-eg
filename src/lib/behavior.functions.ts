import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export interface AssessmentAnswer {
  question_id: string;
  answer: string;
  score: number;
}

export interface PulseCheckInput {
  month: string; // YYYY-MM
  followed_rules: boolean;
  impulsive_action: boolean;
  mood: string;
  notes: string;
}

export const submitAssessment = createServerFn({ method: "POST" })
  .inputValidator((d: { answers: AssessmentAnswer[] }) => {
    if (!Array.isArray(d?.answers) || d.answers.length === 0) throw new Error("Empty");
    return d;
  })
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    // Replace any prior assessment
    await supabase.from("behavioral_assessments").delete().eq("user_id", userId);
    const rows = data.answers.map((a) => ({
      user_id: userId,
      question_id: a.question_id,
      answer: a.answer,
      score: a.score,
    }));
    const { error } = await supabase.from("behavioral_assessments").insert(rows);
    if (error) throw error;
    return { ok: true };
  });

export const submitPulseCheck = createServerFn({ method: "POST" })
  .inputValidator((d: PulseCheckInput) => {
    if (!d?.month || !/^\d{4}-\d{2}$/.test(d.month)) throw new Error("Invalid month");
    return d;
  })
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    const { error } = await supabase
      .from("behavioral_pulse_checks")
      .upsert(
        {
          user_id: userId,
          month: data.month,
          followed_rules: data.followed_rules,
          impulsive_action: data.impulsive_action,
          mood: data.mood,
          notes: data.notes,
          submitted_at: new Date().toISOString(),
        },
        { onConflict: "user_id,month" },
      );
    if (error) throw error;
    return { ok: true };
  });

export const getBehavioralData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as any;
    const [assessRes, pulseRes] = await Promise.all([
      supabase
        .from("behavioral_assessments")
        .select("*")
        .eq("user_id", userId)
        .order("taken_at", { ascending: false }),
      supabase
        .from("behavioral_pulse_checks")
        .select("*")
        .eq("user_id", userId)
        .order("month", { ascending: false }),
    ]);
    return {
      assessments: (assessRes.data ?? []) as {
        id: string;
        question_id: string;
        answer: string;
        score: number;
        taken_at: string;
      }[],
      pulses: (pulseRes.data ?? []) as {
        id: string;
        month: string;
        followed_rules: boolean;
        impulsive_action: boolean;
        mood: string;
        notes: string;
        submitted_at: string;
      }[],
    };
  });
