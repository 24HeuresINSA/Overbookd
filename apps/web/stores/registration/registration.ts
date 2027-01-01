import {
  hasHttpStringifiedRegistrationFormData,
  type RegistrationCompletedStep,
  type RegistrationFormStepWithData,
  type RegistrationFormStepWithoutData,
  type RegistrationLoginStep,
} from "@overbookd/http";
import {
  isNewAccountRegistration,
  RegisterForm,
} from "@overbookd/registration";
import { RegistrationRepository } from "~/repositories/registration/registration.repository";
import { isHttpError } from "~/utils/http/http-error.utils";

export const useRegistrationStore = defineStore("registration", {
  actions: {
    async registerUnauthenticated(
      form: RegisterForm,
      token?: string,
    ): Promise<boolean> {
      const completed = form.complete();
      if (!isNewAccountRegistration(completed)) {
        sendFailureNotification(
          "Impossible de finaliser l'inscription sans mot de passe.",
        );
        return false;
      }
      const { status: _status, ...newcomer } = completed;
      const res = await RegistrationRepository.registerUnauthenticated(
        newcomer,
        token,
      );
      if (isHttpError(res)) return false;
      sendSuccessNotification("Merci pour ton inscription 🎉");
      return true;
    },

    async registerAuthenticated(
      form: RegisterForm,
      token?: string,
    ): Promise<boolean> {
      const completed = form.complete();
      if (isNewAccountRegistration(completed)) {
        sendFailureNotification("Impossible de finaliser l'inscription.");
        return false;
      }
      const { status: _status, email: _email, ...newcomer } = completed;
      const res = await RegistrationRepository.registerAuthenticated(
        newcomer,
        token,
      );
      if (isHttpError(res)) return false;
      sendSuccessNotification("Merci pour ton inscription 🎉");
      return true;
    },

    async checkAuthenticatedUser(): Promise<
      RegistrationFormStepWithData | RegistrationCompletedStep | undefined
    > {
      const res =
        await RegistrationRepository.checkAuthenticatedUserWithFormData();
      if (isHttpError(res)) return;
      if (hasHttpStringifiedRegistrationFormData(res)) {
        return {
          ...res,
          user: res.user
            ? {
                ...res.user,
                birthDate: res.user.birthDate
                  ? new Date(res.user.birthDate)
                  : undefined,
              }
            : undefined,
        };
      }
      return res;
    },

    async checkEmail(
      email: string,
    ): Promise<
      RegistrationLoginStep | RegistrationFormStepWithoutData | undefined
    > {
      const res = await RegistrationRepository.checkUnauthenticatedUser(email);
      if (isHttpError(res)) return;
      return res;
    },
  },
});
