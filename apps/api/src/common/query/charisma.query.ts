import { IProvidePeriod } from "@overbookd/time";
import { orm } from "../../orm";
import { PERIOD } from "./period.query";

export type UserDataForCharisma = {
  charismaEventParticipations: { charisma: number }[];
  availabilities: IProvidePeriod[];
};

export const CHARISMA_PERIOD = [...PERIOD, "charisma"] as const;

export type MinimalCharismaPeriod = IProvidePeriod & {
  charisma: number;
};

export const selectCharisma = orm.CharismaEventParticipation.fragment(
  (participations) => participations.select("charisma"),
);

export const selectAvailabilities = orm.VolunteerAvailability.fragment(
  (availabilities) => availabilities.select(...PERIOD),
);
