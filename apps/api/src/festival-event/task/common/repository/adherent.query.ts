import { USER_IDENTIFIER } from "../../../../common/query/user.query";
import { orm } from "../../../../orm";

export const selectContact = orm.User.fragment((users) =>
  users.select(...USER_IDENTIFIER, "phoneNumber"),
);
