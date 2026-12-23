-- Hearts on the Arcade's catalog games (creations already use creation_likes).
CREATE TABLE IF NOT EXISTS public.arcade_game_likes (
  game_id text NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (game_id, user_id)
);
ALTER TABLE public.arcade_game_likes ENABLE ROW LEVEL SECURITY;
-- No policies: only the server (service role) reads and writes hearts.
