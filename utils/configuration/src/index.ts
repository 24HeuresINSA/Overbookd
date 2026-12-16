export {
  EVENT_DATE_KEY,
  INVITE_STAFF_LINK_KEY,
  LAST_EDITION_FESTIVAL_EVENT_STATS_KEY,
  ORGA_WEEK_DATE_KEY,
  REGISTRATION_FORM_KEY,
  USEFUL_LINKS_KEY,
  configurationKeys,
} from "./keys";
export type { ConfigurationKey } from "./keys";
export { canReadConfiguration, canWriteConfiguration } from "./permissions";
export type {
  Configuration,
  FestivalEventStatConfigValue,
  FestivalEventStatsConfigValue,
  RegistrationFormConfigValue,
  UsefulLinksConfigValue,
} from "./types";
