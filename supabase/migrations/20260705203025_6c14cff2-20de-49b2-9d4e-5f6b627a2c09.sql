ALTER TABLE public.holdings
  ADD COLUMN IF NOT EXISTS ticker text,
  ADD COLUMN IF NOT EXISTS quantity numeric;