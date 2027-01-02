CREATE OR REPLACE FUNCTION public.add_bonus_credits(p_user uuid, p_amount integer) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE balance integer;
BEGIN
 IF coalesce(auth.role(), '') <> 'service_role' THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF p_amount <= 0 OR p_amount > 1000000 THEN RAISE EXCEPTION 'invalid_amount'; END IF;
 UPDATE public.user_credits SET bonus_credits = bonus_credits + p_amount WHERE user_id = p_user RETURNING bonus_credits INTO balance;
 IF balance IS NULL THEN RAISE EXCEPTION 'credit_account_missing'; END IF;
 RETURN balance;
END $$;
REVOKE ALL ON FUNCTION public.add_bonus_credits(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.add_bonus_credits(uuid, integer) TO service_role;
CREATE OR REPLACE FUNCTION public.staff_mailbox_proven(uid uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, auth AS $$
 SELECT EXISTS (SELECT 1 FROM auth.users u WHERE u.id=uid AND u.email_confirmed_at IS NOT NULL AND (
 (u.confirmation_sent_at IS NOT NULL AND u.email_confirmed_at >= u.confirmation_sent_at)
 OR EXISTS (SELECT 1 FROM auth.identities i WHERE i.user_id=u.id AND i.provider IN ('google','apple','azure') AND i.identity_data->>'email_verified'='true' AND lower(i.identity_data->>'email')=lower(u.email))
 OR (u.email ~ '^staff-[0-9a-f]{24}@staff\.cravio\.invalid$' AND EXISTS (SELECT 1 FROM public.staff_profiles s WHERE s.user_id=u.id AND s.username IS NOT NULL))
 ));
$$;
REVOKE ALL ON FUNCTION public.staff_mailbox_proven(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.staff_mailbox_proven(uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.has_staff_role(uid uuid, roles text[]) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, auth AS $$
 SELECT uid IS NOT NULL AND (uid = (select auth.uid()) OR coalesce((select auth.role()), '') = 'service_role')
 AND public.staff_mailbox_proven(uid)
 AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id=uid AND r.role=ANY(roles))
 AND EXISTS (SELECT 1 FROM public.staff_profiles s WHERE s.user_id=uid AND s.is_active AND NOT s.must_change_password);
$$;