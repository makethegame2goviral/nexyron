-- Promote the single existing player whose username is exactly "Yusuf" to admin.
-- Run this once in Supabase SQL Editor after confirming that Yusuf's account exists.
DO $$
DECLARE
  target_user_id uuid;
  match_count integer;
BEGIN
  SELECT count(*) INTO match_count
  FROM public.player_profiles
  WHERE lower(username) = lower('Yusuf');

  IF match_count <> 1 THEN
    RAISE EXCEPTION 'Expected exactly one player named Yusuf, found %; no role was changed.', match_count;
  END IF;

  SELECT user_id INTO target_user_id
  FROM public.player_profiles
  WHERE lower(username) = lower('Yusuf');

  INSERT INTO public.user_roles (user_id, role)
  VALUES (target_user_id, 'admin')
  ON CONFLICT DO NOTHING;
END $$;
