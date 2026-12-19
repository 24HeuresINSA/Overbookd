import type { IProvidePeriod } from "@overbookd/time";
import type { UserWithTeams } from "@overbookd/user";
import type { CalendarEvent } from "./event";

export type VolunteerForCalendar = UserWithTeams & {
  availabilities: IProvidePeriod[];
  events: CalendarEvent[];
};
