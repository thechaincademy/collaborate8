-- Sign-up is open to everyone (Rafa, 9 Dec 2026). Same signature, so the Auth
-- before-user-created hook keeps working. The gated version is saved at
-- /workspace/nfm-pledge/rollback/c8_before_user_created.sql (and in
-- supabase/manual/NEEDS_RAFA_APPROVAL_access_requests.sql).
CREATE OR REPLACE FUNCTION public.c8_before_user_created(event jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN '{}'::jsonb;
END;
$function$;
