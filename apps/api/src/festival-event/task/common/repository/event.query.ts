import { FestivalTaskKeyEvent as KeyEvent } from "@overbookd/festival-event";
import { selectUserIdentifier } from "../../../../common/query/user.query";
import { orm, required } from "../../../../orm";

export const selectEvent = orm.FestivalTaskHistory.fragment((events) =>
  events
    .select("event", "at", "context")
    .include("instigator", (instigator) =>
      required(instigator.with(selectUserIdentifier)),
    )
    .orderBy(({ id }) => id.asc()),
);

export type DatabaseEvent = {
  event: KeyEvent["action"];
  instigator: KeyEvent["by"];
  at: KeyEvent["at"];
  context: KeyEvent["description"] | null;
};
