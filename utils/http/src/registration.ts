import {
  BaseFulfilledRegistration,
  FulfilledRegistration,
  RegistrationAccountStatus,
} from "@overbookd/registration";
import { IProvidePeriod } from "@overbookd/time";
import { UserWithTeams } from "@overbookd/user";
import { HttpStringified } from "./http-stringified";

export type AuthenticatedNewcomerForm = Omit<
  BaseFulfilledRegistration,
  "email"
>;

export type UnauthenticatedNewcomerForm = BaseFulfilledRegistration & {
  password: string;
};

export type AuthenticatedRegistrationForm = {
  newcomer: AuthenticatedNewcomerForm;
  token?: string;
};

export type UnauthenticatedRegistrationForm = {
  newcomer: UnauthenticatedNewcomerForm;
  token?: string;
};

export type StaffCandidate = UserWithTeams & {
  email: string;
  candidatedAt: Date;
};

export type VolunteerCandidate = StaffCandidate & {
  charisma: number;
  mobilePhone: string;
  availabilities: IProvidePeriod[];
  comment?: string;
  birthDate: Date;
  note?: string;
};

export const registrationSteps = {
  LOGIN: "LOGIN",
  FORM: "FORM",
  COMPLETED: "COMPLETED",
} as const;

export type RegistrationStepKey =
  (typeof registrationSteps)[keyof typeof registrationSteps];

export type RegistrationFormStepUser = Partial<
  Pick<
    FulfilledRegistration,
    | "firstName"
    | "lastName"
    | "nickname"
    | "birthDate"
    | "mobilePhone"
    | "teams"
    | "email"
    | "comment"
  >
>;

export type RegistrationFormStepWithoutData = {
  next: typeof registrationSteps.FORM;
};

export type RegistrationFormStepWithData = RegistrationFormStepWithoutData & {
  user?: RegistrationFormStepUser;
  accountStatus: RegistrationAccountStatus;
};

export type RegistrationFormStep =
  RegistrationFormStepWithoutData | RegistrationFormStepWithData;

export type RegistrationLoginStep = {
  next: typeof registrationSteps.LOGIN;
};

export type RegistrationCompletedStep = {
  next: typeof registrationSteps.COMPLETED;
};

export type RegistrationStep =
  RegistrationFormStep | RegistrationLoginStep | RegistrationCompletedStep;

export const hasHttpStringifiedRegistrationFormData = (
  step: HttpStringified<RegistrationStep>,
): step is HttpStringified<RegistrationFormStepWithData> => {
  return step.next === registrationSteps.FORM && "accountStatus" in step;
};

export const hasRegistrationFormData = (
  step: RegistrationStep,
): step is RegistrationFormStepWithData => {
  return step.next === registrationSteps.FORM && "accountStatus" in step;
};
