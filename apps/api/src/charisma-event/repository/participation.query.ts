import { selectUserIdentifier } from "../../common/query/user.query";
import { orm, required } from "../../orm";

export const selectParticipation = orm.CharismaEventParticipation.fragment(
  (participations) =>
    participations
      .select("slug", "name", "charisma", "eventDate")
      .include("participant", (participant) =>
        required(participant.with(selectUserIdentifier)),
      ),
);
