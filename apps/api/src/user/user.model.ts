import { MyUserInformation, UserPersonalData } from "@overbookd/user";
import { TeamWithNestedPermissions } from "../team/utils/permissions";
import { WithTransactionsForBalance } from "../common/query/transaction.query";
import { UserDataForCharisma } from "../common/query/charisma.query";
import { Membership } from "@overbookd/registration";

export type DatabaseMyUserInformation = Omit<
  MyUserInformation,
  | "teams"
  | "permissions"
  | "tasksCount"
  | "balance"
  | "charisma"
  | "membershipApplication"
  | "hasApprovedEULA"
  | "hasSignedVolunteerCharter"
> &
  UserDataForCharisma &
  WithTransactionsForBalance & {
    teams: TeamWithNestedPermissions[];
    _count: { assigned: number };
    membershipApplications: { membership: Membership }[];
    eulaApprovedEdition: number | null;
    volunteerCharterSignedEdition: number | null;
  };

export type DatabaseTeamCode = {
  team: {
    code: string;
  };
};

export type DatabaseUserPersonalData = Omit<
  UserPersonalData,
  "teams" | "charisma"
> &
  UserDataForCharisma & {
    teams: DatabaseTeamCode[];
  };

type WithBalance = {
  balance: number;
};

export type Consumer = UserPersonalData & WithBalance;

export type DatabaseConsumer = DatabaseUserPersonalData &
  WithTransactionsForBalance;
