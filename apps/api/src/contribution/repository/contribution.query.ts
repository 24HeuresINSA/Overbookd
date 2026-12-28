import { PAY_CONTRIBUTION } from "@overbookd/permission";
import {
  hasPermission,
  selectTeamCode,
  USER_IDENTIFIER,
} from "../../common/query/user.query";
import { orm } from "../../orm";

export const canPayContribution = hasPermission(PAY_CONTRIBUTION);

export const selectAdherent = orm.User.fragment((users) =>
  users.select(...USER_IDENTIFIER, "email").include("teams", selectTeamCode),
);
