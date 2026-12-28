import { FestivalTask } from "@overbookd/festival-event";
import { IS_NOT_DELETED } from "../../../../common/query/not-deleted.query";
import { selectUserIdentifier } from "../../../../common/query/user.query";
import { Orm, orm, required } from "../../../../orm";
import { selectLocation } from "../../../common/repository/location.query";
import { selectContact } from "./adherent.query";
import { selectEvent } from "./event.query";
import { selectFeedback } from "./feedback.query";
import { selectFestivalActivity } from "./festival-activity.query";
import { selectInquiryRequest } from "./inquiry.query";
import { selectMobilization } from "./mobilization.query";

export const selectFestivalTask = orm.FestivalTask.fragment((tasks) =>
  tasks
    .select(
      "id",
      "status",
      "name",
      "teamCode",
      "category",
      "topPriority",
      "globalInstruction",
      "inChargeInstruction",
    )
    .include("administrator", (administrator) =>
      required(administrator.with(selectUserIdentifier)),
    )
    .include("appointment", selectLocation)
    .include("festivalActivity", selectFestivalActivity)
    .include("contacts", (contacts) =>
      contacts
        .select("contactId")
        .include("contact", (contact) => required(contact.with(selectContact))),
    )
    .include("inChargeVolunteers", (volunteers) =>
      volunteers
        .select("volunteerId")
        .include("volunteer", (volunteer) =>
          required(volunteer.with(selectUserIdentifier)),
        ),
    )
    .include("mobilizations", selectMobilization)
    .include("inquiries", selectInquiryRequest)
    .include("events", selectEvent)
    .include("feedbacks", selectFeedback)
    .include("reviews", (reviews) => reviews.select("team", "status"))
    .include("reviewer", selectUserIdentifier),
);

export function buildFestivalTaskCondition(id: FestivalTask["id"]) {
  return { id, ...IS_NOT_DELETED };
}

export function findFestivalTask(orm: Orm, id: FestivalTask["id"]) {
  return orm.FestivalTask.with(selectFestivalTask)
    .where(buildFestivalTaskCondition(id))
    .first();
}
