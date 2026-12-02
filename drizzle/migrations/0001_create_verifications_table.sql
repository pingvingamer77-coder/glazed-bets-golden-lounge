CREATE TABLE public.verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ign TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount >= 100 AND amount <= 999),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '10 minutes'),
  consumed_at TIMESTAMPTZ
);

CREATE INDEX verifications_ign_amount_idx
  ON public.verifications (lower(ign), amount, created_at DESC)
  WHERE consumed_at IS NULL;

GRANT ALL ON public.verifications TO service_role;

ALTER TABLE public.verifications ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.record_verification(_ign text, _amount integer)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  verification_id uuid;
BEGIN
  INSERT INTO public.players (ign, balance)
  VALUES (_ign, 0)
  ON CONFLICT (lower(ign)) DO NOTHING;

  INSERT INTO public.verifications (ign, amount)
  VALUES (_ign, _amount)
  RETURNING id INTO verification_id;

  RETURN verification_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.record_verification(text, integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_verification(text, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.check_verification(_ign text, _amount integer)
RETURNS TABLE(ign text, balance bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  matched_id uuid;
BEGIN
  SELECT v.id INTO matched_id
  FROM public.verifications v
  WHERE lower(v.ign) = lower(_ign)
    AND v.amount = _amount
    AND v.consumed_at IS NULL
    AND v.expires_at > now()
  ORDER BY v.created_at DESC
  LIMIT 1
  FOR UPDATE SKIP LOCKED;

  IF matched_id IS NULL THEN
    RETURN;
  END IF;

  UPDATE public.verifications
  SET consumed_at = now()
  WHERE id = matched_id;

  RETURN QUERY
  SELECT p.ign, p.balance
  FROM public.players p
  WHERE lower(p.ign) = lower(_ign)
  LIMIT 1;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.check_verification(text, integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_verification(text, integer) TO service_role;