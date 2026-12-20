-- TokenTrim Initial Database Schema
-- Enforces strict separation between public sanitized reports and private lead records.
-- Includes atomic PostgreSQL RPC functions for persistent rate limiting and daily LLM spend caps.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Public shareable reports (sanitized, zero PII)
CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pricing_catalog_version text NOT NULL,
  sanitized_workloads jsonb NOT NULL,
  calculated_results jsonb NOT NULL,
  assumptions jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reports_created_at
  ON public.reports (created_at DESC);

-- 2. Private lead capture (strictly separated from public report endpoints)
CREATE TABLE IF NOT EXISTS public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  email text NOT NULL,
  company_name text,
  role text,
  monthly_spend_band text CHECK (
    monthly_spend_band IS NULL OR monthly_spend_band IN (
      'under_100',
      '100_to_1000',
      '1000_to_5000',
      '5000_to_25000',
      'over_25000'
    )
  ),
  marketing_consent boolean NOT NULL DEFAULT false,
  email_sent boolean NOT NULL DEFAULT false,
  email_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_leads_report_email UNIQUE (report_id, email)
);

CREATE INDEX IF NOT EXISTS idx_leads_email ON public.leads (email);
CREATE INDEX IF NOT EXISTS idx_leads_report_id ON public.leads (report_id);

-- 3. Price-drop notification opt-ins
CREATE TABLE IF NOT EXISTS public.price_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  report_id uuid REFERENCES public.reports(id) ON DELETE SET NULL,
  watched_models jsonb NOT NULL,
  consent boolean NOT NULL DEFAULT true CHECK (consent = true),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_price_alerts_email ON public.price_alerts (email);

-- 4. Persistent per-IP (HMAC-hashed) rate limiting
CREATE TABLE IF NOT EXISTS public.rate_limits (
  rate_key text NOT NULL,
  window_start timestamptz NOT NULL,
  request_count integer NOT NULL DEFAULT 1 CHECK (request_count >= 0),
  PRIMARY KEY (rate_key, window_start)
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_window_start
  ON public.rate_limits (window_start);

-- 5. Persistent atomic daily LLM budget accounting (UTC calendar day)
CREATE TABLE IF NOT EXISTS public.daily_llm_usage (
  usage_date date PRIMARY KEY,
  reserved_usd numeric(10, 6) NOT NULL DEFAULT 0 CHECK (reserved_usd >= 0),
  actual_usd numeric(10, 6) NOT NULL DEFAULT 0 CHECK (actual_usd >= 0),
  request_count integer NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable Row Level Security on all tables.
-- No anonymous policies are granted; server-side route handlers access data
-- strictly via SUPABASE_SERVICE_ROLE_KEY.
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_llm_usage ENABLE ROW LEVEL SECURITY;

-- Atomic fixed-window rate limiter RPC
CREATE OR REPLACE FUNCTION public.check_and_increment_rate_limit(
  p_key text,
  p_window_seconds integer,
  p_max_requests integer
)
RETURNS TABLE (allowed boolean, current_count integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_epoch bigint;
  v_window_start timestamptz;
  v_count integer;
BEGIN
  v_epoch := floor(extract(epoch from now()) / p_window_seconds)::bigint * p_window_seconds;
  v_window_start := to_timestamp(v_epoch);

  INSERT INTO public.rate_limits (rate_key, window_start, request_count)
  VALUES (p_key, v_window_start, 1)
  ON CONFLICT (rate_key, window_start)
  DO UPDATE SET request_count = public.rate_limits.request_count + 1
  RETURNING public.rate_limits.request_count INTO v_count;

  -- Opportunistic cleanup of expired windows (> 1 day old)
  DELETE FROM public.rate_limits
  WHERE window_start < now() - interval '1 day';

  RETURN QUERY SELECT (v_count <= p_max_requests), v_count;
END;
$$;

-- Atomic daily LLM budget reservation RPC (prevents concurrent overspend)
CREATE OR REPLACE FUNCTION public.reserve_llm_budget(
  p_usage_date date,
  p_estimated_cost_usd numeric,
  p_daily_limit_usd numeric
)
RETURNS TABLE (allowed boolean, reserved_total_usd numeric)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reserved numeric;
BEGIN
  -- Ensure row exists
  INSERT INTO public.daily_llm_usage (usage_date, reserved_usd, actual_usd, request_count)
  VALUES (p_usage_date, 0, 0, 0)
  ON CONFLICT (usage_date) DO NOTHING;

  -- Lock row and attempt conditional atomic increment
  UPDATE public.daily_llm_usage
  SET
    reserved_usd = reserved_usd + p_estimated_cost_usd,
    request_count = request_count + 1,
    updated_at = now()
  WHERE usage_date = p_usage_date
    AND reserved_usd + p_estimated_cost_usd <= p_daily_limit_usd
  RETURNING reserved_usd INTO v_reserved;

  IF FOUND THEN
    RETURN QUERY SELECT true, v_reserved;
  ELSE
    SELECT reserved_usd INTO v_reserved
    FROM public.daily_llm_usage
    WHERE usage_date = p_usage_date;
    RETURN QUERY SELECT false, COALESCE(v_reserved, 0);
  END IF;
END;
$$;

-- Reconcile actual LLM spend after response returns
CREATE OR REPLACE FUNCTION public.reconcile_llm_budget(
  p_usage_date date,
  p_reserved_cost_usd numeric,
  p_actual_cost_usd numeric
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.daily_llm_usage
  SET
    reserved_usd = GREATEST(0, reserved_usd - p_reserved_cost_usd + p_actual_cost_usd),
    actual_usd = actual_usd + p_actual_cost_usd,
    updated_at = now()
  WHERE usage_date = p_usage_date;
END;
$$;
