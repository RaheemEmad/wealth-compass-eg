
-- Profile (1 per user)
CREATE TABLE public.profile (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  monthly_income numeric NOT NULL DEFAULT 0,
  monthly_expenses numeric NOT NULL DEFAULT 0,
  emergency_fund numeric NOT NULL DEFAULT 0,
  has_debt boolean NOT NULL DEFAULT false,
  risk_tolerance text NOT NULL DEFAULT 'balanced',
  years_investing numeric NOT NULL DEFAULT 0,
  discipline_score numeric NOT NULL DEFAULT 5,
  knowledge_score numeric NOT NULL DEFAULT 5,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profile TO authenticated;
GRANT ALL ON public.profile TO service_role;
ALTER TABLE public.profile ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own profile" ON public.profile FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Allocation rules (1 per user)
CREATE TABLE public.allocation_rules (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phase int NOT NULL DEFAULT 1,
  splits jsonb NOT NULL DEFAULT '{"emergency":60,"usd":15,"investments":15,"gold":5,"cash":5}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.allocation_rules TO authenticated;
GRANT ALL ON public.allocation_rules TO service_role;
ALTER TABLE public.allocation_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own allocation_rules" ON public.allocation_rules FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Allocation log (many)
CREATE TABLE public.allocation_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date timestamptz NOT NULL DEFAULT now(),
  surplus numeric NOT NULL,
  breakdown jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.allocation_log TO authenticated;
GRANT ALL ON public.allocation_log TO service_role;
ALTER TABLE public.allocation_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own allocation_log" ON public.allocation_log FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Holdings (many)
CREATE TABLE public.holdings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  type text NOT NULL,
  amount_invested numeric NOT NULL DEFAULT 0,
  current_value numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.holdings TO authenticated;
GRANT ALL ON public.holdings TO service_role;
ALTER TABLE public.holdings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own holdings" ON public.holdings FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Decisions (many)
CREATE TABLE public.decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date timestamptz NOT NULL DEFAULT now(),
  asset text NOT NULL,
  kind text NOT NULL,
  score numeric NOT NULL,
  verdict text NOT NULL,
  notes text
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.decisions TO authenticated;
GRANT ALL ON public.decisions TO service_role;
ALTER TABLE public.decisions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own decisions" ON public.decisions FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Learning topics (many, one per topic per user)
CREATE TABLE public.learning_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  topic_key text NOT NULL,
  title text NOT NULL,
  complete boolean NOT NULL DEFAULT false,
  notes text NOT NULL DEFAULT '',
  position int NOT NULL DEFAULT 0,
  UNIQUE (user_id, topic_key)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_topics TO authenticated;
GRANT ALL ON public.learning_topics TO service_role;
ALTER TABLE public.learning_topics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own learning_topics" ON public.learning_topics FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Reviews (many)
CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date timestamptz NOT NULL DEFAULT now(),
  kind text NOT NULL,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reviews TO authenticated;
GRANT ALL ON public.reviews TO service_role;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own reviews" ON public.reviews FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Net worth history (many)
CREATE TABLE public.net_worth_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date timestamptz NOT NULL,
  value numeric NOT NULL
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.net_worth_history TO authenticated;
GRANT ALL ON public.net_worth_history TO service_role;
ALTER TABLE public.net_worth_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own net_worth_history" ON public.net_worth_history FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Bootstrap trigger: seed profile, allocation rules, 9 learning topics on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profile (user_id) VALUES (NEW.id);
  INSERT INTO public.allocation_rules (user_id) VALUES (NEW.id);
  INSERT INTO public.learning_topics (user_id, topic_key, title, position) VALUES
    (NEW.id, 't1', 'Budgeting', 1),
    (NEW.id, 't2', 'Asset Allocation', 2),
    (NEW.id, 't3', 'Risk & Return', 3),
    (NEW.id, 't4', 'Mutual Funds', 4),
    (NEW.id, 't5', 'Financial Statements', 5),
    (NEW.id, 't6', 'Valuation', 6),
    (NEW.id, 't7', 'Behavioral Finance', 7),
    (NEW.id, 't8', 'Egyptian Market Fundamentals', 8),
    (NEW.id, 't9', 'International Investing', 9);
  RETURN NEW;
END $$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
