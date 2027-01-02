-- CreateTable
CREATE TABLE "inventory_storage" (
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "inventory_storage_pkey" PRIMARY KEY ("slug")
);

-- DropIndex
DROP INDEX "inventory_record_gear_id_storage_key";

-- Slugify existing storages like SlugifyService does
ALTER TABLE "inventory_record" ADD COLUMN "storage_slug" TEXT;

UPDATE "inventory_record"
SET "storage_slug" = COALESCE(
  NULLIF(
    regexp_replace(
      regexp_replace(
        replace(
          replace(
            translate(
              lower(normalize(btrim("storage"), NFC)),
              'àâäéèêëîïíôöòûüùúçø',
              'aaaeeeeiiiooouuuuco'
            ),
            'œ', 'oe'
          ),
          'æ', 'ae'
        ),
        '[ ''/?#&]+', '-', 'g'
      ),
      '^-+|-+$', '', 'g'
    ),
    ''
  ),
  'inconnu'
);

-- Keep the most used name of each storage, names without any valid character become 'Inconnu'
INSERT INTO "inventory_storage" ("slug", "name")
SELECT
  "storage_slug",
  CASE
    WHEN "storage_slug" = 'inconnu' THEN 'Inconnu'
    ELSE mode() WITHIN GROUP (ORDER BY btrim("storage"))
  END
FROM "inventory_record"
GROUP BY "storage_slug";

-- Merge records of a gear whose storages were only spelled differently
WITH "duplicate" AS (
  DELETE FROM "inventory_record" AS "record"
  USING (
    SELECT "gear_id", "storage_slug"
    FROM "inventory_record"
    GROUP BY "gear_id", "storage_slug"
    HAVING COUNT(*) > 1
  ) AS "duplicated"
  WHERE "record"."gear_id" = "duplicated"."gear_id"
    AND "record"."storage_slug" = "duplicated"."storage_slug"
  RETURNING "record".*
)
INSERT INTO "inventory_record" ("gear_id", "storage", "storage_slug", "quantity", "comment", "updated_at")
SELECT
  "gear_id",
  MIN("storage"),
  "storage_slug",
  SUM("quantity"),
  string_agg(NULLIF("comment", ''), ' / '),
  MAX("updated_at")
FROM "duplicate"
GROUP BY "gear_id", "storage_slug";

-- AlterTable
ALTER TABLE "inventory_record" DROP COLUMN "storage",
ALTER COLUMN "storage_slug" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "inventory_record_gear_id_storage_slug_key" ON "inventory_record"("gear_id", "storage_slug");

-- AddForeignKey
ALTER TABLE "inventory_record" ADD CONSTRAINT "inventory_record_storage_slug_fkey" FOREIGN KEY ("storage_slug") REFERENCES "inventory_storage"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;
