export {
  STAFF,
  VOLUNTEER,
  isJoinableTeams,
  isStaffRegistered,
  isVolunteerRegistered,
} from "./newcomer";
export type {
  MemberRegistered,
  Membership,
  NewcomerRegistered,
  Registree,
  StaffRegistered,
  VolunteerRegistered,
} from "./newcomer";
export { RegisterNewcomer } from "./register-newcomer";
export type {
  NewAccountRegistration,
  NewcomerRepository,
  NewcomerToCreate,
  NewcomerToUpsert,
  OidcAccounts,
} from "./register-newcomer";
export {
  defaultStaffCommitmentPresentation,
  defaultVolunteerCommitmentPresentation,
} from "./registration.constant";

// Enroll
export {
  CANDIDATE_ENROLLED,
  EnrollCandidates,
} from "./enroll/enroll-candidates";
export type {
  CandidateEnrolledEvent as CandidateEnrolled,
  Candidate as CandidateToEnroll,
  JoinedTeam,
  Memberships,
} from "./enroll/enroll-candidates";
export type { EnrollCandidatesForm } from "./enroll/enroll-candidates-form.model";
export { joinableTeams } from "./enroll/joinable-team";
export type { JoinableTeam } from "./enroll/joinable-team";

// Forget Member
export {
  ANONYMOUS,
  ANONYMOUS_MOBILE_PHONE,
} from "./forget-member/anonymous-member";
export type { AnonymousMember } from "./forget-member/anonymous-member";
export { ForgetMember } from "./forget-member/forget-member";
export type { MemberRepository } from "./forget-member/forget-member";
export { ForgetMemberError } from "./forget-member/forget-member.error";

// Invite Staff
export {
  InviteStaff,
  JWT_EXPIRES_IN,
  LINK_EXPIRED,
} from "./invite-staff/invite-staff";

// Register Form
export { normalizeEmail } from "./register-form/fields/email-field";
export { SPECIAL_CHARS_REGEX_PATTERN } from "./register-form/fields/password-field";
export {
  TEAM_CODES as REGISTRATION_TEAM_CODES,
  isNewAccountRegistration,
  isTeamCode as isRegistrationTeamCode,
  accountStatuses as registrationAccountStatuses,
} from "./register-form/fulfilled-registration";
export type {
  BaseFulfilledRegistration,
  FulfilledRegistration,
  AccountStatus as RegistrationAccountStatus,
  TeamCode as RegistrationTeamCode,
  Teams as RegistrationTeams,
} from "./register-form/fulfilled-registration";
export {
  RegisterForm,
  shouldSignVolunteerCharter,
} from "./register-form/register-form";
export {
  EmailAlreadyUsed,
  RegistrationError,
} from "./register-form/registration.error";

// Phone Number
export {
  formatEmailLink,
  formatPhoneLink,
  formatPhoneNumber,
  formatPhoneNumberToInternational,
  isMobilePhoneNumberValid,
  isPhoneNumberValid,
} from "./phone-number/phone-number";

// Membership Application
export { ApplyFor } from "./membership-application/apply-for";
export type {
  Candidate,
  Candidates,
} from "./membership-application/candidates";
export {
  AlreadyCandidate,
  MembershipApplicationError,
} from "./membership-application/candidature.error";
export { RejectMembershipApplication } from "./membership-application/reject";
export { SwitchMembershipApplication } from "./membership-application/switch";
