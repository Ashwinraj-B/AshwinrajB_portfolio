-- Social Sync Center: additive schema only. Existing portfolio rows are preserved.
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS show_on_home boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS source_provider text,
  ADD COLUMN IF NOT EXISTS source_external_id text,
  ADD COLUMN IF NOT EXISTS source_synced_at timestamptz,
  ADD COLUMN IF NOT EXISTS sync_locked boolean NOT NULL DEFAULT false;

ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS avatar_external_url text NOT NULL DEFAULT '';

-- Preserve current first-five homepage project selection.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.projects WHERE show_on_home = true) THEN
    WITH ranked AS (
      SELECT id, row_number() OVER (ORDER BY sort_order ASC, id ASC) AS position
      FROM public.projects
    )
    UPDATE public.projects AS p SET show_on_home = true
    FROM ranked WHERE p.id = ranked.id AND ranked.position <= 5;
  END IF;
END
$$;

CREATE UNIQUE INDEX IF NOT EXISTS projects_source_identity_unique
  ON public.projects (source_provider, source_external_id)
  WHERE source_provider IS NOT NULL AND source_external_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.social_integrations (
  provider text PRIMARY KEY CHECK (provider IN ('github', 'linkedin')),
  enabled boolean NOT NULL DEFAULT false,
  account_id text,
  account_name text,
  profile_url text,
  profile_picture_url text,
  scopes text[] NOT NULL DEFAULT '{}',
  token_secret_id uuid,
  token_expires_at timestamptz,
  connected_at timestamptz,
  last_sync_at timestamptz,
  last_sync_status text,
  last_sync_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.social_sync_preferences (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  auto_sync_enabled boolean NOT NULL DEFAULT true,
  sync_interval text NOT NULL DEFAULT '24h' CHECK (sync_interval IN ('manual', '24h')),
  publish_mode text NOT NULL DEFAULT 'auto' CHECK (publish_mode IN ('auto', 'review')),
  sync_github_enabled boolean NOT NULL DEFAULT true,
  sync_github_profile boolean NOT NULL DEFAULT true,
  sync_github_repositories boolean NOT NULL DEFAULT true,
  sync_linkedin_enabled boolean NOT NULL DEFAULT true,
  sync_linkedin_profile boolean NOT NULL DEFAULT true,
  auto_publish_github_profile boolean NOT NULL DEFAULT true,
  auto_publish_github_repositories boolean NOT NULL DEFAULT true,
  auto_publish_linkedin_profile boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);
INSERT INTO public.social_sync_preferences (id) VALUES (true) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.social_integrations (provider, enabled, account_name, profile_url)
VALUES
  ('github', true, 'Ashwinraj-B', 'https://github.com/Ashwinraj-B'),
  ('linkedin', false, null, null)
ON CONFLICT (provider) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.social_sync_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (provider IN ('github', 'linkedin')),
  run_type text NOT NULL DEFAULT 'manual',
  status text NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'completed', 'partial', 'failed', 'skipped')),
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  imported_count integer NOT NULL DEFAULT 0,
  published_count integer NOT NULL DEFAULT 0,
  message text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS social_sync_runs_started_at_idx ON public.social_sync_runs (started_at DESC);

CREATE TABLE IF NOT EXISTS public.social_imports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (provider IN ('github', 'linkedin')),
  record_type text NOT NULL,
  external_id text NOT NULL,
  title text NOT NULL DEFAULT '',
  source_url text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  content_hash text,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'published', 'ignored')),
  last_synced_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, record_type, external_id)
);
CREATE INDEX IF NOT EXISTS social_imports_review_queue_idx ON public.social_imports (status, provider, last_synced_at DESC);

ALTER TABLE public.social_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_sync_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_sync_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_imports ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.social_integrations FROM anon;
REVOKE ALL ON public.social_sync_preferences FROM anon;
REVOKE ALL ON public.social_sync_runs FROM anon;
REVOKE ALL ON public.social_imports FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.social_integrations TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.social_sync_preferences TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.social_sync_runs TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.social_imports TO authenticated, service_role;

DROP POLICY IF EXISTS "Social integrations admin only" ON public.social_integrations;
CREATE POLICY "Social integrations admin only" ON public.social_integrations FOR ALL TO authenticated
  USING (private.has_role((SELECT auth.uid()), 'admin'))
  WITH CHECK (private.has_role((SELECT auth.uid()), 'admin'));
DROP POLICY IF EXISTS "Social preferences admin only" ON public.social_sync_preferences;
CREATE POLICY "Social preferences admin only" ON public.social_sync_preferences FOR ALL TO authenticated
  USING (private.has_role((SELECT auth.uid()), 'admin'))
  WITH CHECK (private.has_role((SELECT auth.uid()), 'admin'));
DROP POLICY IF EXISTS "Social sync runs admin only" ON public.social_sync_runs;
CREATE POLICY "Social sync runs admin only" ON public.social_sync_runs FOR ALL TO authenticated
  USING (private.has_role((SELECT auth.uid()), 'admin'))
  WITH CHECK (private.has_role((SELECT auth.uid()), 'admin'));
DROP POLICY IF EXISTS "Social imports admin only" ON public.social_imports;
CREATE POLICY "Social imports admin only" ON public.social_imports FOR ALL TO authenticated
  USING (private.has_role((SELECT auth.uid()), 'admin'))
  WITH CHECK (private.has_role((SELECT auth.uid()), 'admin'));

CREATE OR REPLACE FUNCTION public.social_sync_store_token(
  p_provider text, p_token_payload text, p_account_id text, p_account_name text,
  p_profile_url text, p_profile_picture_url text, p_scopes text[], p_expires_at timestamptz
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_secret_id uuid;
  v_uid uuid := auth.uid();
  v_role text := COALESCE(auth.jwt() ->> 'role', '');
BEGIN
  IF p_provider <> 'linkedin' THEN RAISE EXCEPTION 'Only LinkedIn OAuth credentials are stored here'; END IF;
  IF NOT (v_role = 'service_role' OR (v_uid IS NOT NULL AND private.has_role(v_uid, 'admin'))) THEN RAISE EXCEPTION 'Admin access required'; END IF;
  SELECT token_secret_id INTO v_secret_id FROM public.social_integrations WHERE provider = p_provider FOR UPDATE;
  IF v_secret_id IS NULL THEN
    v_secret_id := vault.create_secret(p_token_payload, 'social_sync_' || p_provider, 'OAuth credentials for the portfolio social sync connector');
  ELSE
    PERFORM vault.update_secret(v_secret_id, p_token_payload, 'social_sync_' || p_provider, 'OAuth credentials for the portfolio social sync connector');
  END IF;
  INSERT INTO public.social_integrations (
    provider, enabled, account_id, account_name, profile_url, profile_picture_url,
    scopes, token_secret_id, token_expires_at, connected_at, last_sync_status, last_sync_error, updated_at
  ) VALUES (
    p_provider, true, p_account_id, p_account_name, p_profile_url, p_profile_picture_url,
    COALESCE(p_scopes, '{}'), v_secret_id, p_expires_at, now(), 'connected', null, now()
  )
  ON CONFLICT (provider) DO UPDATE SET
    enabled=true, account_id=EXCLUDED.account_id, account_name=EXCLUDED.account_name,
    profile_url=EXCLUDED.profile_url, profile_picture_url=EXCLUDED.profile_picture_url,
    scopes=EXCLUDED.scopes, token_secret_id=EXCLUDED.token_secret_id,
    token_expires_at=EXCLUDED.token_expires_at, connected_at=now(),
    last_sync_status='connected', last_sync_error=null, updated_at=now();
  RETURN v_secret_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.social_sync_get_token(p_provider text)
RETURNS TABLE(token_payload text, token_expires_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text := COALESCE(auth.jwt() ->> 'role', '');
BEGIN
  IF NOT (v_role = 'service_role' OR (v_uid IS NOT NULL AND private.has_role(v_uid, 'admin'))) THEN RAISE EXCEPTION 'Admin access required'; END IF;
  RETURN QUERY
  SELECT ds.decrypted_secret::text, si.token_expires_at
  FROM public.social_integrations AS si
  JOIN vault.decrypted_secrets AS ds ON ds.id = si.token_secret_id
  WHERE si.provider = p_provider AND si.enabled = true;
END;
$$;

CREATE OR REPLACE FUNCTION public.social_sync_disconnect(p_provider text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_secret_id uuid;
  v_uid uuid := auth.uid();
  v_role text := COALESCE(auth.jwt() ->> 'role', '');
BEGIN
  IF NOT (v_role = 'service_role' OR (v_uid IS NOT NULL AND private.has_role(v_uid, 'admin'))) THEN RAISE EXCEPTION 'Admin access required'; END IF;
  SELECT token_secret_id INTO v_secret_id FROM public.social_integrations WHERE provider = p_provider FOR UPDATE;
  IF v_secret_id IS NOT NULL THEN
    PERFORM vault.update_secret(v_secret_id, '', 'social_sync_' || p_provider, 'Disconnected OAuth credentials');
  END IF;
  UPDATE public.social_integrations SET enabled=false, token_secret_id=null, token_expires_at=null,
    scopes='{}', last_sync_status='disconnected', last_sync_error=null, updated_at=now()
  WHERE provider = p_provider;
END;
$$;

REVOKE ALL ON FUNCTION public.social_sync_store_token(text,text,text,text,text,text,text[],timestamptz) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.social_sync_get_token(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.social_sync_disconnect(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.social_sync_store_token(text,text,text,text,text,text,text[],timestamptz) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.social_sync_get_token(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.social_sync_disconnect(text) TO authenticated, service_role;
