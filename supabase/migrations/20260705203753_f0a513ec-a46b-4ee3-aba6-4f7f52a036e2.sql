CREATE TABLE public.behavioral_assessments (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  question_id text NOT NULL,
  answer text NOT NULL,
  score integer NOT NULL DEFAULT 0,
  taken_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.behavioral_assessments TO authenticated;
GRANT ALL ON public.behavioral_assessments TO service_role;
ALTER TABLE public.behavioral_assessments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own behavioral_assessments" ON public.behavioral_assessments FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX behavioral_assessments_user_taken_idx ON public.behavioral_assessments(user_id, taken_at DESC);

CREATE TABLE public.behavioral_pulse_checks (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  month text NOT NULL,
  followed_rules boolean NOT NULL DEFAULT true,
  impulsive_action boolean NOT NULL DEFAULT false,
  mood text NOT NULL DEFAULT 'calm',
  notes text NOT NULL DEFAULT '',
  submitted_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, month)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.behavioral_pulse_checks TO authenticated;
GRANT ALL ON public.behavioral_pulse_checks TO service_role;
ALTER TABLE public.behavioral_pulse_checks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own behavioral_pulse_checks" ON public.behavioral_pulse_checks FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX behavioral_pulse_user_month_idx ON public.behavioral_pulse_checks(user_id, month DESC);