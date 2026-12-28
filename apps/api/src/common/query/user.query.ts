import { Permission } from "@overbookd/permission";
import { PERSONNE } from "@overbookd/team-code";
import { FieldsOf, orm } from "../../orm";

export const USER_NAME = ["firstName", "lastName", "nickname"] as const;
export const USER_IDENTIFIER = [...USER_NAME, "id"] as const;
export const USER_WITH_PROFILE_PICTURE = [
  ...USER_IDENTIFIER,
  "profilePicture",
] as const;

export const selectUserIdentifier = orm.User.fragment((users) =>
  users.select(...USER_IDENTIFIER),
);

export const selectUserWithProfilePicture = orm.User.fragment((users) =>
  users.select(...USER_WITH_PROFILE_PICTURE),
);

export const selectTeamCode = orm.UserTeam.fragment((teams) =>
  teams.select("teamCode"),
);

export const selectUserWithTeamCodes = orm.User.fragment((users) =>
  users.select(...USER_IDENTIFIER).include("teams", selectTeamCode),
);

export function isMemberOfVolunteerTeam({ teams }: FieldsOf<"User">) {
  return teams.some({ teamCode: PERSONNE });
}

export function hasPermission(permission: Permission) {
  return ({ teams }: FieldsOf<"User">) =>
    teams.some(({ team }) =>
      team.some(({ permissions }) =>
        permissions.some({ permissionName: permission }),
      ),
    );
}
