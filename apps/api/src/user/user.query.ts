import { Permission } from "@overbookd/permission";
import { Edition } from "@overbookd/time";
import { SELECT_USER_DATA_FOR_CHARISMA } from "../common/query/charisma.query";
import { IS_NOT_DELETED } from "../common/query/not-deleted.query";
import { SELECT_TRANSACTIONS_FOR_BALANCE } from "../common/query/transaction.query";
import {
  IS_MEMBER_OF_VOLUNTEER_TEAM,
  SELECT_USER_IDENTIFIER,
  SELECT_USER_WITH_TEAM_CODES,
} from "../common/query/user.query";

const SELECT_USER = {
  ...SELECT_USER_IDENTIFIER,
  ...SELECT_USER_DATA_FOR_CHARISMA,
  email: true,
  birthDate: true,
  phoneNumber: true,
  comment: true,
  profilePicture: true,
};

export const SELECT_USER_TEAMS = {
  teams: { select: { team: { select: { code: true } } } },
};

const SELECT_USER_TEAMS_AND_PERMISSIONS = {
  teams: {
    select: {
      team: {
        select: {
          code: true,
          permissions: { select: { permissionName: true } },
        },
      },
    },
  },
};

const SELECT_USER_TASKS_COUNT = {
  _count: { select: { assigned: true } },
};

const HAS_CURRENT_MEMBERSHIP_APPLICATION = {
  membershipApplications: {
    some: { edition: Edition.current },
  },
};

export const IS_CURRENT_EDITION_CANDIDATE_OR_VOLUNTEER = {
  ...IS_NOT_DELETED,
  OR: [HAS_CURRENT_MEMBERSHIP_APPLICATION, IS_MEMBER_OF_VOLUNTEER_TEAM],
};

const SELECT_CURRENT_MEMBERSHIP_APPLICATION = {
  membershipApplications: {
    select: { membership: true },
    where: { edition: Edition.current },
  },
};

export const SELECT_MY_USER_INFORMATION = {
  ...SELECT_USER,
  ...SELECT_USER_TEAMS_AND_PERMISSIONS,
  ...SELECT_USER_TASKS_COUNT,
  ...SELECT_TRANSACTIONS_FOR_BALANCE,
  ...SELECT_CURRENT_MEMBERSHIP_APPLICATION,
  hasApprovedEULA: true,
  hasSignedVolunteerCharter: true,
};

export const SELECT_CONSUMER = {
  ...SELECT_USER_WITH_TEAM_CODES,
  ...SELECT_TRANSACTIONS_FOR_BALANCE,
  email: true,
};

export const SELECT_TRANSFER_PAYEE = {
  ...SELECT_USER_IDENTIFIER,
  profilePicture: true,
};

export const SELECT_USER_PERSONAL_DATA = {
  ...SELECT_USER,
  ...SELECT_USER_TEAMS,
};

export const SELECT_USER_PERSONAL_DATA_FOR_USER_MANAGER = {
  ...SELECT_USER_PERSONAL_DATA,
  note: true,
  preference: {
    select: {
      assignment: true,
    },
  },
};

export function hasPermission(permission: Permission) {
  return {
    teams: {
      some: {
        team: {
          permissions: { some: { permission: { name: permission } } },
        },
      },
    },
  };
}
