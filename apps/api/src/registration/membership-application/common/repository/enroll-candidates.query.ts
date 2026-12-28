import { Membership, STAFF, VOLUNTEER } from "@overbookd/registration";
import { HARD, PERSONNE } from "@overbookd/team-code";
import { Edition, IProvidePeriod } from "@overbookd/time";
import { and } from "@prisma/orm-postgres/orm-client";
import { selectAvailabilities } from "../../../../common/query/charisma.query";
import { FieldsOf, orm } from "../../../../orm";
import { selectTeamWithCode } from "../../../../user/user.query";

const STAFF_FIELDS = ["id", "firstName", "lastName", "email"] as const;

export type ApplicationStatus = { isRejected: boolean };

export function selectStaffCandidates({ isRejected }: ApplicationStatus) {
  return orm.User.fragment((users) =>
    users
      .select(...STAFF_FIELDS)
      .include("teams", selectTeamWithCode)
      .include("membershipApplications", (applications) =>
        applications
          .select("candidatedAt")
          .where({ membership: STAFF, edition: Edition.current, isRejected }),
      ),
  );
}

export function selectVolunteerCandidates({ isRejected }: ApplicationStatus) {
  return orm.User.fragment((users) =>
    users
      .select(
        ...STAFF_FIELDS,
        "nickname",
        "phoneNumber",
        "birthDate",
        "comment",
        "note",
      )
      .include("teams", selectTeamWithCode)
      .include("availabilities", selectAvailabilities)
      .include("membershipApplications", (applications) =>
        applications.select("candidatedAt").where({
          membership: VOLUNTEER,
          edition: Edition.current,
          isRejected,
        }),
      ),
  );
}

const TEAM_JOINED_ONCE_ENROLLED = { [STAFF]: HARD, [VOLUNTEER]: PERSONNE };
const CURRENT_EDITION = Edition.current;

export function isCandidateFor(
  membership: Membership,
  { isRejected }: ApplicationStatus,
) {
  const teamCode = TEAM_JOINED_ONCE_ENROLLED[membership];
  const application = { membership, edition: CURRENT_EDITION, isRejected };

  return ({ isDeleted, teams, membershipApplications }: FieldsOf<"User">) =>
    and(
      isDeleted.eq(false),
      teams.none({ teamCode }),
      membershipApplications.some(application),
    );
}

export type DatabaseStaffCandidate = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  teams: { team: { code: string } }[];
  membershipApplications: { candidatedAt: Date }[];
};

export type DatabaseEnrollableVolunteer = DatabaseStaffCandidate & {
  nickname: string | null;
  availabilities: IProvidePeriod[];
  phoneNumber: string;
  comment: string | null;
  birthDate: Date;
  note: string | null;
};
