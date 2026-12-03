CREATE TABLE public.live_bets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ign text NOT NULL,
  amount bigint NOT NULL,
  game text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.live_bets TO anon, authenticated;
GRANT ALL ON public.live_bets TO service_role;
ALTER TABLE public.live_bets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read live bets" ON public.live_bets FOR SELECT TO anon, authenticated USING (true);
CREATE INDEX live_bets_created_at_idx ON public.live_bets (created_at DESC);

ALTER TABLE public.players ADD COLUMN discord_linked boolean NOT NULL DEFAULT false;
ALTER TABLE public.players ADD COLUMN discord_id text;
CREATE UNIQUE INDEX players_discord_id_key ON public.players (discord_id) WHERE discord_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.link_discord(_ign text, _discord_id text, _bonus bigint)
RETURNS TABLE(status text, balance bigint)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.players%ROWTYPE;
BEGIN
  SELECT * INTO p FROM public.players WHERE lower(players.ign) = lower(_ign) FOR UPDATE;
  IF NOT FOUND THEN RETURN QUERY SELECT 'not_found'::text, 0::bigint; RETURN; END IF;
  IF p.discord_linked THEN RETURN QUERY SELECT 'already_linked'::text, p.balance; RETURN; END IF;
  IF EXISTS (SELECT 1 FROM public.players WHERE players.discord_id = _discord_id) THEN
    RETURN QUERY SELECT 'discord_in_use'::text, p.balance; RETURN;
  END IF;
  UPDATE public.players SET discord_linked = true, discord_id = _discord_id,
    balance = players.balance + _bonus, updated_at = now()
  WHERE id = p.id RETURNING players.balance INTO p.balance;
  RETURN QUERY SELECT 'linked'::text, p.balance;
END $$;
REVOKE EXECUTE ON FUNCTION public.link_discord(text, text, bigint) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.link_discord(text, text, bigint) TO service_role;