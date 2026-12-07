-- TRUCKVENTURE · durable app state for the Next.js app
-- The app keeps its whole state as one JSONB document. Each write is a compare-and-swap on
-- `version`, which keeps anti-double-booking correct across serverless instances.
-- Only the service role key (server side) can touch it: RLS is on with no policies.

CREATE TABLE IF NOT EXISTS public.app_state (
  id INT PRIMARY KEY CHECK (id = 1),
  state JSONB NOT NULL,
  version BIGINT NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.app_state ENABLE ROW LEVEL SECURITY;

-- Private bucket for manual-transfer receipts (staff open them through short-lived signed links)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'payment-proofs',
  'payment-proofs',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;
