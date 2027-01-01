CREATE OR REPLACE FUNCTION public.staff_find_user_by_email(p_email text)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $function$
  SELECT u.id
  FROM auth.users u
  WHERE lower(u.email) = lower(btrim(p_email))
    AND u.email_confirmed_at IS NOT NULL
  LIMIT 1;
$function$;
REVOKE ALL ON FUNCTION public.staff_find_user_by_email(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.staff_find_user_by_email(text) TO service_role;

CREATE OR REPLACE FUNCTION public.has_staff_role(uid uuid, roles text[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $function$
  SELECT uid IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM auth.users u
      WHERE u.id = uid AND u.email_confirmed_at IS NOT NULL
    )
    AND EXISTS (
      SELECT 1 FROM public.user_roles r
      WHERE r.user_id = uid AND r.role = ANY (roles)
    )
    AND EXISTS (
      SELECT 1 FROM public.staff_profiles s
      WHERE s.user_id = uid AND s.is_active AND NOT s.must_change_password
    );
$function$;
REVOKE ALL ON FUNCTION public.has_staff_role(uuid, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_staff_role(uuid, text[]) TO authenticated, service_role;