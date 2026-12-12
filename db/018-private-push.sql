CREATE TABLE IF NOT EXISTS private_push_keys (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  public_key text NOT NULL,
  private_key text NOT NULL
);

CREATE TABLE IF NOT EXISTS private_push_subscriptions (
  endpoint text PRIMARY KEY,
  session_hash text NOT NULL REFERENCES auth_sessions(hash) ON DELETE CASCADE,
  auth_generation text NOT NULL,
  keys jsonb NOT NULL,
  lang text NOT NULL CHECK (lang IN ('he','en')),
  expires timestamptz,
  registration uuid NOT NULL
);
CREATE INDEX IF NOT EXISTS private_push_session ON private_push_subscriptions(session_hash);
