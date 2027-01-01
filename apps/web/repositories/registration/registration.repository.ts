import type {
  AuthenticatedNewcomerForm,
  AuthenticatedRegistrationForm,
  RegistrationCompletedStep,
  RegistrationFormStepWithData,
  RegistrationFormStepWithoutData,
  RegistrationLoginStep,
  UnauthenticatedNewcomerForm,
  UnauthenticatedRegistrationForm,
} from "@overbookd/http";
import { normalizeEmail } from "@overbookd/registration";
import { HttpClient } from "~/utils/http/http-client";

const REGISTRATION_SERVER_ERROR_MESSAGE =
  "Oups, l'inscription a échoué... Rééssaie de créer ton compte.";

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

  static registerUnauthenticated(
    newcomer: UnauthenticatedNewcomerForm,
    token?: string,
  ) {
    const body: UnauthenticatedRegistrationForm = { token, newcomer };
    const options = { serverErrorMessage: REGISTRATION_SERVER_ERROR_MESSAGE };
    return HttpClient.post<void>(
      `${this.basePath}/unauthenticated`,
      body,
      options,
    );
  }

  static registerAuthenticated(
    newcomer: AuthenticatedNewcomerForm,
    token?: string,
  ) {
    const body: AuthenticatedRegistrationForm = { token, newcomer };
    const options = { serverErrorMessage: REGISTRATION_SERVER_ERROR_MESSAGE };
    return HttpClient.post<void>(
      `${this.basePath}/authenticated`,
      body,
      options,
    );
  }
}
