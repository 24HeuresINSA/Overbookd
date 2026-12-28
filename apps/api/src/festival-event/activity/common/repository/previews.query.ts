import { APPROVED, DRAFT } from "@overbookd/festival-event-constants";
import { ActivityGearSearchOptions } from "@overbookd/http";
import { SECU } from "@overbookd/team-code";
import { all, and, or } from "@prisma/orm-postgres/orm-client";
import { PERIOD_WITH_ID } from "../../../../common/query/period.query";
import { FieldsOf, orm, required } from "../../../../orm";
import { BASE_SIGNAGE } from "./festival-activity.query";

const BASE_PREVIEW = ["id", "name", "status"] as const;

export const selectPreviewForLogistic = orm.FestivalActivity.fragment(
  (activities) =>
    activities
      .select(...BASE_PREVIEW, "teamCode")
      .include("inquiries", (inquiries) =>
        inquiries
          .select("quantity", "drive")
          .include("catalogItem", (gear) =>
            required(
              gear
                .select("slug", "name", "isPonctualUsage", "isConsumable")
                .include("category", (category) =>
                  category
                    .select("path", "name")
                    .include("owner", (owner) => owner.select("code", "name")),
                ),
            ),
          ),
      ),
);

export const selectPreviewForSecurity = orm.FestivalActivity.fragment(
  (activities) =>
    activities
      .select(...BASE_PREVIEW, "teamCode", "specialNeed", "freePass")
      .include("generalTimeWindows", (timeWindows) =>
        timeWindows.select(...PERIOD_WITH_ID),
      ),
);

export function shouldBeInSecurityDashboard({
  isDeleted,
  reviews,
  specialNeed,
  freePass,
}: FieldsOf<"FestivalActivity">) {
  return and(
    isDeleted.eq(false),
    reviews.some({ team: SECU, status: APPROVED }),
    or(specialNeed.isNotNull(), freePass.gt(0)),
  );
}

export const IS_PUBLIC = {
  toPublish: true,
};

export const selectPreviewForCommunication = orm.FestivalActivity.fragment(
  (activities) =>
    activities
      .select(
        ...BASE_PREVIEW,
        "description",
        "photoLink",
        "isFlagship",
        "categories",
      )
      .include("generalTimeWindows", (timeWindows) =>
        timeWindows.select(...PERIOD_WITH_ID),
      ),
);

export const selectPreviewForSigna = orm.FestivalActivity.fragment(
  (activities) =>
    activities
      .select(...BASE_PREVIEW)
      .include("team", (team) => team.select("name"))
      .include("location", (location) => location.select("name"))
      .include("signages", (signages) =>
        signages
          .select(...BASE_SIGNAGE)
          .include("catalogItem", (item) => item.select("name")),
      ),
);

export function shouldBeInSignaPreview({
  isDeleted,
  status,
  signages,
}: FieldsOf<"FestivalActivity">) {
  return and(isDeleted.eq(false), status.neq(DRAFT), signages.some());
}

export function hasInquiryMatching(options: ActivityGearSearchOptions) {
  return ({ isDeleted, inquiries }: FieldsOf<"FestivalActivity">) =>
    and(isDeleted.eq(false), inquiries.some(isInquiryMatching(options)));
}

function isInquiryMatching({
  search,
  category,
  owner,
  drive,
}: ActivityGearSearchOptions) {
  return (inquiry: FieldsOf<"FestivalActivityInquiryRequest">) =>
    and(
      search ? inquiry.slug.ilike(`%${search}%`) : all(),
      isInquiryInCatalog(inquiry, { category, owner }),
      drive ? inquiry.drive.ilike(`%${drive}%`) : all(),
    );
}

function isInquiryInCatalog(
  { catalogItem }: FieldsOf<"FestivalActivityInquiryRequest">,
  { category, owner }: Pick<ActivityGearSearchOptions, "category" | "owner">,
) {
  if (owner) {
    return catalogItem.some((gear) =>
      gear.category.some(({ ownerCode }) => ownerCode.ilike(`%${owner}%`)),
    );
  }
  if (category) {
    return catalogItem.some((gear) =>
      gear.category.some(({ path }) => path.ilike(`%${category}%`)),
    );
  }
  return all();
}
