import { IProvidePeriod } from "@overbookd/time";
import { and } from "@prisma/orm-postgres/orm-client";
import { FieldsOf } from "../../orm";

export const PERIOD = ["start", "end"] as const;

export const PERIOD_WITH_ID = ["id", ...PERIOD] as const;

export type PeriodFields = Pick<
  FieldsOf<"VolunteerAvailability">,
  "start" | "end"
>;

type SortableByPeriod<Order> = {
  start: { asc: () => Order };
  end: { asc: () => Order };
};

export const BY_PERIOD = [
  <Order>({ start }: SortableByPeriod<Order>) => start.asc(),
  <Order>({ end }: SortableByPeriod<Order>) => end.asc(),
] as const;

export function isOverlapping(period: IProvidePeriod) {
  return ({ start, end }: PeriodFields) =>
    and(start.lt(period.end), end.gt(period.start));
}

export function isIncluding(period: IProvidePeriod) {
  return ({ start, end }: PeriodFields) =>
    and(start.lte(period.start), end.gte(period.end));
}
