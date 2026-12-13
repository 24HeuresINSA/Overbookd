import { Permission } from "@overbookd/permission";
import { Membership } from "@overbookd/registration";
import { AssignmentPreferenceType } from "@overbookd/preference";

export type UserName = {
  firstName: string;
  lastName: string;
  nickname?: string | null;
};

export type User = UserName & {
  id: number;
};

export type UserWithAccountStatus = UserWithTeams & {
  email: string;
  zitadelId: string | null;
  isDeleted: boolean;
  lastLoginAt: Date | null;
  hasMembershipApplication: boolean;
};

export type UserWithTeams = User & {
  teams: string[];
};

export type Friend = UserWithTeams & {
  profilePicture?: string | null;
};

export type Profile = UserName & {
  email: string;
  birthDate: Date;
  phoneNumber: string;
  comment: string | null;
};

export type UserPersonalData = User & {
  email: string;
  birthDate: Date;
  phoneNumber: string;
  comment?: string | null;
  profilePicture?: string | null;
  charisma: number;
  teams: string[];
  note?: string | null;
  preference?: {
    assignment: AssignmentPreferenceType;
  };
};

export type MyUserInformation = UserPersonalData & {
  balance: number;
  permissions: Permission[];
  tasksCount: number;
  hasApprovedEULA: boolean;
  hasSignedVolunteerCharter: boolean;
  membershipApplication: Membership | null;
};
