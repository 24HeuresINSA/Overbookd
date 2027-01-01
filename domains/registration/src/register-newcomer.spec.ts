import { KARNA, TECKOS } from "@overbookd/team-code";
import { beforeEach, describe, expect, it } from "vitest";
import { STAFF, VOLUNTEER } from "./newcomer";
import { InMemoryNewcomerRepository } from "./newcomer-repository.inmemory";
import { InMemoryOidcAccounts } from "./oidc-accounts.inmemory";
import type {
  BaseFulfilledRegistration,
  Teams,
} from "./register-form/fulfilled-registration";
import {
  AlreadyHasApplication,
  AlreadyRegistered,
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
let oidcAccounts: InMemoryOidcAccounts;

describe("Register newcomer", () => {
  beforeEach(() => {
    newcomerRepository = new InMemoryNewcomerRepository();
    oidcAccounts = new InMemoryOidcAccounts();
    registerNewcomer = new RegisterNewcomer(newcomerRepository, oidcAccounts);
  });

  describe("Creating a new account", () => {
    describe.each`
      membership   | registerForm
      ${STAFF}     | ${staffRegisterFormForNewAccount}
      ${VOLUNTEER} | ${volunteerRegisterFormForNewAccount}
    `(
      "when receiving a valid $membership registration with password required",
      ({ membership, registerForm }) => {
        it("should create the OIDC account then register the newcomer with its oidcId", async () => {
          const newcomer = await registerNewcomer.createNewAccount(
            registerForm,
            membership,
          );
          const { password: _password, ...personalData } = registerForm;
          const expectedRegistree = { ...personalData, id: 1 };
          const expectedNewcomer = { ...expectedRegistree, membership };
          expect(newcomer).toStrictEqual(expectedNewcomer);
          expect(oidcAccounts.accounts).toHaveLength(1);
          expect(newcomerRepository.registrees).toContainEqual({
            ...expectedRegistree,
            oidcId: oidcAccounts.accounts[0].oidcId,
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
              );
              expect(email).toBe(expectedEmail);
              expect(oidcAccounts.accounts[0].email).toBe(expectedEmail);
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
              registerNewcomer.createNewAccount(firstForm, membership),
              registerNewcomer.createNewAccount(secondForm, membership),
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
            "should reject $registerEmail without creating an OIDC account",
            async ({ registerEmail }) => {
              await expect(async () =>
                registerNewcomer.createNewAccount(
                  { ...registerForm, email: registerEmail },
                  STAFF,
                ),
              ).rejects.toThrow(RegistrationError);

              expect(oidcAccounts.accounts).toHaveLength(0);
              expect(newcomerRepository.registrees).toHaveLength(0);
            },
          );
        });

        describe("when email is already used in Overbookd without an OIDC account", () => {
          it("should reject with EmailAlreadyUsed before creating an OIDC account and without overwriting Overbookd", async () => {
            newcomerRepository = new InMemoryNewcomerRepository([
              { ...staffRegisterFormData, id: 1, oidcId: "" },
            ]);
            registerNewcomer = new RegisterNewcomer(
              newcomerRepository,
              oidcAccounts,
            );

            await expect(async () =>
              registerNewcomer.createNewAccount(
                {
                  ...registerForm,
                  email: email.toUpperCase(),
                  firstName: "Attacker",
                },
                membership,
              ),
            ).rejects.toThrow(EmailAlreadyUsed);

            expect(oidcAccounts.accounts).toHaveLength(0);
            expect(newcomerRepository.registrees).toHaveLength(1);
            expect(newcomerRepository.registrees[0].firstName).toBe(firstName);
          });
        });

        describe("when email is already used in OIDC", () => {
          it("should reject with EmailAlreadyUsed without writing to Overbookd", async () => {
            oidcAccounts = new InMemoryOidcAccounts([
              {
                oidcId: "existing-oidc-1",
                email,
                firstName: "Lea",
                lastName: "Existing",
                mobilePhone,
                birthDate,
              },
            ]);
            registerNewcomer = new RegisterNewcomer(
              newcomerRepository,
              oidcAccounts,
            );

            await expect(async () =>
              registerNewcomer.createNewAccount(
                { ...registerForm, firstName: "Attacker" },
                membership,
              ),
            ).rejects.toThrow(EmailAlreadyUsed);

            expect(newcomerRepository.registrees).toHaveLength(0);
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
        it("should reject without creating an OIDC account", async () => {
          await expect(async () =>
            registerNewcomer.createNewAccount(
              { ...registerForm, password: "" },
              membership,
            ),
          ).rejects.toThrow(RegistrationError);

          expect(oidcAccounts.accounts).toHaveLength(0);
          expect(newcomerRepository.registrees).toHaveLength(0);
        });
      },
    );
  });

  describe("Upserting an existing OIDC account", () => {
    const existingOidcId = "oidc-existing-1";

    beforeEach(() => {
      oidcAccounts = new InMemoryOidcAccounts([
        {
          oidcId: existingOidcId,
          email,
          firstName: "Old",
          lastName: "Name",
          mobilePhone,
          birthDate,
        },
      ]);
      registerNewcomer = new RegisterNewcomer(newcomerRepository, oidcAccounts);
    });

    describe.each`
      membership   | registerForm
      ${STAFF}     | ${staffRegisterFormData}
      ${VOLUNTEER} | ${volunteerRegisterFormData}
    `(
      "when receiving a valid $membership registration without password required",
      ({ membership, registerForm }) => {
        it("should update the OIDC profile and create the Overbookd newcomer", async () => {
          const newcomer = await registerNewcomer.upsertExistingAccount(
            registerForm,
            membership,
            { oidcId: existingOidcId },
          );

          const expectedRegistree = { ...registerForm, id: 1 };
          const expectedNewcomer = { ...expectedRegistree, membership };
          expect(newcomer).toStrictEqual(expectedNewcomer);
          expect(newcomer).not.toHaveProperty("password");
          expect(oidcAccounts.accounts[0].firstName).toBe(firstName);
          expect(newcomerRepository.registrees).toContainEqual({
            ...expectedRegistree,
            oidcId: existingOidcId,
          });
        });

        it("should update the existing newcomer when matching id is provided", async () => {
          const created = await registerNewcomer.upsertExistingAccount(
            registerForm,
            membership,
            { oidcId: existingOidcId },
          );

          const updated = await registerNewcomer.upsertExistingAccount(
            {
              ...registerForm,
              firstName: "Noel",
              email: "new-email@example.com",
            },
            membership,
            { oidcId: existingOidcId, id: created.id },
          );

          expect(updated.id).toBe(created.id);
          expect(updated.firstName).toBe("Noel");
          expect(updated.email).toBe("new-email@example.com");
          expect(oidcAccounts.accounts[0].firstName).toBe("Noel");
          expect(newcomerRepository.registrees).toHaveLength(1);
        });

        it("should update the existing newcomer when matching oidcId is provided", async () => {
          const created = await registerNewcomer.upsertExistingAccount(
            registerForm,
            membership,
            { oidcId: existingOidcId },
          );

          const updated = await registerNewcomer.upsertExistingAccount(
            { ...registerForm, firstName: "Lea" },
            membership,
            { oidcId: existingOidcId },
          );

          expect(updated.id).toBe(created.id);
          expect(updated.firstName).toBe("Lea");
          expect(oidcAccounts.accounts[0].firstName).toBe("Lea");
          expect(newcomerRepository.registrees).toHaveLength(1);
        });
      },
    );

    it("should reject an invalid form before calling OIDC update", async () => {
      await expect(
        registerNewcomer.upsertExistingAccount(
          { ...volunteerRegisterFormData, hasApprovedEULA: false },
          VOLUNTEER,
          { oidcId: existingOidcId },
        ),
      ).rejects.toThrow(RegistrationError);

      expect(oidcAccounts.accounts[0].firstName).toBe("Old");
      expect(newcomerRepository.registrees).toHaveLength(0);
    });

    it("should not write to Overbookd when OIDC update fails", async () => {
      await expect(
        registerNewcomer.upsertExistingAccount(
          volunteerRegisterFormData,
          VOLUNTEER,
          { oidcId: "unknown-oidc-id" },
        ),
      ).rejects.toThrow();

      expect(newcomerRepository.registrees).toHaveLength(0);
    });

    it("should reject an already enrolled user before calling OIDC update or Overbookd upsert", async () => {
      newcomerRepository = new InMemoryNewcomerRepository([
        { ...volunteerRegisterFormData, id: 1, oidcId: existingOidcId },
      ]);
      registerNewcomer = new RegisterNewcomer(newcomerRepository, oidcAccounts);

      await expect(
        registerNewcomer.upsertExistingAccount(
          { ...volunteerRegisterFormData, firstName: "Modified" },
          VOLUNTEER,
          { oidcId: existingOidcId, id: 1, isEnrolled: true },
        ),
      ).rejects.toThrow(AlreadyRegistered);

      expect(oidcAccounts.accounts[0].firstName).toBe("Old");
      expect(newcomerRepository.registrees[0].firstName).toBe(firstName);
    });

    it("should reject a user with a current-edition application before calling OIDC update or Overbookd upsert", async () => {
      newcomerRepository = new InMemoryNewcomerRepository(
        [{ ...volunteerRegisterFormData, id: 1, oidcId: existingOidcId }],
        [1],
      );
      registerNewcomer = new RegisterNewcomer(newcomerRepository, oidcAccounts);

      await expect(
        registerNewcomer.upsertExistingAccount(
          { ...volunteerRegisterFormData, firstName: "Modified" },
          VOLUNTEER,
          { oidcId: existingOidcId, id: 1, isEnrolled: false },
        ),
      ).rejects.toThrow(AlreadyHasApplication);

      expect(oidcAccounts.accounts[0].firstName).toBe("Old");
      expect(newcomerRepository.registrees[0].firstName).toBe(firstName);
    });

    it("should allow an admin without an Overbookd account (no id) to register even when isEnrolled is true", async () => {
      const newcomer = await registerNewcomer.upsertExistingAccount(
        staffRegisterFormData,
        STAFF,
        { oidcId: existingOidcId, isEnrolled: true },
      );

      expect(newcomer.id).toBe(1);
      expect(oidcAccounts.accounts[0].firstName).toBe(firstName);
      expect(newcomerRepository.registrees).toHaveLength(1);
    });
  });

  describe("Upserting directly from OIDC (e.g. guest auto-registration)", () => {
    it("should upsert Overbookd without calling OIDC update", async () => {
      const newcomer = await registerNewcomer.upsertFromOidc(
        staffRegisterFormData,
        STAFF,
        { oidcId: "guest-oidc-1" },
      );

      expect(newcomer.id).toBe(1);
      expect(newcomer.membership).toBe(STAFF);
      expect(newcomerRepository.registrees).toHaveLength(1);
      expect(newcomerRepository.registrees[0].oidcId).toBe("guest-oidc-1");
    });
  });
});
