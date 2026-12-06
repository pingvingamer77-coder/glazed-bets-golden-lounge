CREATE OR REPLACE FUNCTION public.play_coinflip(_ign text, _bet_amount bigint, _win boolean)
RETURNS TABLE(status text, win boolean, multiplier numeric, new_balance bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _canonical_ign text;
  _current_balance bigint;
  _new_balance bigint;
  _payout bigint;
BEGIN
  IF _bet_amount IS NULL OR _bet_amount <= 0 THEN
    RAISE EXCEPTION 'Invalid bet amount';
  END IF;

  SELECT p.ign, p.balance
  INTO _canonical_ign, _current_balance
  FROM public.players AS p
  WHERE lower(p.ign) = lower(_ign)
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT 'not_found', false, 1.96::numeric, 0::bigint;
    RETURN;
  END IF;

  IF _current_balance < _bet_amount THEN
    RETURN QUERY SELECT 'insufficient', false, 1.96::numeric, _current_balance;
    RETURN;
  END IF;

  _payout := CASE WHEN _win THEN floor(_bet_amount::numeric * 1.96)::bigint ELSE 0::bigint END;

  UPDATE public.players
  SET balance = balance - _bet_amount + _payout
  WHERE ign = _canonical_ign
  RETURNING balance INTO _new_balance;

  INSERT INTO public.live_bets (ign, amount, game)
  VALUES (_canonical_ign, _bet_amount, 'Coinflip');

  RETURN QUERY SELECT 'ok', _win, 1.96::numeric, _new_balance;
END;
$$;

REVOKE ALL ON FUNCTION public.play_coinflip(text, bigint, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.play_coinflip(text, bigint, boolean) TO service_role;