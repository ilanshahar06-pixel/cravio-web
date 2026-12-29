-- Cloud Save for creations: values a creation keeps with window.cravioCloud, synced across devices.
--   private: one person's own save for a creation (only they can read or change it).
--   shared:  one save for everyone using the creation (e.g. a checklist two people share). Off
--            until the creation's owner turns it on for the published page and/or the share link.
-- Every write goes through the server (service role) and the cloud_state_put function below, which
-- enforces the size, key-count and rate caps in one transaction. Creations without this table keep
-- saving on the device (the app falls back by itself). Safe to run more than once.

-- ---------- Settings (owner turns shared saves on) ----------
CREATE TABLE IF NOT EXISTS public.creation_cloud_settings (
  project_id uuid PRIMARY KEY REFERENCES public.projects(id) ON DELETE CASCADE,
  shared_publish boolean NOT NULL DEFAULT false,  -- shared saves on the published page (/p/…)
  shared_link boolean NOT NULL DEFAULT false,     -- shared saves on the share link (/s/…)
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.creation_cloud_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "owner reads cloud settings" ON public.creation_cloud_settings;
CREATE POLICY "owner reads cloud settings" ON public.creation_cloud_settings FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid()));

REVOKE ALL ON public.creation_cloud_settings FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.creation_cloud_settings TO authenticated;
GRANT ALL ON public.creation_cloud_settings TO service_role;

-- ---------- Saved values ----------
CREATE TABLE IF NOT EXISTS public.creation_cloud_state (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  scope text NOT NULL CHECK (scope IN ('private', 'shared')),
  -- private: the person the save belongs to. shared: the creation's owner (one save per creation).
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  key text NOT NULL CHECK (char_length(key) BETWEEN 1 AND 200 AND key !~ '[[:cntrl:]]'),
  value jsonb NOT NULL CHECK (octet_length(value::text) <= 16384),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, scope, owner_id, key)
);
CREATE INDEX IF NOT EXISTS creation_cloud_state_owner_idx ON public.creation_cloud_state (owner_id, updated_at DESC);

ALTER TABLE public.creation_cloud_state ENABLE ROW LEVEL SECURITY;
-- People read their own private saves; a creation's owner reads its shared save. Everyone else goes
-- through the server, which checks the share settings first.
DROP POLICY IF EXISTS "read own private cloud saves" ON public.creation_cloud_state;
CREATE POLICY "read own private cloud saves" ON public.creation_cloud_state FOR SELECT TO authenticated
  USING (scope = 'private' AND owner_id = auth.uid());
DROP POLICY IF EXISTS "owner reads shared cloud saves" ON public.creation_cloud_state;
CREATE POLICY "owner reads shared cloud saves" ON public.creation_cloud_state FOR SELECT TO authenticated
  USING (scope = 'shared' AND EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid()));

REVOKE ALL ON public.creation_cloud_state FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.creation_cloud_state TO authenticated;
GRANT ALL ON public.creation_cloud_state TO service_role;

-- ---------- Write rate (per person, per minute) ----------
CREATE TABLE IF NOT EXISTS public.creation_cloud_rate (
  actor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  minute timestamptz NOT NULL,
  writes integer NOT NULL DEFAULT 0,
  PRIMARY KEY (actor_id, minute)
);
ALTER TABLE public.creation_cloud_rate ENABLE ROW LEVEL SECURITY;  -- no policies: server only
REVOKE ALL ON public.creation_cloud_rate FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.creation_cloud_rate TO service_role;

-- ---------- The one way to write a value ----------
-- Raises: 'invalid_cloud_write', 'cloud_value_too_large', 'cloud_too_many_keys', 'cloud_rate_limited'.
CREATE OR REPLACE FUNCTION public.cloud_state_put(
  p_project uuid, p_scope text, p_owner uuid, p_actor uuid, p_key text, p_value jsonb
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_minute timestamptz := date_trunc('minute', now());
  v_writes integer;
  v_keys integer;
BEGIN
  IF p_project IS NULL OR p_owner IS NULL OR p_actor IS NULL OR p_scope NOT IN ('private', 'shared')
     OR p_key IS NULL OR char_length(p_key) NOT BETWEEN 1 AND 200 OR p_value IS NULL THEN
    RAISE EXCEPTION 'invalid_cloud_write';
  END IF;
  IF octet_length(p_value::text) > 16384 THEN
    RAISE EXCEPTION 'cloud_value_too_large';
  END IF;

  -- 120 writes a minute per person, across all creations.
  INSERT INTO public.creation_cloud_rate AS r (actor_id, minute, writes) VALUES (p_actor, v_minute, 1)
  ON CONFLICT (actor_id, minute) DO UPDATE SET writes = r.writes + 1
  RETURNING writes INTO v_writes;
  IF v_writes > 120 THEN
    RAISE EXCEPTION 'cloud_rate_limited';
  END IF;
  DELETE FROM public.creation_cloud_rate WHERE actor_id = p_actor AND minute < v_minute - interval '1 hour';

  -- At most 200 keys per save (a changed key does not count again). The advisory lock makes two
  -- writes at once count each other.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_project::text || p_scope || p_owner::text, 0));
  IF NOT EXISTS (SELECT 1 FROM public.creation_cloud_state WHERE project_id = p_project AND scope = p_scope AND owner_id = p_owner AND key = p_key) THEN
    SELECT count(*) INTO v_keys FROM public.creation_cloud_state WHERE project_id = p_project AND scope = p_scope AND owner_id = p_owner;
    IF v_keys >= 200 THEN
      RAISE EXCEPTION 'cloud_too_many_keys';
    END IF;
  END IF;

  INSERT INTO public.creation_cloud_state (project_id, scope, owner_id, key, value, updated_by, updated_at)
  VALUES (p_project, p_scope, p_owner, p_key, p_value, p_actor, now())
  ON CONFLICT (project_id, scope, owner_id, key)
  DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = now();
END $$;

REVOKE ALL ON FUNCTION public.cloud_state_put(uuid, text, uuid, uuid, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cloud_state_put(uuid, text, uuid, uuid, text, jsonb) TO service_role;
