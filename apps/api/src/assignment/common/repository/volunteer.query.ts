import { AssignmentPreferenceType } from "@overbookd/preference";
import { User } from "@overbookd/user";
import {
  selectAvailabilities,
  selectCharisma,
  UserDataForCharisma,
} from "../../../common/query/charisma.query";
import {
  selectTeamCode,
  USER_IDENTIFIER,
} from "../../../common/query/user.query";
import { orm } from "../../../orm";

export const selectVolunteer = orm.User.fragment((users) =>
  users
    .select(...USER_IDENTIFIER, "comment", "note", "birthDate")
    .include("teams", selectTeamCode)
    .include("preference", (preference) => preference.select("assignment"))
    .include("charismaEventParticipations", selectCharisma)
    .include("availabilities", selectAvailabilities),
);

export type DatabaseVolunteer = User &
  UserDataForCharisma & {
    comment: string | null;
    note: string | null;
    birthDate: Date;
    teams: { teamCode: string }[];
    preference: { assignment: AssignmentPreferenceType } | null;
  };
