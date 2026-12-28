import { FestivalTask } from "@overbookd/festival-event";
import {
  BY_PERIOD,
  PERIOD_WITH_ID,
} from "../../../../common/query/period.query";
import { orm, required } from "../../../../orm";
import { selectLocation } from "../../../common/repository/location.query";

export const selectFestivalActivity = orm.FestivalActivity.fragment(
  (activities) =>
    activities
      .select("id", "name", "status", "water")
      .include("generalTimeWindows", (timeWindows) =>
        timeWindows.select(...PERIOD_WITH_ID).orderBy(BY_PERIOD),
      )
      .include("location", selectLocation)
      .include("inquiryTimeWindows", (timeWindows) =>
        timeWindows.select(...PERIOD_WITH_ID).orderBy(BY_PERIOD),
      )
      .include("inquiries", (inquiries) =>
        inquiries
          .select("slug", "quantity", "drive")
          .include("catalogItem", (gear) => required(gear.select("name"))),
      )
      .include("electricity", (electricity) => electricity.select("id")),
);

type DatabaseInquiry = {
  slug: string;
  quantity: number;
  drive: string | null;
  catalogItem: { name: string };
};

type DatabaseElectricitySupply = {
  id: string;
};

export type DatabaseFestivalActivity = {
  id: FestivalTask["festivalActivity"]["id"];
  name: FestivalTask["festivalActivity"]["name"];
  status: FestivalTask["festivalActivity"]["status"];
  location: FestivalTask["festivalActivity"]["location"];
  generalTimeWindows: FestivalTask["festivalActivity"]["timeWindows"];
  inquiryTimeWindows: FestivalTask["festivalActivity"]["inquiry"]["timeWindows"];
  water: string | null;
  electricity: DatabaseElectricitySupply[];
  inquiries: DatabaseInquiry[];
};
