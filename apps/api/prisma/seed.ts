import {
  Configuration,
  EVENT_DATE_KEY,
  FestivalEventStatsConfigValue,
  LAST_EDITION_FESTIVAL_EVENT_STATS_KEY,
  ORGA_WEEK_DATE_KEY,
  REGISTRATION_FORM_KEY,
  RegistrationFormConfigValue,
  USEFUL_LINKS_KEY,
  UsefulLinksConfigValue,
} from "@overbookd/configuration";
import {
  defaultStaffCommitmentPresentation,
  defaultVolunteerCommitmentPresentation,
} from "@overbookd/registration";
import { SlugifyService } from "@overbookd/slugify";
import { Team } from "@overbookd/team";
import { CULTURE, HUMAIN, LOG_MATOS } from "@overbookd/team-code";
import { Duration, IProvidePeriod, OverDate } from "@overbookd/time";
import { createEach } from "../src/common/query/create-each";
import { createDatabase, JsonValue } from "../src/orm";
import { categoriesAndGears } from "./seeders/gears";
import { permissions } from "./seeders/permissions";
import { defaultGeoLocation, signaLocations } from "./seeders/signa-locations";
import { signages } from "./seeders/signages";
import { teams } from "./seeders/teams";
import { userTeamTuples } from "./seeders/users";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL is not defined");
}
const database = createDatabase(url);
const orm = database.orm.public;

type CharismaPeriod = IProvidePeriod & { name: string; charisma: number };

async function insertOrUpdateCategory(
  name: string,
  teams: Team[],
  parent?: { id: number; path: string; ownerCode: string | null },
) {
  const parentId = parent?.id;
  const path = parent
    ? `${parent.path}->${SlugifyService.apply(name)}`
    : SlugifyService.apply(name);
  const owner = parent
    ? { code: parent.ownerCode }
    : teams.find((team) => team.code === name.toLocaleLowerCase());
  const ownerPart = owner ? { ownerCode: owner.code } : {};
  const category = { name, path, parent: parentId, ...ownerPart };
  return orm.CatalogCategory.upsert({
    create: category,
    update: category,
    conflictOn: ["path"],
  });
}

function insertOrUpdateGear(name: string, categoryId: number) {
  const slug = SlugifyService.apply(name);
  const gear = { name, slug, categoryId };
  return orm.CatalogGear.upsert({
    create: gear,
    update: gear,
    conflictOn: ["slug"],
  });
}

function insertOrUpdateUser(name: string, teams: { teamCode: string }[]) {
  const email = `${name}@24h.me`;
  const userName = { firstName: name, lastName: name };

  return database.transaction(async ({ orm: { public: orm } }) => {
    const updatedUser = await orm.User.where({ email }).updateFirst(userName);
    if (updatedUser) return updatedUser;

    return orm.User.create({
      ...userName,
      email,
      nickname: null,
      birthDate: new Date(1990, 1, 1),
      phoneNumber: "+33612345678",
      teams: (userTeams) => createEach(userTeams, teams),
    });
  });
}

function insertOrUpdatePermission({
  teams,
  ...permission
}: (typeof permissions)[number]) {
  return database.transaction(async ({ orm: { public: orm } }) => {
    const savedPermission = await orm.Permission.upsert({
      create: permission,
      update: permission,
      conflictOn: ["name"],
    });
    await orm.TeamPermission.createAndCount(
      teams.map((teamCode) => ({
        teamCode,
        permissionName: savedPermission.name,
      })),
    );
    return savedPermission;
  });
}

function insertOrUpdateConfiguration({ key, value }: Configuration) {
  const configuration = { key, value: value as JsonValue };
  return orm.Configuration.upsert({
    create: configuration,
    update: configuration,
  });
}

async function main() {
  await Promise.all(
    teams.map((team) =>
      orm.Team.upsert({
        create: team,
        update: team,
        conflictOn: ["name"],
      }),
    ),
  );
  const databaseTeams = await orm.Team.all();

  console.log(`\n${databaseTeams.length} teams inserted 👥`);

  console.log("\nCreating users 👤");

  const savedUsers = await Promise.all(
    userTeamTuples.map(async (userTeam) => {
      const [user, teamNames] = userTeam;

      const teams = databaseTeams
        .filter((team) => teamNames.split(",").includes(team.code))
        .map((team) => ({ teamCode: team.code }));

      await insertOrUpdateUser(user, teams);

      console.log(
        "------------------------------------------------------------",
      );
      console.log(`User ${user} added with teams ${teamNames.split(",")}`);
    }),
  );

  console.log("------------------------------------------------------------");
  console.log(`${savedUsers.length} users inserted 👤`);

  console.log("\nCreating gears and categories 🛠️");

  await Promise.all(
    categoriesAndGears.map(async ({ name, gears, categories }) => {
      console.log(`🏷️ Inserting ${name}`);
      const {
        id: categoryId,
        path: categoryPath,
        ownerCode,
      } = await insertOrUpdateCategory(name, databaseTeams);
      const gearsInsert = gears
        ? gears?.map((name) => {
            console.log(`🔨 Inserting ${name} with category ${categoryPath}`);
            return insertOrUpdateGear(name, categoryId);
          })
        : [];
      const categoriesInsert = categories
        ? categories.map(async (subCategory) => {
            console.log(
              `🏷️ Inserting ${subCategory.name} with category #${categoryId} as parent`,
            );
            const { id: subCategoryId, path: subCategoryPath } =
              await insertOrUpdateCategory(subCategory.name, databaseTeams, {
                id: categoryId,
                path: categoryPath,
                ownerCode,
              });
            return Promise.all(
              subCategory.gears.map((gear) => {
                console.log(
                  `🔨 Inserting ${gear} with category ${subCategoryPath}`,
                );
                return insertOrUpdateGear(gear, subCategoryId);
              }),
            );
          })
        : [];
      await Promise.all([...gearsInsert, ...categoriesInsert]);
    }),
  );

  console.log("\nCreating permissions 💂");

  const savedPermissions = await Promise.all(
    permissions.map(async (permission) => {
      const name = permission.name;
      console.log("----------------------------------------------------------");
      console.log(`Inserting ${name} as permission`);
      return insertOrUpdatePermission(permission);
    }),
  );

  console.log("----------------------------------------------------------");
  console.log(`${savedPermissions.length} permissions inserted 💂`);

  console.log("\nCreating config ⚙️");

  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const currentDate = OverDate.fromLocal(now);

  console.log("----------------------------------------------------------");
  console.log("Inserting event date");
  const eventDate = currentDate.plus(Duration.ONE_WEEK.times(6));
  const eventDateConfig: Configuration = {
    key: EVENT_DATE_KEY,
    value: { start: eventDate.date.toISOString() },
  };
  await insertOrUpdateConfiguration(eventDateConfig);

  console.log("----------------------------------------------------------");
  console.log("Inserting orga week date");
  const orgaWeekDate = currentDate.plus(Duration.ONE_WEEK);
  const orgaWeekDateConfig: Configuration = {
    key: ORGA_WEEK_DATE_KEY,
    value: { start: orgaWeekDate.date.toISOString() },
  };
  await insertOrUpdateConfiguration(orgaWeekDateConfig);

  console.log("----------------------------------------------------------");
  console.log("Inserting registration form config");
  const registrationFormConfig: Configuration<RegistrationFormConfigValue> = {
    key: REGISTRATION_FORM_KEY,
    value: {
      isVolunteerRegistrationOpen: true,
      volunteerDescription: defaultVolunteerCommitmentPresentation,
      staffDescription: defaultStaffCommitmentPresentation,
    },
  };
  await insertOrUpdateConfiguration(registrationFormConfig);

  console.log("----------------------------------------------------------");
  console.log("Inserting useful links");
  const usefulLinksConfig: Configuration<UsefulLinksConfigValue> = {
    key: USEFUL_LINKS_KEY,
    value: {
      googleCalendar: "https://calendar.google.com",
      slack: "https://join.slack.com",
      helpline: "https://linktr.ee/cellule.ecoute",
    },
  };
  await insertOrUpdateConfiguration(usefulLinksConfig);

  console.log("----------------------------------------------------------");
  console.log("Inserting last edition festival event stats");
  const lastYearFestivalEventStatsConfig: Configuration<FestivalEventStatsConfigValue> =
    {
      key: LAST_EDITION_FESTIVAL_EVENT_STATS_KEY,
      value: {
        activities: [
          { code: HUMAIN, count: 2 },
          { code: LOG_MATOS, count: 10 },
          { code: CULTURE, count: 24 },
        ],
        tasks: [
          { code: HUMAIN, count: 5 },
          { code: LOG_MATOS, count: 79 },
          { code: CULTURE, count: 58 },
        ],
      },
    };
  await insertOrUpdateConfiguration(lastYearFestivalEventStatsConfig);

  console.log("----------------------------------------------------------");

  const locations = await Promise.all(
    signaLocations.map(({ name }) =>
      orm.SignaLocation.create({ name, geoLocation: defaultGeoLocation }),
    ),
  );

  console.log(`\n${locations.length} signa locations inserted ⛳`);

  const charismaPeriodData: CharismaPeriod[] = [];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 24; j += 2) {
      const start = eventDate
        .plus(Duration.ONE_DAY.times(i))
        .plus(Duration.ONE_HOUR.times(j));
      const end = eventDate
        .plus(Duration.ONE_DAY.times(i))
        .plus(Duration.ONE_HOUR.times(j + 2));
      charismaPeriodData.push({
        name: `Charisma ${i} - ${j}`,
        start: start.date,
        end: end.date,
        charisma: j >= 18 ? 5 : 10,
      });
    }
  }

  const charismaPeriods = await Promise.all(
    charismaPeriodData.map((period) => orm.CharismaPeriod.create(period)),
  );

  console.log(`\n${charismaPeriods.length} charisma periods inserted 🎉`);

  const savedSignages = await orm.CatalogSignage.createAndCount(signages);

  console.log(`\n${savedSignages} signages inserted 📍`);
}
main()
  .then(async () => {
    await database.close();
  })
  .catch(async (e) => {
    console.error(e);
    await database.close();
    process.exit(1);
  });
