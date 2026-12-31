-- Give inventory permissions to teams having gear catalog permissions
INSERT INTO "team_permission" ("permission_name", "team_code")
SELECT 'read-inventory', "team_code"
FROM "team_permission"
WHERE "permission_name" = 'read-gear-catalog'
ON CONFLICT DO NOTHING;

INSERT INTO "team_permission" ("permission_name", "team_code")
SELECT 'write-inventory', "team_code"
FROM "team_permission"
WHERE "permission_name" = 'write-gear-catalog'
ON CONFLICT DO NOTHING;

-- Links with teams follow the new name by the cascade
UPDATE "permission"
SET "name" = 'read-logistic-inventory',
    "description" = 'Peut voir le catalogue et l''inventaire du matos'
WHERE "name" = 'read-inventory';

UPDATE "permission"
SET "name" = 'write-logistic-inventory',
    "description" = 'Peut éditer le catalogue et l''inventaire du matos'
WHERE "name" = 'write-inventory';

-- Links with teams are removed by the cascade
DELETE FROM "permission"
WHERE "name" IN ('read-gear-catalog', 'write-gear-catalog');

-- Move the removed catalog page to the inventory page in favorites
UPDATE "preference"
SET "favorite_pages" = CASE
  WHEN '/logistic/inventory' = ANY("favorite_pages")
    THEN array_remove("favorite_pages", '/logistic/catalog')
  ELSE array_replace("favorite_pages", '/logistic/catalog', '/logistic/inventory')
END
WHERE '/logistic/catalog' = ANY("favorite_pages");
