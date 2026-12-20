-- ============================================================================
-- CekEndorse Phase B1: Supabase Auth FK, Privilege-Escalation Guards,
-- Append-Only Guards, PostgreSQL RLS Policies, and Admin Metadata-Only Views
-- ============================================================================

-- 1. Link profiles.id to Supabase auth.users(id) when running in Supabase
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'auth' AND table_name = 'users'
  ) AND NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE constraint_name = 'profiles_id_auth_users_fk'
      AND table_name = 'profiles'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_id_auth_users_fk
      FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

-- 2. Resolve authenticated user ID safely (works on Supabase and local test PostgreSQL)
CREATE OR REPLACE FUNCTION public.app_current_uid()
RETURNS uuid
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT COALESCE(
    NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid,
    NULLIF((current_setting('request.jwt.claims', true)::jsonb ->> 'sub'), '')::uuid
  );
$$;

-- 3. Trusted role & active status lookup (SECURITY INVOKER with restricted search_path)
CREATE OR REPLACE FUNCTION public.current_user_is_active()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = public.app_current_uid()
      AND p.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT p.role
  FROM public.profiles p
  WHERE p.id = public.app_current_uid()
    AND p.status = 'active'
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.current_user_is_active() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_user_is_active() TO authenticated;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;

-- 4. Prevent privilege escalation: users cannot modify their own role, status, or is_demo
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.status IS DISTINCT FROM OLD.status
       OR NEW.is_demo IS DISTINCT FROM OLD.is_demo THEN
      RAISE EXCEPTION 'Forbidden: role, status, and demo flags cannot be self-modified'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_profile_privilege_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_privilege_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_privilege_escalation();

-- 5. Prevent brand users from self-verifying their verification_status
CREATE OR REPLACE FUNCTION public.prevent_brand_self_verification()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF NEW.verification_status IS DISTINCT FROM OLD.verification_status THEN
      RAISE EXCEPTION 'Forbidden: brand verification_status cannot be self-modified'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_brand_self_verification ON public.brand_profiles;
CREATE TRIGGER trg_prevent_brand_self_verification
  BEFORE UPDATE ON public.brand_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_brand_self_verification();

-- 6. Enforce append-only immutability on approval_events and audit_logs
CREATE OR REPLACE FUNCTION public.prevent_append_only_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    RAISE EXCEPTION 'Forbidden: append-only table cannot be modified or deleted'
      USING ERRCODE = '42501';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_approval_events_append_only ON public.approval_events;
CREATE TRIGGER trg_approval_events_append_only
  BEFORE UPDATE OR DELETE ON public.approval_events
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_append_only_mutation();

DROP TRIGGER IF EXISTS trg_audit_logs_append_only ON public.audit_logs;
CREATE TRIGGER trg_audit_logs_append_only
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_append_only_mutation();

-- 7. Enable & Force Row Level Security on ALL 17 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;

ALTER TABLE public.creator_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_profiles FORCE ROW LEVEL SECURITY;

ALTER TABLE public.brand_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_profiles FORCE ROW LEVEL SECURITY;

ALTER TABLE public.offer_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offer_links FORCE ROW LEVEL SECURITY;

ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers FORCE ROW LEVEL SECURITY;

ALTER TABLE public.offer_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offer_analyses FORCE ROW LEVEL SECURITY;

ALTER TABLE public.rate_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_cards FORCE ROW LEVEL SECURITY;

ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deals FORCE ROW LEVEL SECURITY;

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages FORCE ROW LEVEL SECURITY;

ALTER TABLE public.approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.approvals FORCE ROW LEVEL SECURITY;

ALTER TABLE public.approval_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.approval_events FORCE ROW LEVEL SECURITY;

ALTER TABLE public.agent_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_runs FORCE ROW LEVEL SECURITY;

ALTER TABLE public.agent_tool_calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_tool_calls FORCE ROW LEVEL SECURITY;

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs FORCE ROW LEVEL SECURITY;

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events FORCE ROW LEVEL SECURITY;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications FORCE ROW LEVEL SECURITY;

ALTER TABLE public.scheduled_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheduled_jobs FORCE ROW LEVEL SECURITY;

-- ============================================================================
-- 8. RLS Policies (TO authenticated only; Creator, Brand, Admin=No Content, Anon=Denied)
-- ============================================================================

-- profiles: active user can read/update own display_name; never escalate role/status
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated
  USING (id = (select public.app_current_uid()) AND status = 'active');

CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (select public.app_current_uid()) AND status = 'active')
  WITH CHECK (id = (select public.app_current_uid()) AND status = 'active' AND role IN ('creator', 'brand'));

-- creator_profiles: creator owns own record only
CREATE POLICY creator_profiles_select_own ON public.creator_profiles
  FOR SELECT TO authenticated
  USING ((select public.current_user_role()) = 'creator' AND user_id = (select public.app_current_uid()));

CREATE POLICY creator_profiles_update_own ON public.creator_profiles
  FOR UPDATE TO authenticated
  USING ((select public.current_user_role()) = 'creator' AND user_id = (select public.app_current_uid()))
  WITH CHECK ((select public.current_user_role()) = 'creator' AND user_id = (select public.app_current_uid()));

-- brand_profiles: brand owns own record only
CREATE POLICY brand_profiles_select_own ON public.brand_profiles
  FOR SELECT TO authenticated
  USING ((select public.current_user_role()) = 'brand' AND user_id = (select public.app_current_uid()));

CREATE POLICY brand_profiles_update_own ON public.brand_profiles
  FOR UPDATE TO authenticated
  USING ((select public.current_user_role()) = 'brand' AND user_id = (select public.app_current_uid()))
  WITH CHECK ((select public.current_user_role()) = 'brand' AND user_id = (select public.app_current_uid()));

-- offer_links: creator manages own links only; no direct access for brand/anon/admin
CREATE POLICY offer_links_creator_all ON public.offer_links
  FOR ALL TO authenticated
  USING ((select public.current_user_role()) = 'creator' AND creator_id = (select public.app_current_uid()))
  WITH CHECK ((select public.current_user_role()) = 'creator' AND creator_id = (select public.app_current_uid()));

-- offers: creator manages own offers; brand reads own brand-submitted offers only; admin has NO content access
CREATE POLICY offers_creator_all ON public.offers
  FOR ALL TO authenticated
  USING ((select public.current_user_role()) = 'creator' AND creator_id = (select public.app_current_uid()))
  WITH CHECK ((select public.current_user_role()) = 'creator' AND creator_id = (select public.app_current_uid()));

CREATE POLICY offers_brand_select_own ON public.offers
  FOR SELECT TO authenticated
  USING ((select public.current_user_role()) = 'brand' AND brand_id = (select public.app_current_uid()));

-- offer_analyses: creator only (brand & admin strictly denied)
CREATE POLICY offer_analyses_creator_all ON public.offer_analyses
  FOR ALL TO authenticated
  USING ((select public.current_user_role()) = 'creator' AND creator_id = (select public.app_current_uid()))
  WITH CHECK ((select public.current_user_role()) = 'creator' AND creator_id = (select public.app_current_uid()));

-- rate_cards: creator only (brand & admin strictly denied)
CREATE POLICY rate_cards_creator_all ON public.rate_cards
  FOR ALL TO authenticated
  USING ((select public.current_user_role()) = 'creator' AND creator_id = (select public.app_current_uid()))
  WITH CHECK ((select public.current_user_role()) = 'creator' AND creator_id = (select public.app_current_uid()));

-- deals: creator manages own; brand reads own brand_id deals only
CREATE POLICY deals_creator_all ON public.deals
  FOR ALL TO authenticated
  USING ((select public.current_user_role()) = 'creator' AND creator_id = (select public.app_current_uid()))
  WITH CHECK ((select public.current_user_role()) = 'creator' AND creator_id = (select public.app_current_uid()));

CREATE POLICY deals_brand_select_own ON public.deals
  FOR SELECT TO authenticated
  USING ((select public.current_user_role()) = 'brand' AND brand_id = (select public.app_current_uid()));

-- messages: creator reads/writes own offer messages; brand ONLY reads brand_visible messages on own offers (never internal drafts!)
CREATE POLICY messages_creator_select ON public.messages
  FOR SELECT TO authenticated
  USING (
    (select public.current_user_role()) = 'creator'
    AND EXISTS (
      SELECT 1 FROM public.offers o
      WHERE o.id = messages.offer_id
        AND o.creator_id = (select public.app_current_uid())
    )
  );

CREATE POLICY messages_creator_insert ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    (select public.current_user_role()) = 'creator'
    AND sender_id = (select public.app_current_uid())
    AND sender_role = 'creator'
    AND EXISTS (
      SELECT 1 FROM public.offers o
      WHERE o.id = messages.offer_id
        AND o.creator_id = (select public.app_current_uid())
    )
  );

CREATE POLICY messages_brand_select_approved_only ON public.messages
  FOR SELECT TO authenticated
  USING (
    (select public.current_user_role()) = 'brand'
    AND visibility = 'brand_visible'
    AND EXISTS (
      SELECT 1 FROM public.offers o
      WHERE o.id = messages.offer_id
        AND o.brand_id = (select public.app_current_uid())
    )
  );

CREATE POLICY messages_brand_insert_own_offer ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    (select public.current_user_role()) = 'brand'
    AND sender_id = (select public.app_current_uid())
    AND sender_role = 'brand'
    AND visibility = 'brand_visible'
    AND EXISTS (
      SELECT 1 FROM public.offers o
      WHERE o.id = messages.offer_id
        AND o.brand_id = (select public.app_current_uid())
    )
  );

-- approvals: creator owner only (brand & admin strictly denied)
CREATE POLICY approvals_creator_all ON public.approvals
  FOR ALL TO authenticated
  USING ((select public.current_user_role()) = 'creator' AND creator_id = (select public.app_current_uid()))
  WITH CHECK ((select public.current_user_role()) = 'creator' AND creator_id = (select public.app_current_uid()));

-- approval_events: creator owner read/append only (brand & admin strictly denied)
CREATE POLICY approval_events_creator_select ON public.approval_events
  FOR SELECT TO authenticated
  USING (
    (select public.current_user_role()) = 'creator'
    AND EXISTS (
      SELECT 1 FROM public.approvals a
      WHERE a.id = approval_events.approval_id
        AND a.creator_id = (select public.app_current_uid())
    )
  );

CREATE POLICY approval_events_creator_insert ON public.approval_events
  FOR INSERT TO authenticated
  WITH CHECK (
    (select public.current_user_role()) = 'creator'
    AND actor_id = (select public.app_current_uid())
    AND EXISTS (
      SELECT 1 FROM public.approvals a
      WHERE a.id = approval_events.approval_id
        AND a.creator_id = (select public.app_current_uid())
    )
  );

-- agent_runs: creator owner only (brand & admin strictly denied direct table)
CREATE POLICY agent_runs_creator_select ON public.agent_runs
  FOR SELECT TO authenticated
  USING ((select public.current_user_role()) = 'creator' AND creator_id = (select public.app_current_uid()));

-- agent_tool_calls: creator owner only (brand denied; admin uses metadata-only view via server)
CREATE POLICY agent_tool_calls_creator_select ON public.agent_tool_calls
  FOR SELECT TO authenticated
  USING ((select public.current_user_role()) = 'creator' AND creator_id = (select public.app_current_uid()));

-- events: creator owner only
CREATE POLICY events_creator_all ON public.events
  FOR ALL TO authenticated
  USING ((select public.current_user_role()) = 'creator' AND creator_id = (select public.app_current_uid()))
  WITH CHECK ((select public.current_user_role()) = 'creator' AND creator_id = (select public.app_current_uid()));

-- notifications: active owner only
CREATE POLICY notifications_select_own ON public.notifications
  FOR SELECT TO authenticated
  USING ((select public.current_user_is_active()) AND user_id = (select public.app_current_uid()));

CREATE POLICY notifications_update_own ON public.notifications
  FOR UPDATE TO authenticated
  USING ((select public.current_user_is_active()) AND user_id = (select public.app_current_uid()))
  WITH CHECK ((select public.current_user_is_active()) AND user_id = (select public.app_current_uid()));

-- scheduled_jobs: creator reads own jobs; writes handled server-side
CREATE POLICY scheduled_jobs_creator_select ON public.scheduled_jobs
  FOR SELECT TO authenticated
  USING ((select public.current_user_role()) = 'creator' AND creator_id = (select public.app_current_uid()));

-- audit_logs: intentionally NO policies for authenticated/anon users (server-only access)

-- ============================================================================
-- 9. Admin Metadata-Only Views (NO offer text, messages, rate cards, or drafts)
-- ============================================================================

CREATE OR REPLACE VIEW public.admin_account_metadata_view
WITH (security_invoker = true) AS
SELECT
  p.id AS account_id,
  p.role,
  p.status AS account_status,
  p.is_demo,
  p.created_at,
  p.updated_at
FROM public.profiles p;

CREATE OR REPLACE VIEW public.admin_agent_logs_metadata_view
WITH (security_invoker = true) AS
SELECT
  t.id AS event_id,
  t.run_id,
  t.tool_name,
  t.tool_tier,
  t.status AS tool_status,
  t.risk_level,
  t.error_code,
  t.created_at AS event_timestamp
FROM public.agent_tool_calls t;

CREATE OR REPLACE VIEW public.admin_offer_links_metadata_view
WITH (security_invoker = true) AS
SELECT
  l.id AS link_id,
  l.creator_id,
  l.is_active,
  l.expires_at,
  l.disabled_at,
  l.created_at
FROM public.offer_links l;
