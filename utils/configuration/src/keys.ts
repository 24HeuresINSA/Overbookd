export const REGISTRATION_FORM_KEY = "registrationForm";
export const INVITE_STAFF_LINK_KEY = "inviteStaffLink";
export const USEFUL_LINKS_KEY = "usefulLinks";
export const LAST_EDITION_FESTIVAL_EVENT_STATS_KEY =
  "lastEditionFestivalEventStats";

export type ConfigurationKey =
  | typeof REGISTRATION_FORM_KEY
  | typeof INVITE_STAFF_LINK_KEY
  | typeof USEFUL_LINKS_KEY
  | typeof LAST_EDITION_FESTIVAL_EVENT_STATS_KEY;

export const configurationKeys = [
  REGISTRATION_FORM_KEY,
  INVITE_STAFF_LINK_KEY,
  USEFUL_LINKS_KEY,
  LAST_EDITION_FESTIVAL_EVENT_STATS_KEY,
] as const;
