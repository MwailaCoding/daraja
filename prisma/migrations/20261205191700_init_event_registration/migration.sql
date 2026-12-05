-- Additive initial migration for Daraja Africa Event Registration System
-- Does not drop or alter any unrelated existing tables.

CREATE TABLE IF NOT EXISTS "attendees" (
    "id" UUID NOT NULL,
    "full_name" VARCHAR(120) NOT NULL,
    "phone_number" VARCHAR(32) NOT NULL,
    "normalized_phone" VARCHAR(16) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "normalized_email" VARCHAR(254) NOT NULL,
    "newsletter_consent" BOOLEAN NOT NULL DEFAULT false,
    "newsletter_consent_at" TIMESTAMPTZ(6),
    "photo_consent" BOOLEAN NOT NULL DEFAULT false,
    "photo_consent_at" TIMESTAMPTZ(6),
    "registered_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attendees_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chk_attendees_full_name_nonempty" CHECK (char_length(btrim("full_name")) >= 2),
    CONSTRAINT "chk_attendees_normalized_phone_ke" CHECK ("normalized_phone" ~ '^\+254[17][0-9]{8}$'),
    CONSTRAINT "chk_attendees_normalized_email_lower" CHECK ("normalized_email" = lower(btrim("normalized_email"))),
    CONSTRAINT "chk_attendees_newsletter_consent_ts" CHECK (
        ("newsletter_consent" = false AND "newsletter_consent_at" IS NULL)
        OR ("newsletter_consent" = true AND "newsletter_consent_at" IS NOT NULL)
    ),
    CONSTRAINT "chk_attendees_photo_consent_ts" CHECK (
        ("photo_consent" = false AND "photo_consent_at" IS NULL)
        OR ("photo_consent" = true AND "photo_consent_at" IS NOT NULL)
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS "attendees_normalized_phone_key" ON "attendees"("normalized_phone");
CREATE UNIQUE INDEX IF NOT EXISTS "attendees_normalized_email_key" ON "attendees"("normalized_email");
CREATE INDEX IF NOT EXISTS "idx_attendees_registered_at" ON "attendees"("registered_at");

CREATE TABLE IF NOT EXISTS "rate_limit_entries" (
    "key" VARCHAR(64) NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    "window_start" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "rate_limit_entries_pkey" PRIMARY KEY ("key")
);

CREATE INDEX IF NOT EXISTS "idx_rate_limit_entries_expires_at" ON "rate_limit_entries"("expires_at");
