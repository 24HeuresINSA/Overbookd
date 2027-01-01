import { KARNA, TECKOS } from "@overbookd/team-code";
import { beforeEach, describe, expect, it } from "vitest";
import { STAFF, VOLUNTEER } from "./newcomer";
import { InMemoryNewcomerRepository } from "./newcomer-repository.inmemory";
import {
  BaseFulfilledRegistration,
  Teams,
} from "./register-form/fulfilled-registration";
import {
  EmailAlreadyUsed,
  RegistrationError,
} from "./register-form/registration.error";
import { RegisterNewcomer } from "./register-newcomer";

const email = "test@example.com";
const firstName = "Titouan";
const lastName = "Moula";
const password = "P4ssW0rd123^";
const mobilePhone = "+33601020304";
const birthDate = new Date("2000-01-01");
const comment = "Vous etes les meilleurs ! <3";
const teams: Teams = [KARNA, TECKOS];
const nickname = "Shagou";
const oidcId = "zitadel-user-1";

const staffRegisterFormData: BaseFulfilledRegistration = {
  lastName,
  firstName,
  mobilePhone,
  comment,
  birthDate,
  teams,
  nickname,
  email,
  hasApprovedEULA: true,
};

const volunteerRegisterFormData: BaseFulfilledRegistration = {
  ...staffRegisterFormData,
  hasSignedVolunteerCharter: true,
};

const staffRegisterFormForNewAccount = {
  ...staffRegisterFormData,
  password,
};

const volunteerRegisterFormForNewAccount = {
  ...volunteerRegisterFormData,
  password,
};

let registerNewcomer: RegisterNewcomer;
let newcomerRepository: InMemoryNewcomerRepository;

describe("Register newcomer", () => {
  beforeEach(() => {
    newcomerRepository = new InMemoryNewcomerRepository();
    registerNewcomer = new RegisterNewcomer(newcomerRepository);
  });

  describe("Creating a new account", () => {
    describe.each`
      membership   | registerForm
      ${STAFF}     | ${staffRegisterFormForNewAccount}
      ${VOLUNTEER} | ${volunteerRegisterFormForNewAccount}
    `(
      "when receiving a valid $membership registration with password required",
      ({ membership, registerForm }) => {
        it("should register the associated newcomer with oidcId", async () => {
          const newcomer = await registerNewcomer.createNewAccount(
            registerForm,
            membership,
            oidcId,
          );
          const { password: _password, ...personalData } = registerForm;
          const expectedRegistree = { ...personalData, id: 1 };
          const expectedNewcomer = { ...expectedRegistree, membership };
          expect(newcomer).toStrictEqual(expectedNewcomer);
          expect(newcomerRepository.registrees).toContainEqual({
            ...expectedRegistree,
            oidcId,
          });
        });

        describe("when receiving newcomer with upper chars in email", () => {
          const SCHLAGOS_PROTONMAIL = "schla.gos@protonmail.com";
          it.each`
            registerEmail                 | expectedEmail
            ${"Schla.gos@protonmail.com"} | ${SCHLAGOS_PROTONMAIL}
            ${"Schla.Gos@protonmail.com"} | ${SCHLAGOS_PROTONMAIL}
            ${"SchLa.gos@protonmail.com"} | ${SCHLAGOS_PROTONMAIL}
            ${"schla.gos@protonmail.Com"} | ${SCHLAGOS_PROTONMAIL}
            ${"SCHLA.GOS@PROTONMAIL.COM"} | ${SCHLAGOS_PROTONMAIL}
          `(
            "should register $registerEmail newcomer with $expectedEmail as email",
            async ({ registerEmail, expectedEmail }) => {
              const form = { ...registerForm, email: registerEmail };
              const { email } = await registerNewcomer.createNewAccount(
                form,
                membership,
                oidcId,
              );
              expect(email).toBe(expectedEmail);
            },
          );
        });

        describe("when 2 newcomers are received", () => {
          it("should generate different id for both", async () => {
            const firstForm = {
              ...registerForm,
              email: "le.tchad@protonmail.com",
            };
            const secondForm = {
              ...registerForm,
              email: "brole@protonmail.com",
            };
            const [firstNewcomer, secondNewcomer] = await Promise.all([
              registerNewcomer.createNewAccount(
                firstForm,
                membership,
                "zitadel-1",
              ),
              registerNewcomer.createNewAccount(
                secondForm,
                membership,
                "zitadel-2",
              ),
            ]);
            expect(firstNewcomer.id).not.toBe(secondNewcomer.id);
          });
        });

        describe("when receiving newcomer with space(s) in email", () => {
          it.each`
            registerEmail
            ${" T adk @gmail.com"}
            ${"Tadk @gmail.com"}
            ${"t adk@gmail.com"}
          `(
            "should indicate that $registerEmail is not valid email",
            async ({ registerEmail }) => {
              await expect(async () =>
                registerNewcomer.createNewAccount(
                  { ...registerForm, email: registerEmail },
                  STAFF,
                  oidcId,
                ),
              ).rejects.toThrow(RegistrationError);
            },
          );
        });

        describe("when email is already used by an existing account", () => {
          it("should reject without overwriting the existing account", async () => {
            await registerNewcomer.createNewAccount(
              registerForm,
              membership,
              oidcId,
            );

            await expect(async () =>
              registerNewcomer.createNewAccount(
                {
                  ...registerForm,
                  email: email.toUpperCase(),
                  firstName: "Attacker",
                },
                membership,
                "zitadel-attacker",
              ),
            ).rejects.toThrow(EmailAlreadyUsed);

            expect(newcomerRepository.registrees).toHaveLength(1);
            expect(newcomerRepository.registrees[0].firstName).toBe(firstName);
            expect(newcomerRepository.registrees[0].oidcId).toBe(oidcId);
          });
        });
      },
    );

    describe.each`
      membership   | registerForm
      ${STAFF}     | ${staffRegisterFormData}
      ${VOLUNTEER} | ${volunteerRegisterFormData}
    `(
      "when receiving a $membership new account registration without password",
      ({ membership, registerForm }) => {
        it("should reject the registration", async () => {
          await expect(async () =>
            registerNewcomer.createNewAccount(
              { ...registerForm, password: "" },
              membership,
              oidcId,
            ),
          ).rejects.toThrow(RegistrationError);
        });
      },
    );
  });

  describe("Checking email availability", () => {
    it("should resolve when email is not used", async () => {
      await expect(
        registerNewcomer.ensureEmailIsAvailable(email),
      ).resolves.toBeUndefined();
    });

    it("should reject with EmailAlreadyUsed when email is already taken", async () => {
      await registerNewcomer.createNewAccount(
        volunteerRegisterFormForNewAccount,
        VOLUNTEER,
        oidcId,
      );

      await expect(
        registerNewcomer.ensureEmailIsAvailable(`  ${email.toUpperCase()}  `),
      ).rejects.toThrow(EmailAlreadyUsed);
    });
  });

  describe("Upserting an existing OIDC account", () => {
    describe.each`
      membership   | registerForm
      ${STAFF}     | ${staffRegisterFormData}
      ${VOLUNTEER} | ${volunteerRegisterFormData}
    `(
      "when receiving a valid $membership registration without password required",
      ({ membership, registerForm }) => {
        it("should create the associated newcomer without password", async () => {
          const newcomer = await registerNewcomer.upsertExistingAccount(
            registerForm,
            membership,
            { oidcId },
          );

          const expectedRegistree = { ...registerForm, id: 1 };
          const expectedNewcomer = { ...expectedRegistree, membership };
          expect(newcomer).toStrictEqual(expectedNewcomer);
          expect(newcomer).not.toHaveProperty("password");
          expect(newcomerRepository.registrees).toContainEqual({
            ...expectedRegistree,
            oidcId,
          });
        });

        it("should update the existing newcomer when matching id is provided", async () => {
          const created = await registerNewcomer.upsertExistingAccount(
            registerForm,
            membership,
            { oidcId },
          );

          const updated = await registerNewcomer.upsertExistingAccount(
            {
              ...registerForm,
              firstName: "Noel",
              email: "new-email@example.com",
            },
            membership,
            { oidcId, id: created.id },
          );

          expect(updated.id).toBe(created.id);
          expect(updated.firstName).toBe("Noel");
          expect(updated.email).toBe("new-email@example.com");
          expect(newcomerRepository.registrees).toHaveLength(1);
        });

        it("should update the existing newcomer when matching oidcId is provided", async () => {
          const created = await registerNewcomer.upsertExistingAccount(
            registerForm,
            membership,
            { oidcId },
          );

          const updated = await registerNewcomer.upsertExistingAccount(
            { ...registerForm, firstName: "Lea" },
            membership,
            { oidcId },
          );

          expect(updated.id).toBe(created.id);
          expect(updated.firstName).toBe("Lea");
          expect(newcomerRepository.registrees).toHaveLength(1);
        });
      },
    );
  });
});
