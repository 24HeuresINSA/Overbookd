export type Configuration<
  T extends object | string | number | boolean | null =
    object | string | number | boolean | null,
> = {
  key: string;
  value: T;
};

export type UsefulLinksConfigValue = {
  googleCalendar?: string;
  slack?: string;
  helpline?: string;
};

export type RegistrationFormConfigValue = {
  isVolunteerRegistrationOpen: boolean;
  volunteerDescription: string;
  staffDescription: string;
};

export type FestivalEventStatConfigValue = {
  code: string;
  count: number;
};
export type FestivalEventStatsConfigValue = {
  activities: FestivalEventStatConfigValue[];
  tasks: FestivalEventStatConfigValue[];
};
