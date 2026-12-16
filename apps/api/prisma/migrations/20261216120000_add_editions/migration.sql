-- Editions: one row per festival edition, the latest one is the current edition
CREATE TABLE "edition" (
    "id" INTEGER NOT NULL,
    "name" VARCHAR(30),
    "is_read_only" BOOLEAN NOT NULL DEFAULT false,
    "is_hidden" BOOLEAN NOT NULL DEFAULT false,
    "event_start" TIMESTAMP(3),
    "orga_week_start" TIMESTAMP(3),
    "logo" TEXT,

    CONSTRAINT "edition_pkey" PRIMARY KEY ("id")
);

-- The API sets app.edition for each query (see prisma.service.ts).
-- Without it (migrations, seed, scripts), nothing is filtered and writes go to the latest edition.
CREATE FUNCTION requested_edition_id() RETURNS INTEGER LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('app.edition', true), '')::INTEGER
$$;

CREATE FUNCTION latest_edition_id() RETURNS INTEGER LANGUAGE sql STABLE AS $$
  SELECT max(id) FROM edition
$$;

CREATE FUNCTION current_edition_id() RETURNS INTEGER LANGUAGE sql STABLE AS $$
  SELECT COALESCE(requested_edition_id(), latest_edition_id())
$$;

CREATE FUNCTION is_requested_edition(edition INTEGER) RETURNS BOOLEAN LANGUAGE sql STABLE AS $$
  SELECT requested_edition_id() IS NULL OR edition = requested_edition_id()
$$;

-- Past editions known through membership applications and contributions
INSERT INTO "edition" ("id", "is_read_only")
SELECT DISTINCT "edition", true
FROM (
  SELECT "edition" FROM "membership_application"
  UNION
  SELECT "edition" FROM "contribution"
) AS "known_editions";

-- Current edition (it used to be computed from the date: 49th started on 2023-09-01)
INSERT INTO "edition" ("id", "is_read_only", "event_start", "orga_week_start")
VALUES (
  49 + EXTRACT(YEAR FROM age(CURRENT_DATE, DATE '2023-09-01'))::INTEGER,
  false,
  (SELECT ("value"->>'start')::TIMESTAMPTZ AT TIME ZONE 'UTC' FROM "configuration" WHERE "key" = 'eventDate'),
  (SELECT ("value"->>'start')::TIMESTAMPTZ AT TIME ZONE 'UTC' FROM "configuration" WHERE "key" = 'orgaWeekDate')
)
ON CONFLICT ("id") DO UPDATE SET
  "is_read_only" = false,
  "event_start" = EXCLUDED."event_start",
  "orga_week_start" = EXCLUDED."orga_week_start";

DELETE FROM "configuration" WHERE "key" IN ('eventDate', 'orgaWeekDate');

-- Volunteer charter and EULA are signed again for each edition
ALTER TABLE "user" ADD COLUMN "eula_approved_edition" INTEGER,
ADD COLUMN "volunteer_charter_signed_edition" INTEGER;

UPDATE "user" SET
  "eula_approved_edition" = CASE WHEN "has_approved_eula" THEN latest_edition_id() END,
  "volunteer_charter_signed_edition" = CASE WHEN "has_signed_volunteer_charter" THEN latest_edition_id() END;

ALTER TABLE "user" DROP COLUMN "has_approved_eula",
DROP COLUMN "has_signed_volunteer_charter";

-- AlterTable
ALTER TABLE "user_team" DROP CONSTRAINT "user_team_pkey",
ADD COLUMN     "edition_id" INTEGER NOT NULL DEFAULT current_edition_id(),
ADD CONSTRAINT "user_team_pkey" PRIMARY KEY ("user_id", "team_code", "edition_id");

-- AlterTable
ALTER TABLE "team_permission" DROP CONSTRAINT "team_permission_pkey",
ADD COLUMN     "edition_id" INTEGER NOT NULL DEFAULT current_edition_id(),
ADD CONSTRAINT "team_permission_pkey" PRIMARY KEY ("permission_name", "team_code", "edition_id");

-- AlterTable
ALTER TABLE "transaction" ADD COLUMN     "edition_id" INTEGER NOT NULL DEFAULT current_edition_id();

-- AlterTable
ALTER TABLE "charisma_event_participation" ADD COLUMN     "edition_id" INTEGER NOT NULL DEFAULT current_edition_id();

-- AlterTable
ALTER TABLE "signa_location" ADD COLUMN     "edition_id" INTEGER NOT NULL DEFAULT current_edition_id();

-- AlterTable
ALTER TABLE "catalog_category" ADD COLUMN     "edition_id" INTEGER NOT NULL DEFAULT current_edition_id();

-- AlterTable
ALTER TABLE "catalog_gear" ADD COLUMN     "edition_id" INTEGER NOT NULL DEFAULT current_edition_id();

-- AlterTable
ALTER TABLE "charisma_period" ADD COLUMN     "edition_id" INTEGER NOT NULL DEFAULT current_edition_id();

-- AlterTable
ALTER TABLE "volunteer_availability" ADD COLUMN     "edition_id" INTEGER NOT NULL DEFAULT current_edition_id();

-- AlterTable
ALTER TABLE "catalog_signage" ADD COLUMN     "edition_id" INTEGER NOT NULL DEFAULT current_edition_id();

-- Archived slugs get an @<edition> suffix
ALTER TABLE "catalog_signage" ALTER COLUMN "slug" SET DATA TYPE VARCHAR(50);

-- AlterTable
ALTER TABLE "barrel" ADD COLUMN     "edition_id" INTEGER NOT NULL DEFAULT current_edition_id();

-- AlterTable
ALTER TABLE "festival_activity" ADD COLUMN     "edition_id" INTEGER NOT NULL DEFAULT current_edition_id();

-- AlterTable
ALTER TABLE "festival_task" ADD COLUMN     "edition_id" INTEGER NOT NULL DEFAULT current_edition_id();

-- AlterTable
ALTER TABLE "shared_meal" ADD COLUMN     "edition_id" INTEGER NOT NULL DEFAULT current_edition_id();

-- AlterTable
ALTER TABLE "borrow" ADD COLUMN     "edition_id" INTEGER NOT NULL DEFAULT current_edition_id();

-- AlterTable
ALTER TABLE "break_period" ADD COLUMN     "edition_id" INTEGER NOT NULL DEFAULT current_edition_id();

-- CreateIndex
CREATE INDEX "user_team_edition_id_idx" ON "user_team"("edition_id");

-- CreateIndex
CREATE INDEX "team_permission_edition_id_idx" ON "team_permission"("edition_id");

-- CreateIndex
CREATE INDEX "transaction_edition_id_idx" ON "transaction"("edition_id");

-- CreateIndex
CREATE INDEX "charisma_event_participation_edition_id_idx" ON "charisma_event_participation"("edition_id");

-- CreateIndex
CREATE INDEX "signa_location_edition_id_idx" ON "signa_location"("edition_id");

-- CreateIndex
CREATE INDEX "catalog_category_edition_id_idx" ON "catalog_category"("edition_id");

-- CreateIndex
CREATE INDEX "catalog_gear_edition_id_idx" ON "catalog_gear"("edition_id");

-- CreateIndex
CREATE INDEX "charisma_period_edition_id_idx" ON "charisma_period"("edition_id");

-- CreateIndex
CREATE INDEX "volunteer_availability_edition_id_idx" ON "volunteer_availability"("edition_id");

-- CreateIndex
CREATE INDEX "catalog_signage_edition_id_idx" ON "catalog_signage"("edition_id");

-- CreateIndex
CREATE INDEX "barrel_edition_id_idx" ON "barrel"("edition_id");

-- CreateIndex
CREATE INDEX "festival_activity_edition_id_idx" ON "festival_activity"("edition_id");

-- CreateIndex
CREATE INDEX "festival_task_edition_id_idx" ON "festival_task"("edition_id");

-- CreateIndex
CREATE INDEX "shared_meal_edition_id_idx" ON "shared_meal"("edition_id");

-- CreateIndex
CREATE INDEX "borrow_edition_id_idx" ON "borrow"("edition_id");

-- CreateIndex
CREATE INDEX "break_period_edition_id_idx" ON "break_period"("edition_id");

-- AddForeignKey
ALTER TABLE "user_team" ADD CONSTRAINT "user_team_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "edition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "membership_application" ADD CONSTRAINT "membership_application_edition_fkey" FOREIGN KEY ("edition") REFERENCES "edition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "team_permission" ADD CONSTRAINT "team_permission_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "edition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction" ADD CONSTRAINT "transaction_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "edition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contribution" ADD CONSTRAINT "contribution_edition_fkey" FOREIGN KEY ("edition") REFERENCES "edition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "charisma_event_participation" ADD CONSTRAINT "charisma_event_participation_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "edition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "signa_location" ADD CONSTRAINT "signa_location_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "edition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_category" ADD CONSTRAINT "catalog_category_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "edition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_gear" ADD CONSTRAINT "catalog_gear_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "edition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "charisma_period" ADD CONSTRAINT "charisma_period_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "edition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "volunteer_availability" ADD CONSTRAINT "volunteer_availability_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "edition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_signage" ADD CONSTRAINT "catalog_signage_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "edition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "barrel" ADD CONSTRAINT "barrel_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "edition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "festival_activity" ADD CONSTRAINT "festival_activity_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "edition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "festival_task" ADD CONSTRAINT "festival_task_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "edition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shared_meal" ADD CONSTRAINT "shared_meal_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "edition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "borrow" ADD CONSTRAINT "borrow_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "edition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "break_period" ADD CONSTRAINT "break_period_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "edition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Row level security: the API runs its queries as overbookd_app, restricted to the requested edition
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'overbookd_app') THEN
    CREATE ROLE overbookd_app NOLOGIN;
  END IF;
END
$$;
GRANT overbookd_app TO CURRENT_USER;
GRANT USAGE ON SCHEMA public TO overbookd_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO overbookd_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO overbookd_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO overbookd_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO overbookd_app;

DO $$
DECLARE
  edition_table TEXT;
BEGIN
  FOREACH edition_table IN ARRAY ARRAY[
    'festival_activity', 'festival_task', 'charisma_period', 'charisma_event_participation',
    'volunteer_availability', 'break_period', 'borrow', 'catalog_gear', 'catalog_category',
    'catalog_signage', 'barrel', 'signa_location', 'shared_meal', 'user_team', 'team_permission'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', edition_table);
    EXECUTE format(
      'CREATE POLICY edition_isolation ON %I USING (is_requested_edition(edition_id)) WITH CHECK (is_requested_edition(edition_id))',
      edition_table
    );
  END LOOP;
END
$$;

ALTER TABLE "membership_application" ENABLE ROW LEVEL SECURITY;
CREATE POLICY edition_isolation ON "membership_application"
  USING (is_requested_edition("edition")) WITH CHECK (is_requested_edition("edition"));

ALTER TABLE "contribution" ENABLE ROW LEVEL SECURITY;
CREATE POLICY edition_isolation ON "contribution"
  USING (is_requested_edition("edition")) WITH CHECK (is_requested_edition("edition"));

-- Transactions of a past edition can never change: balances were carried over to the next one
ALTER TABLE "transaction" ENABLE ROW LEVEL SECURITY;
CREATE POLICY edition_isolation_read ON "transaction" FOR SELECT
  USING (is_requested_edition(edition_id));
CREATE POLICY edition_isolation_insert ON "transaction" FOR INSERT
  WITH CHECK (is_requested_edition(edition_id) AND edition_id = latest_edition_id());
CREATE POLICY edition_isolation_update ON "transaction" FOR UPDATE
  USING (is_requested_edition(edition_id) AND edition_id = latest_edition_id())
  WITH CHECK (is_requested_edition(edition_id) AND edition_id = latest_edition_id());
CREATE POLICY edition_isolation_delete ON "transaction" FOR DELETE
  USING (is_requested_edition(edition_id) AND edition_id = latest_edition_id());

-- Child tables follow the edition of their parent
DO $$
DECLARE
  child RECORD;
BEGIN
  FOR child IN SELECT * FROM (VALUES
    ('festival_activity_time_window_general', 'fa_id', 'festival_activity'),
    ('festival_activity_time_window_inquiry', 'fa_id', 'festival_activity'),
    ('contractor', 'fa_id', 'festival_activity'),
    ('festival_activity_signage', 'fa_id', 'festival_activity'),
    ('festival_activity_electricity_supply', 'festival_supply_id', 'festival_activity'),
    ('festival_activity_inquiry_request', 'fa_id', 'festival_activity'),
    ('festival_activity_review', 'fa_id', 'festival_activity'),
    ('festival_activity_history', 'fa_id', 'festival_activity'),
    ('festival_activity_feedback', 'fa_id', 'festival_activity'),
    ('festival_task_contact', 'festival_task_id', 'festival_task'),
    ('festival_task_in_charge_volunteer', 'festival_task_id', 'festival_task'),
    ('festival_task_mobilization', 'ft_id', 'festival_task'),
    ('festival_task_mobilization_volunteer', 'mobilization_ft_id', 'festival_task'),
    ('festival_task_mobilization_team', 'mobilization_ft_id', 'festival_task'),
    ('assignment', 'festival_task_id', 'festival_task'),
    ('assignee', 'festival_task_id', 'festival_task'),
    ('festival_task_inquiry_request', 'ft_id', 'festival_task'),
    ('festival_task_history', 'ft_id', 'festival_task'),
    ('festival_task_feedback', 'ft_id', 'festival_task'),
    ('festival_task_review', 'ft_id', 'festival_task'),
    ('shotgun', 'meal_id', 'shared_meal'),
    ('borrow_gear_request', 'borrow_id', 'borrow'),
    ('inventory_record', 'gear_id', 'catalog_gear')
  ) AS children(child_table, parent_column, parent_table) LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', child.child_table);
    EXECUTE format(
      'CREATE POLICY edition_isolation ON %1$I USING (EXISTS (SELECT 1 FROM %3$I parent WHERE parent.id = %1$I.%2$I)) WITH CHECK (EXISTS (SELECT 1 FROM %3$I parent WHERE parent.id = %1$I.%2$I))',
      child.child_table, child.parent_column, child.parent_table
    );
  END LOOP;
END
$$;
