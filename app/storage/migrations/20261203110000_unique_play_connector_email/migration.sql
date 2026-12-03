-- Stored emails must be lowercase before the unique index, so exact lookups hit it.
UPDATE "play_connector" SET "email" = lower(trim("email"));

-- A case-only difference, or a race, can leave two rows for one email. Keep the newest.
DELETE FROM "play_connector" AS older
USING "play_connector" AS newer
WHERE older."email" = newer."email"
  AND (
    older."updatedAt" < newer."updatedAt"
    OR (older."updatedAt" = newer."updatedAt" AND older."id" < newer."id")
  );

DROP INDEX "play_connector_email_idx";

CREATE UNIQUE INDEX "play_connector_email_key" ON "play_connector"("email");
