CREATE OR REPLACE FUNCTION public.request_withdrawal(_ign text, _amount bigint)
RETURNS TABLE(status text, balance bigint, withdrawal_id uuid)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _p public.players%ROWTYPE; _wid uuid;
BEGIN
  IF _amount IS NULL OR _amount <= 0 THEN RETURN QUERY SELECT 'invalid'::text, NULL::bigint, NULL::uuid; RETURN; END IF;
  SELECT * INTO _p FROM public.players WHERE lower(ign) = lower(_ign) FOR UPDATE;
  IF NOT FOUND THEN RETURN QUERY SELECT 'not_found'::text, NULL::bigint, NULL::uuid; RETURN; END IF;
  IF _p.balance < _amount THEN RETURN QUERY SELECT 'insufficient'::text, _p.balance, NULL::uuid; RETURN; END IF;
  UPDATE public.players SET balance = players.balance - _amount, updated_at = now() WHERE id = _p.id;
  INSERT INTO public.withdrawals(ign, amount, status) VALUES (_p.ign, _amount, 'pending') RETURNING id INTO _wid;
  RETURN QUERY SELECT 'queued'::text, _p.balance - _amount, _wid;
END $$;
REVOKE EXECUTE ON FUNCTION public.request_withdrawal(text, bigint) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.request_withdrawal(text, bigint) TO service_role;