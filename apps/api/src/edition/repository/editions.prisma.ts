import type { Edition, Editions, TeamCarryOver } from "@overbookd/edition";
import { LAST_EDITION_FESTIVAL_EVENT_STATS_KEY } from "@overbookd/configuration";
import {
  READY_TO_ASSIGN,
  VALIDATED,
} from "@overbookd/festival-event-constants";
import { Prisma } from "../../generated/prisma/client";
import { PrismaService } from "../../prisma.service";
import { EditionContext } from "../edition.context";
import { ARCHIVED_ID_OFFSET } from "../edition-numbering";

const SELECT_EDITION = {
  id: true,
  name: true,
  isReadOnly: true,
  isHidden: true,
  eventStart: true,
  orgaWeekStart: true,
};

export class PrismaEditions implements Editions {
  constructor(private readonly prisma: PrismaService) {}

  all(): Promise<Edition[]> {
    return this.prisma.edition.findMany({
      select: SELECT_EDITION,
      orderBy: { id: "desc" },
    });
  }

  latest(): Promise<Edition> {
    return this.prisma.edition.findFirstOrThrow({
      select: SELECT_EDITION,
      orderBy: { id: "desc" },
    });
  }

  async find(id: Edition["id"]): Promise<Edition | undefined> {
    const edition = await this.prisma.edition.findUnique({
      where: { id },
      select: SELECT_EDITION,
    });
    return edition ?? undefined;
  }

  save({ id, ...edition }: Edition): Promise<Edition> {
    return this.prisma.edition.update({
      where: { id },
      data: edition,
      select: SELECT_EDITION,
    });
  }

  async startAfter(
    previous: Edition,
    next: Edition,
    teamsCarriedOver: TeamCarryOver[],
  ): Promise<Edition> {
    const rollover = new Rollover(this.prisma, previous.id, next.id);
    // Raw SQL in one batch transaction, lifted from the edition scope of PrismaService
    await EditionContext.runAcrossEditions(() =>
      this.prisma.$transaction([
        this.prisma
          .$executeRaw`INSERT INTO edition (id, name, is_read_only, is_hidden, event_start, orga_week_start)
        VALUES (${next.id}, ${next.name}, ${next.isReadOnly}, ${next.isHidden}, ${next.eventStart}, ${next.orgaWeekStart})`,
        this.prisma
          .$executeRaw`UPDATE edition SET is_read_only = ${previous.isReadOnly} WHERE id = ${previous.id}`,
        ...rollover.archive(),
        ...rollover.copyCatalog(),
        ...rollover.carryOverTeams(teamsCarriedOver),
        rollover.carryOverBalances(),
        rollover.saveFestivalStats(),
      ]),
    );
    return next;
  }
}

class Rollover {
  private readonly offset: number;
  private readonly suffix: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly previous: number,
    private readonly next: number,
  ) {
    this.offset = previous * ARCHIVED_ID_OFFSET;
    this.suffix = `@${previous}`;
  }

  archive() {
    const { prisma, previous, next, offset, suffix } = this;
    return [
      // their refund transactions can only be created in the latest edition
      prisma.$executeRaw`UPDATE shared_meal SET edition_id = ${next} WHERE edition_id = ${previous} AND amount IS NULL`,

      prisma.$executeRaw`UPDATE festival_activity SET id = id + ${offset} WHERE edition_id = ${previous}`,
      prisma.$executeRaw`UPDATE festival_task SET id = id + ${offset} WHERE edition_id = ${previous}`,
      prisma.$executeRaw`UPDATE borrow SET id = id + ${offset} WHERE edition_id = ${previous}`,

      prisma.$executeRaw`UPDATE catalog_category SET path = path || ${suffix} WHERE edition_id = ${previous}`,
      prisma.$executeRaw`UPDATE catalog_gear SET slug = slug || ${suffix} WHERE edition_id = ${previous}`,
      prisma.$executeRaw`UPDATE catalog_signage SET slug = slug || ${suffix} WHERE edition_id = ${previous}`,
      prisma.$executeRaw`UPDATE barrel SET slug = slug || ${suffix} WHERE edition_id = ${previous}`,
    ];
  }

  copyCatalog() {
    const { prisma, previous, next, suffix } = this;
    return [
      prisma.$executeRaw`INSERT INTO catalog_category (name, path, owner_code, edition_id)
      SELECT name, left(path, -length(${suffix})), owner_code, ${next}::int
      FROM catalog_category WHERE edition_id = ${previous}`,
      prisma.$executeRaw`UPDATE catalog_category category SET parent = new_parent.id
      FROM catalog_category archived
      JOIN catalog_category archived_parent ON archived_parent.id = archived.parent
      JOIN catalog_category new_parent ON new_parent.edition_id = ${next}::int
        AND new_parent.path || ${suffix} = archived_parent.path
      WHERE category.edition_id = ${next}::int
        AND archived.edition_id = ${previous}
        AND archived.path = category.path || ${suffix}`,
      prisma.$executeRaw`INSERT INTO catalog_gear (name, slug, category_id, is_ponctual_usage, is_consumable, edition_id)
      SELECT gear.name, left(gear.slug, -length(${suffix})), new_category.id, gear.is_ponctual_usage, gear.is_consumable, ${next}::int
      FROM catalog_gear gear
      LEFT JOIN catalog_category archived_category ON archived_category.id = gear.category_id
      LEFT JOIN catalog_category new_category ON new_category.edition_id = ${next}::int
        AND new_category.path || ${suffix} = archived_category.path
      WHERE gear.edition_id = ${previous}`,
      prisma.$executeRaw`INSERT INTO inventory_record (gear_id, storage, quantity, comment)
      SELECT new_gear.id, record.storage, record.quantity, record.comment
      FROM inventory_record record
      JOIN catalog_gear archived_gear ON archived_gear.id = record.gear_id
      JOIN catalog_gear new_gear ON new_gear.edition_id = ${next}::int
        AND new_gear.slug || ${suffix} = archived_gear.slug
      WHERE archived_gear.edition_id = ${previous}`,
      prisma.$executeRaw`INSERT INTO catalog_signage (name, slug, type, image, edition_id)
      SELECT name, left(slug, -length(${suffix})), type, image, ${next}::int
      FROM catalog_signage WHERE edition_id = ${previous}`,
      prisma.$executeRaw`INSERT INTO barrel (slug, drink, price, opened_on, edition_id)
      SELECT left(slug, -length(${suffix})), drink, price, opened_on, ${next}::int
      FROM barrel WHERE edition_id = ${previous}`,
      prisma.$executeRaw`INSERT INTO signa_location (name, geo_location, edition_id)
      SELECT name, geo_location, ${next}::int
      FROM signa_location WHERE edition_id = ${previous}`,
    ];
  }

  carryOverTeams(teamsCarriedOver: TeamCarryOver[]) {
    const { prisma, previous, next } = this;
    return [
      prisma.$executeRaw`INSERT INTO team_permission (permission_name, team_code, edition_id)
      SELECT permission_name, team_code, ${next}::int
      FROM team_permission WHERE edition_id = ${previous}`,
      ...teamsCarriedOver.map(
        ({
          from,
          to,
        }) => prisma.$executeRaw`INSERT INTO user_team (user_id, team_code, edition_id)
        SELECT DISTINCT user_id, ${to}, ${next}::int
        FROM user_team WHERE edition_id = ${previous} AND team_code = ANY(${from})
        ON CONFLICT DO NOTHING`,
      ),
    ];
  }

  carryOverBalances() {
    const { prisma, previous, next } = this;
    return prisma.$executeRaw`WITH balances AS (
      SELECT "user".id AS user_id,
        COALESCE((SELECT sum(amount) FROM transaction WHERE "to" = "user".id AND edition_id = ${previous} AND NOT is_deleted), 0)
        - COALESCE((SELECT sum(amount) FROM transaction WHERE "from" = "user".id AND edition_id = ${previous} AND NOT is_deleted), 0) AS balance
      FROM "user"
    )
    INSERT INTO transaction (type, "to", "from", amount, context, edition_id)
    SELECT 'INITIALIZATION',
      CASE WHEN balance > 0 THEN user_id END,
      CASE WHEN balance < 0 THEN user_id END,
      abs(balance),
      ${`Report de la ${previous}e édition`},
      ${next}::int
    FROM balances WHERE balance <> 0`;
  }

  saveFestivalStats() {
    const { prisma, previous } = this;
    return prisma.$executeRaw`INSERT INTO configuration (key, value)
    SELECT ${LAST_EDITION_FESTIVAL_EVENT_STATS_KEY}, jsonb_build_object(
      'activities', ${validatedByTeam("festival_activity", previous)},
      'tasks', ${validatedByTeam("festival_task", previous)}
    )
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`;
  }
}

const VALIDATED_STATUSES = [VALIDATED, READY_TO_ASSIGN];

function validatedByTeam(table: string, edition: number) {
  return Prisma.sql`(SELECT COALESCE(jsonb_agg(jsonb_build_object('code', team_code, 'count', count)), '[]'::jsonb)
    FROM (
      SELECT team_code, count(*)::int AS count FROM ${Prisma.raw(table)}
      WHERE edition_id = ${edition} AND NOT is_deleted AND team_code IS NOT NULL
        AND status::text = ANY(${VALIDATED_STATUSES})
      GROUP BY team_code
    ) validated)`;
}
