CREATE TABLE public.app_owner_accounts (
 user_id uuid PRIMARY KEY,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.app_owner_accounts TO authenticated;
GRANT ALL ON public.app_owner_accounts TO service_role;
ALTER TABLE public.app_owner_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own owner membership" ON public.app_owner_accounts FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
INSERT INTO public.app_owner_accounts(user_id) VALUES ('9be8eadf-5139-4bc9-a1d9-3ce497d13236'), ('b29abe6e-fe72-4c71-9df1-93b186015b88');