import { PERSONNE } from "@overbookd/team-code";

export const SELECT_USER_NAME = {
  firstName: true,
  lastName: true,
  nickname: true,
};
export const SELECT_USER_IDENTIFIER = {
  ...SELECT_USER_NAME,
  id: true,
};
export const SELECT_USER_WITH_PROFILE_PICTURE = {
  ...SELECT_USER_IDENTIFIER,
  profilePicture: true,
};
export const SELECT_USER_ASSIGNMENT_PREFERENCE = {
  preference: {
    select: {
      assignment: true,
    },
  },
};
export const IS_MEMBER_OF_VOLUNTEER_TEAM = {
  teams: { some: { team: { code: PERSONNE } } },
};

export const SELECT_TEAM_CODES = {
  teams: { select: { teamCode: true } },
};

export const SELECT_USER_WITH_TEAM_CODES = {
  ...SELECT_USER_IDENTIFIER,
  ...SELECT_TEAM_CODES,
};
