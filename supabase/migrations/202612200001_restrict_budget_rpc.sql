-- Apply AFTER 202612190001_initial_schema.sql. Does not reset existing usage.
BEGIN;
REVOKE EXECUTE ON FUNCTION public.check_and_increment_rate_limit(text, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.reserve_llm_budget(date, numeric, numeric) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.reconcile_llm_budget(date, numeric, numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_and_increment_rate_limit(text, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.reserve_llm_budget(date, numeric, numeric) TO service_role;
GRANT EXECUTE ON FUNCTION public.reconcile_llm_budget(date, numeric, numeric) TO service_role;
COMMIT;
