import {
  hasHttpStringifiedRegistrationFormData,
  registrationSteps,
  type RegistrationCompletedStep,
  type RegistrationFormStepWithData,
  type RegistrationFormStepWithoutData,
  type RegistrationLoginStep,
} from "@overbookd/http";
import { RegisterForm } from "@overbookd/registration";
import { RegistrationRepository } from "~/repositories/registration/registration.repository";
import { isHttpError } from "~/utils/http/http-error.utils";

export const useRegistrationStore = defineStore("registration", {
  actions: {
    async register(
      form: RegisterForm,
      token?: string,
    ): Promise<RegistrationLoginStep | RegistrationCompletedStep | undefined> {
      const res = await RegistrationRepository.registerNewcomer(form, token);
      if (isHttpError(res)) return;
      if (res.next === registrationSteps.COMPLETED) {
        sendSuccessNotification("Merci pour ton inscription 🎉");
      }
      return res;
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
