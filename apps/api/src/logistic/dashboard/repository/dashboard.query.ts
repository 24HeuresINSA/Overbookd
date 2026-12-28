import { IS_NOT_DELETED } from "../../../common/query/not-deleted.query";
import { PERIOD } from "../../../common/query/period.query";
import { orm, required } from "../../../orm";
import { selectGear } from "../../common/gear.query";

export const selectDashboardGear = orm.CatalogGear.fragment((gears) =>
  gears
    .with(selectGear)
    .include("inventoryRecords", (records) => records.select("quantity"))
    .include("festivalActivityInquiries", (inquiries) =>
      inquiries
        .select("quantity")
        .where(({ fa }) => fa.some(IS_NOT_DELETED))
        .include("fa", (activity) =>
          required(
            activity
              .select("id", "name")
              .include("inquiryTimeWindows", (timeWindows) =>
                timeWindows.select(...PERIOD),
              ),
          ),
        ),
    )
    .include("festivalTaskInquiries", (inquiries) =>
      inquiries
        .select("quantity")
        .where(({ ft }) => ft.some(IS_NOT_DELETED))
        .include("ft", (task) =>
          required(
            task
              .select("id", "name")
              .include("mobilizations", (mobilizations) =>
                mobilizations.select(...PERIOD),
              ),
          ),
        ),
    )
    .include("borrows", (borrows) =>
      borrows
        .select("quantity")
        .include("borrow", (borrow) =>
          required(
            borrow.select("id", "lender", "availableOn", "unavailableOn"),
          ),
        ),
    ),
);
