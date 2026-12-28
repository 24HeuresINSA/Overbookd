import { FestivalActivity } from "@overbookd/festival-event";
import { IS_NOT_DELETED } from "../../../../common/query/not-deleted.query";
import {
  BY_PERIOD,
  PERIOD_WITH_ID,
} from "../../../../common/query/period.query";
import { selectUserIdentifier } from "../../../../common/query/user.query";
import { Orm, orm, required } from "../../../../orm";
import { selectLocation } from "../../../common/repository/location.query";
import { selectCatalogSignage } from "./catalog-signage.query";

export const BASE_SIGNAGE = [
  "id",
  "quantity",
  "text",
  "size",
  "type",
  "comment",
] as const;

export const selectFestivalActivity = orm.FestivalActivity.fragment(
  (activities) =>
    activities
      .select(
        "id",
        "status",
        "name",
        "description",
        "toPublish",
        "photoLink",
        "isFlagship",
        "categories",
        "teamCode",
        "specialNeed",
        "freePass",
        "water",
      )
      .include("reviews", (reviews) => reviews.select("team", "status"))
      .include("generalTimeWindows", (timeWindows) =>
        timeWindows.select(...PERIOD_WITH_ID).orderBy(BY_PERIOD),
      )
      .include("adherent", selectUserIdentifier)
      .include("contractors", (contractors) =>
        contractors.select(
          "id",
          "firstName",
          "lastName",
          "phoneNumber",
          "email",
          "company",
          "comment",
        ),
      )
      .include("location", selectLocation)
      .include("signages", (signages) =>
        signages
          .select(...BASE_SIGNAGE)
          .include("catalogItem", selectCatalogSignage),
      )
      .include("electricity", (electricity) =>
        electricity.select(
          "id",
          "connection",
          "device",
          "count",
          "power",
          "comment",
        ),
      )
      .include("inquiryTimeWindows", (timeWindows) =>
        timeWindows.select(...PERIOD_WITH_ID).orderBy(BY_PERIOD),
      )
      .include("inquiries", (inquiries) =>
        inquiries
          .select("slug", "quantity", "drive")
          .include("catalogItem", (gear) =>
            required(
              gear
                .select("name")
                .include("category", (category) =>
                  category
                    .select("id")
                    .include("owner", (owner) => owner.select("code")),
                ),
            ),
          ),
      )
      .include("feedbacks", (feedbacks) =>
        feedbacks
          .select("content", "publishedAt")
          .include("author", (author) =>
            required(author.with(selectUserIdentifier)),
          )
          .orderBy(({ publishedAt }) => publishedAt.asc()),
      )
      .include("events", (events) =>
        events
          .select("context", "at", "event")
          .include("instigator", (instigator) =>
            required(instigator.with(selectUserIdentifier)),
          )
          .orderBy(({ id }) => id.asc()),
      )
      .include("festivalTasks", (tasks) =>
        tasks.select("id", "name", "status").where(IS_NOT_DELETED),
      ),
);

export function buildFestivalActivityCondition(id: FestivalActivity["id"]) {
  return { id, ...IS_NOT_DELETED };
}

export function findFestivalActivity(orm: Orm, id: FestivalActivity["id"]) {
  return orm.FestivalActivity.with(selectFestivalActivity)
    .where(buildFestivalActivityCondition(id))
    .first();
}
