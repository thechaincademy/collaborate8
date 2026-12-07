-- NEEDS RAFA'S APPROVAL BEFORE IT IS APPLIED. Written 3 December 2026 for the NCDV review.
-- Not applied. Do not run on London until Rafa gives a plain yes.
--
-- Private record of protective orders, for the signed-in parent only.
--   * One row per parent. The co-parent can never read it and is never told.
--   * The parent can read and change only their own row, through the two functions below.
--   * Safeguarding leads (DSL) and admins can read rows, so they can decide on a pause.
--   * Recording a contact preference does not pause anything by itself.
-- Additive only: creates one table and two functions. Nothing existing is changed.

CREATE TABLE IF NOT EXISTS public.safeguarding_protective_orders (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_types text[] NOT NULL DEFAULT '{}',
  contact_preference text NOT NULL DEFAULT 'not_set',
  expires_on date,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT safeguarding_protective_orders_types CHECK (
    order_types <@ ARRAY['non_molestation', 'prohibited_steps', 'occupation', 'dapo', 'undertaking', 'other', 'not_sure']::text[]
  ),
  CONSTRAINT safeguarding_protective_orders_preference CHECK (
    contact_preference IN ('not_set', 'contact_only_in_app', 'pause_all')
  )
);

ALTER TABLE public.safeguarding_protective_orders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.safeguarding_protective_orders FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.safeguarding_protective_orders TO service_role;

-- No direct table access for parents. Reads and writes go through the security definer functions.
DROP POLICY IF EXISTS "Staff read protective orders" ON public.safeguarding_protective_orders;
CREATE POLICY "Staff read protective orders" ON public.safeguarding_protective_orders
  FOR SELECT TO authenticated
  USING (public.safeguarding_is_staff(auth.uid()));
GRANT SELECT ON public.safeguarding_protective_orders TO authenticated;

CREATE OR REPLACE FUNCTION public.sg_get_protective_order()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  r public.safeguarding_protective_orders;
BEGIN
  IF uid IS NULL THEN
    RETURN jsonb_build_object('recorded', false);
  END IF;
  SELECT * INTO r FROM public.safeguarding_protective_orders WHERE user_id = uid;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('recorded', false);
  END IF;
  RETURN jsonb_build_object(
    'recorded', true,
    'order_types', to_jsonb(r.order_types),
    'contact_preference', r.contact_preference,
    'expires_on', r.expires_on
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.sg_save_protective_order(
  p_order_types text[],
  p_contact_preference text,
  p_expires_on date DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  allowed constant text[] := ARRAY['non_molestation', 'prohibited_steps', 'occupation', 'dapo', 'undertaking', 'other', 'not_sure'];
  pref text := COALESCE(p_contact_preference, 'not_set');
  types text[] := COALESCE(p_order_types, '{}');
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not_signed_in';
  END IF;
  IF NOT (types <@ allowed) THEN
    RAISE EXCEPTION 'invalid_order_type';
  END IF;
  IF pref NOT IN ('not_set', 'contact_only_in_app', 'pause_all') THEN
    RAISE EXCEPTION 'invalid_contact_preference';
  END IF;
  INSERT INTO public.safeguarding_protective_orders (user_id, order_types, contact_preference, expires_on, updated_at)
  VALUES (uid, types, pref, p_expires_on, now())
  ON CONFLICT (user_id) DO UPDATE
    SET order_types = EXCLUDED.order_types,
        contact_preference = EXCLUDED.contact_preference,
        expires_on = EXCLUDED.expires_on,
        updated_at = now();
  -- Audit without the order details.
  PERFORM public.safeguarding_audit('protective_order_saved', 'user', uid, '{}'::jsonb);
  RETURN public.sg_get_protective_order();
END;
$$;

REVOKE ALL ON FUNCTION public.sg_get_protective_order() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.sg_save_protective_order(text[], text, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sg_get_protective_order() TO authenticated;
GRANT EXECUTE ON FUNCTION public.sg_save_protective_order(text[], text, date) TO authenticated;
