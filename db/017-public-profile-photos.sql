CREATE TABLE IF NOT EXISTS public_profile_photos (
  public_user_id uuid PRIMARY KEY REFERENCES public_users(id) ON DELETE CASCADE,
  version uuid NOT NULL,
  content_type text NOT NULL CHECK (content_type IN ('image/jpeg', 'image/png')),
  image_bytes bytea NOT NULL CHECK (octet_length(image_bytes) BETWEEN 1 AND 524288),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 250)
);
