BEGIN;

GRANT USAGE ON SCHEMA public TO service_role;

GRANT SELECT, INSERT
ON public.reports
TO service_role;

GRANT SELECT, INSERT, UPDATE
ON public.leads
TO service_role;

GRANT SELECT, INSERT
ON public.price_alerts
TO service_role;

COMMIT;

NOTIFY pgrst, 'reload schema';