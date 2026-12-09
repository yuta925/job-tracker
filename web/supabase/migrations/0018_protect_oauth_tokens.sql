BEGIN;

REVOKE ALL ON TABLE public.google_calendar_tokens, public.gmail_connections
  FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.google_calendar_tokens, public.gmail_connections TO service_role;

DROP POLICY "google_calendar_tokens: select own" ON public.google_calendar_tokens;
DROP POLICY "google_calendar_tokens: insert own" ON public.google_calendar_tokens;
DROP POLICY "google_calendar_tokens: update own" ON public.google_calendar_tokens;
DROP POLICY "google_calendar_tokens: delete own" ON public.google_calendar_tokens;
DROP POLICY "gmail_connections: select own" ON public.gmail_connections;
DROP POLICY "gmail_connections: insert own" ON public.gmail_connections;
DROP POLICY "gmail_connections: update own" ON public.gmail_connections;
DROP POLICY "gmail_connections: delete own" ON public.gmail_connections;

ALTER TABLE public.google_calendar_tokens
  ADD COLUMN encrypted BOOLEAN NOT NULL DEFAULT false;

-- Existing rows are backfilled by npm run migrate:calendar-tokens.
-- Enforce encryption on all new and updated rows immediately.
ALTER TABLE public.google_calendar_tokens
  ADD CONSTRAINT google_calendar_tokens_encrypted
  CHECK (
    encrypted AND access_token LIKE 'v1.%' AND refresh_token LIKE 'v1.%'
  ) NOT VALID;

COMMIT;
