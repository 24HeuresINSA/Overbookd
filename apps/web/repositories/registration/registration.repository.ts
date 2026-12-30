import type {
  RegistrationCompletedStep,
  RegistrationFormStepWithData,
  RegistrationFormStepWithoutData,
  RegistrationLoginStep,
} from "@overbookd/http";
import {
  normalizeEmail,
  RegisterForm,
  registrationAccountStatuses,
} from "@overbookd/registration";
import { HttpClient } from "~/utils/http/http-client";

export class RegistrationRepository {
  private static readonly basePath = "registration";

  static checkUnauthenticatedUser(email: string) {
    return HttpClient.get<
      RegistrationLoginStep | RegistrationFormStepWithoutData
    >(`${this.basePath}/unauthenticated/check/${normalizeEmail(email)}`);
  }

  static checkAuthenticatedUserWithFormData() {
    return HttpClient.get<
      RegistrationFormStepWithData | RegistrationCompletedStep
    >(`${this.basePath}/authenticated/check?withFormData=true`);
  }

  static checkAuthenticatedUserWithoutFormData() {
    return HttpClient.get<
      RegistrationFormStepWithoutData | RegistrationCompletedStep
    >(`${this.basePath}/authenticated/check`);
  }

  static registerNewcomer(form: RegisterForm, token?: string) {
    const newcomer = form.complete();
    const body = { token, newcomer };
    const options = {
      serverErrorMessage:
        "Oups, l'inscription a échoué... Rééssaie de créer ton compte.",
    };
    const path =
      newcomer.status === registrationAccountStatuses.NEW
        ? this.basePath
        : `${this.basePath}/authenticated`;
    return HttpClient.post<RegistrationLoginStep | RegistrationCompletedStep>(
      path,
      body,
      options,
    );
  }
}
