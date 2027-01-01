REVOKE ALL ON public.app_owner_accounts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.app_owner_accounts TO authenticated;
GRANT ALL ON public.app_owner_accounts TO service_role;