DROP POLICY IF EXISTS "Anyone can read live bets" ON public.live_bets;
REVOKE SELECT ON public.live_bets FROM anon, authenticated;