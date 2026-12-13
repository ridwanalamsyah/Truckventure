-- Only the server (service_role) ever touches app_state. RLS already hides every row from
-- the public keys; this also removes their table privileges (TRUNCATE is not covered by RLS).
REVOKE ALL ON TABLE public.app_state FROM anon, authenticated;
