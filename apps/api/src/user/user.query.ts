import { Edition } from "@overbookd/time";
import { and, or } from "@prisma/orm-postgres/orm-client";
import {
  selectAvailabilities,
  selectCharisma,
} from "../common/query/charisma.query";
import { selectAmounts } from "../common/query/transaction.query";
import {
  isMemberOfVolunteerTeam,
  selectTeamCode,
  USER_IDENTIFIER,
} from "../common/query/user.query";
import { FieldsOf, orm, required } from "../orm";

const CURRENT_EDITION = Edition.current;

const USER_PERSONAL_DATA = [
  ...USER_IDENTIFIER,
  "email",
  "birthDate",
  "phoneNumber",
  "comment",
  "profilePicture",
] as const;

const USER_PERSONAL_DATA_FOR_USER_MANAGER = [
  ...USER_PERSONAL_DATA,
  "note",
] as const;

export const selectTeamWithCode = orm.UserTeam.fragment((teams) =>
  teams
    .select("teamCode")
    .include("team", (team) => required(team.select("code"))),
);

export const selectTeamWithPermissions = orm.UserTeam.fragment((teams) =>
  teams
    .select("teamCode")
    .include("team", (team) =>
      required(
        team
          .select("code")
          .include("permissions", (permissions) =>
            permissions.select("permissionName"),
          ),
      ),
    ),
);

export function isCurrentEditionCandidateOrVolunteer(user: FieldsOf<"User">) {
  return and(
    user.isDeleted.eq(false),
    or(
      user.membershipApplications.some({ edition: CURRENT_EDITION }),
      isMemberOfVolunteerTeam(user),
    ),
  );
}

export const selectMyUserInformation = orm.User.fragment((users) =>
  users
    .select(
      ...USER_PERSONAL_DATA,
      "hasApprovedEULA",
      "hasSignedVolunteerCharter",
    )
    .include("charismaEventParticipations", selectCharisma)
    .include("availabilities", selectAvailabilities)
    .include("teams", selectTeamWithPermissions)
    .include("assigned", (assigned) => assigned.count())
    .include("transactionsFrom", selectAmounts)
    .include("transactionsTo", selectAmounts)
    .include("membershipApplications", (applications) =>
      applications.select("membership").where({ edition: CURRENT_EDITION }),
    ),
);

export const selectConsumer = orm.User.fragment((users) =>
  users
    .select(...USER_IDENTIFIER, "email")
    .include("teams", selectTeamCode)
    .include("transactionsFrom", selectAmounts)
    .include("transactionsTo", selectAmounts),
);

export const selectUserPersonalData = orm.User.fragment((users) =>
  users
    .select(...USER_PERSONAL_DATA)
    .include("charismaEventParticipations", selectCharisma)
    .include("availabilities", selectAvailabilities)
    .include("teams", selectTeamWithCode),
);

export const selectUserPersonalDataForUserManager = orm.User.fragment((users) =>
  users
    .with(selectUserPersonalData)
    .select(...USER_PERSONAL_DATA_FOR_USER_MANAGER)
    .include("preference", (preference) => preference.select("assignment")),
);

export const selectUpdatedUser = orm.User.fragment((users) =>
  users.with(selectUserPersonalData).select(...USER_PERSONAL_DATA, "zitadelId"),
);

export const selectUpdatedUserForUserManager = orm.User.fragment((users) =>
  users
    .with(selectUserPersonalDataForUserManager)
    .select(...USER_PERSONAL_DATA_FOR_USER_MANAGER, "zitadelId"),
);
