import { KARNA, TECKOS } from "@overbookd/team-code";
import { beforeEach, describe, expect, it } from "vitest";
import { InMemoryAccounts } from "./accounts.inmemory";
import type { MemberRegistered, Membership, Registree } from "./newcomer";
import { STAFF, VOLUNTEER } from "./newcomer";
import { InMemoryNewcomerRepository } from "./newcomer-repository.inmemory";
import type {
  ExistingAccountFulfilledRegistration,
  FulfilledRegistration,
  NewAccountFulfilledRegistration,
  Teams,
} from "./register-form/fulfilled-registration";
import { accountStatuses } from "./register-form/fulfilled-registration";
import {
  AccountAlreadyExists,
  NotNewAccountRegistration,
  RegistrationAlreadyCompleted,
  RegistrationError,
} from "./register-form/registration.error";
import { LOGIN_REQUIRED, RegisterNewcomer } from "./register-newcomer";

const email = "test@example.com";
const firstName = "Titouan";
const lastName = "Moula";
const password = "P4ssW0rd123^";
const mobilePhone = "+33601020304";
const birthDate = new Date("2000-01-01");
const comment = "Vous etes les meilleurs ! <3";
const teams: Teams = [KARNA, TECKOS];
const nickname = "Shagou";

const staffRegisterFormForNewAccount: NewAccountFulfilledRegistration = {
  status: accountStatuses.NEW,
  lastName,
  firstName,
  mobilePhone,
  password,
  comment,
  birthDate,
  teams,
  nickname,
  email,
  hasApprovedEULA: true,
};

const volunteerRegisterFormForNewAcccount: FulfilledRegistration = {
  ...staffRegisterFormForNewAccount,
  hasSignedVolunteerCharter: true,
};

const staffRegisterFormData = {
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
const staffRegisterFormForExistingAccount: ExistingAccountFulfilledRegistration =
  { ...staffRegisterFormData, status: accountStatuses.EXISTING };

const volunteerRegisterFormData = {
  ...staffRegisterFormData,
  hasSignedVolunteerCharter: true,
};
const volunteerRegisterFormForExistingAccount: ExistingAccountFulfilledRegistration =
  { ...volunteerRegisterFormData, status: accountStatuses.EXISTING };

let registerNewcomer: RegisterNewcomer;
let newcomerRepository: InMemoryNewcomerRepository;
let accounts: InMemoryAccounts;

function registeredNewcomer(
  registration: MemberRegistered | typeof LOGIN_REQUIRED,
): MemberRegistered {
  if (registration === LOGIN_REQUIRED) {
    throw new Error("Newcomer should be registered");
  }
  return registration;
}

const newcomerAccount = { email, accountId: "newcomer-account" };

describe("Register newcomer", () => {
  describe("Form validation and storage", () => {
    beforeEach(() => {
      newcomerRepository = new InMemoryNewcomerRepository();
      accounts = new InMemoryAccounts();
      registerNewcomer = new RegisterNewcomer(newcomerRepository, accounts);
    });
    describe.each`
      membership   | registerForm
      ${STAFF}     | ${staffRegisterFormForNewAccount}
      ${VOLUNTEER} | ${volunteerRegisterFormForNewAcccount}
    `(
      "when receiving a valid $membership registration with password required",
      ({ membership, registerForm }) => {
        it("should register the associated newcomer", async () => {
          const newcomer = registeredNewcomer(
            await registerNewcomer.withNewAccount(registerForm, membership),
          );
          const { password, status, ...personalData } = registerForm;
          const expectedRegistree = { ...personalData, id: 1 };
          const expectedNewcomer = { ...expectedRegistree, membership };
          expect(newcomer).toStrictEqual(expectedNewcomer);
          expect(newcomerRepository.registrees).toContainEqual(
            expectedRegistree,
          );
        });
        it("should create a login account linked to the newcomer", async () => {
          await registerNewcomer.withNewAccount(registerForm, membership);
          expect(accounts.created).toStrictEqual([email]);
          expect(newcomerRepository.accountIdOf(1)).toBe(`account-${email}`);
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
              const { email } = registeredNewcomer(
                await registerNewcomer.withNewAccount(form, membership),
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
              registerNewcomer.withNewAccount(firstForm, membership),
              registerNewcomer.withNewAccount(secondForm, membership),
            ]);
            expect(registeredNewcomer(firstNewcomer).id).not.toBe(
              registeredNewcomer(secondNewcomer).id,
            );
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
                registerNewcomer.withNewAccount(
                  { ...registerForm, email: registerEmail },
                  STAFF,
                ),
              ).rejects.toThrow(RegistrationError);
            },
          );
        });
      },
    );
    describe.each`
      membership   | registerForm
      ${STAFF}     | ${staffRegisterFormForExistingAccount}
      ${VOLUNTEER} | ${volunteerRegisterFormForExistingAccount}
    `(
      "when receiving a valid $membership registration without password required",
      ({ membership, registerForm }) => {
        it("should register the associated newcomer without password", async () => {
          const newcomer = await registerNewcomer.withExistingAccount(
            newcomerAccount,
            registerForm,
            membership,
          );

          const { status, ...personalData } = registerForm;
          const expectedRegistree = { ...personalData, id: 1 };
          const expectedNewcomer = { ...expectedRegistree, membership };
          expect(newcomer).toStrictEqual(expectedNewcomer);
          expect(newcomer).not.toHaveProperty("password");
          expect(newcomerRepository.registrees).toContainEqual(
            expectedRegistree,
          );
        });
        it("should ignore provided password", async () => {
          const formWithPassword = { ...registerForm, password };
          const newcomer = await registerNewcomer.withExistingAccount(
            newcomerAccount,
            formWithPassword,
            membership,
          );

          const { status, ...personalData } = registerForm;
          const expectedRegistree = { ...personalData, id: 1 };
          const expectedNewcomer = { ...expectedRegistree, membership };
          expect(newcomer).toStrictEqual(expectedNewcomer);
          expect(newcomer).not.toHaveProperty("password");
          expect(newcomerRepository.registrees).toContainEqual(
            expectedRegistree,
          );
        });
      },
    );
    describe.each`
      membership   | registerForm
      ${STAFF}     | ${{ ...staffRegisterFormData, status: accountStatuses.NEW }}
      ${VOLUNTEER} | ${{ ...volunteerRegisterFormData, status: accountStatuses.NEW }}
    `(
      "when receiving a $membership registration without password while password is required",
      ({ membership, registerForm }) => {
        it("should reject the registration", async () => {
          await expect(async () =>
            registerNewcomer.withNewAccount(registerForm, membership),
          ).rejects.toThrow(RegistrationError);
          expect(accounts.created).toStrictEqual([]);
        });
      },
    );
  });

  describe("Protection of existing members", () => {
    const noel: Registree = {
      id: 1,
      email: "Noel@Example.com",
      firstName: "Noel",
      lastName: "Ertsemud",
      mobilePhone: "+33611223344",
      birthDate: new Date("1998-05-12"),
      comment: "Toujours là pour aider",
      teams: [KARNA],
    };
    const lea: Registree = {
      id: 2,
      email: "lea@example.com",
      firstName: "Lea",
      lastName: "Mauyno",
      mobilePhone: "+33622334455",
      birthDate: new Date("2001-09-30"),
      teams: [],
    };
    const julie: Registree = {
      id: 3,
      email: "julie@example.com",
      firstName: "Julie",
      lastName: "Ferrand",
      mobilePhone: "+33633445566",
      birthDate: new Date("1999-02-14"),
      teams: [TECKOS],
    };
    const leasAccountId = "lea-account";
    const juliesAccountId = "julie-account";
    const noelsAccountId = `account-${noel.email.toLowerCase()}`;

    const newAccountFormFor = (
      targetEmail: string,
    ): NewAccountFulfilledRegistration => ({
      ...staffRegisterFormForNewAccount,
      email: targetEmail,
    });

    beforeEach(() => {
      const julieAlreadyRegistered = [julie.id];
      newcomerRepository = new InMemoryNewcomerRepository(
        [
          noel,
          { ...lea, accountId: leasAccountId },
          { ...julie, accountId: juliesAccountId },
        ],
        julieAlreadyRegistered,
      );
      accounts = new InMemoryAccounts([lea.email]);
      registerNewcomer = new RegisterNewcomer(newcomerRepository, accounts);
    });

    describe("when someone registers a new account with lea's email, who already has a login", () => {
      it("should reject the registration", async () => {
        await expect(
          registerNewcomer.withNewAccount(newAccountFormFor(lea.email), STAFF),
        ).rejects.toThrow(AccountAlreadyExists);
      });
      it("should neither create a login nor change lea's profile", async () => {
        await registerNewcomer
          .withNewAccount(newAccountFormFor(lea.email), STAFF)
          .catch(() => undefined);
        expect(accounts.created).toStrictEqual([]);
        expect(newcomerRepository.registrees).toStrictEqual([noel, lea, julie]);
      });
    });

    describe("when someone registers a new account with julie's email, whose login is linked but not found by email", () => {
      it("should reject the registration", async () => {
        await expect(
          registerNewcomer.withNewAccount(
            newAccountFormFor(julie.email),
            STAFF,
          ),
        ).rejects.toThrow(AccountAlreadyExists);
      });
      it("should keep julie linked to her own login", async () => {
        await registerNewcomer
          .withNewAccount(newAccountFormFor(julie.email), STAFF)
          .catch(() => undefined);
        expect(accounts.created).toStrictEqual([]);
        expect(newcomerRepository.accountIdOf(julie.id)).toBe(juliesAccountId);
      });
    });

    describe("when noel, a member from before logins stored with upper chars in his email, registers a new account", () => {
      it.each`
        membership
        ${STAFF}
        ${VOLUNTEER}
      `(
        "should ask him to log in to complete his $membership registration",
        async ({ membership }: { membership: Membership }) => {
          const registration = await registerNewcomer.withNewAccount(
            {
              ...volunteerRegisterFormForNewAcccount,
              email: "noel@example.com",
            },
            membership,
          );
          expect(registration).toBe(LOGIN_REQUIRED);
        },
      );
      it("should create his login and link it to his member account", async () => {
        await registerNewcomer.withNewAccount(
          newAccountFormFor("noel@example.com"),
          STAFF,
        );
        expect(accounts.created).toStrictEqual(["noel@example.com"]);
        expect(newcomerRepository.accountIdOf(noel.id)).toBe(noelsAccountId);
      });
      it("should not change his profile", async () => {
        await registerNewcomer.withNewAccount(
          newAccountFormFor("noel@example.com"),
          STAFF,
        );
        expect(newcomerRepository.registrees).toStrictEqual([noel, lea, julie]);
      });
      describe("when he completes his registration once logged in", () => {
        it("should update his own member instead of creating another one", async () => {
          await registerNewcomer.withNewAccount(
            newAccountFormFor("noel@example.com"),
            STAFF,
          );
          const noelsLogin = {
            email: "noel@example.com",
            accountId: noelsAccountId,
          };
          const registree = await registerNewcomer.withExistingAccount(
            noelsLogin,
            staffRegisterFormForExistingAccount,
            STAFF,
          );

          expect(registree.id).toBe(noel.id);
          expect(registree.email).toBe("noel@example.com");
          expect(newcomerRepository.registrees).toHaveLength(3);
        });
      });
    });

    describe("when someone sends an existing account registration without being logged in", () => {
      it("should reject the registration", async () => {
        await expect(
          registerNewcomer.withNewAccount(
            { ...staffRegisterFormForExistingAccount, email: noel.email },
            STAFF,
          ),
        ).rejects.toThrow(NotNewAccountRegistration);
      });
      it("should neither create a login nor change noel's profile", async () => {
        await registerNewcomer
          .withNewAccount(
            { ...staffRegisterFormForExistingAccount, email: noel.email },
            STAFF,
          )
          .catch(() => undefined);
        expect(accounts.created).toStrictEqual([]);
        expect(newcomerRepository.registrees).toStrictEqual([noel, lea, julie]);
      });
    });

    describe("when noel registers a new account with an invalid form", () => {
      it("should create no login", async () => {
        const invalidForm = {
          ...newAccountFormFor(noel.email),
          hasApprovedEULA: false,
        };
        await expect(
          registerNewcomer.withNewAccount(invalidForm, STAFF),
        ).rejects.toThrow(RegistrationError);
        expect(accounts.created).toStrictEqual([]);
      });
    });

    describe("when lea, logged in, registers with noel's email in her form", () => {
      it("should register lea with her own email", async () => {
        const leasLogin = {
          email: lea.email,
          accountId: leasAccountId,
          memberId: lea.id,
        };
        const registree = await registerNewcomer.withExistingAccount(
          leasLogin,
          { ...staffRegisterFormForExistingAccount, email: noel.email },
          STAFF,
        );

        expect(registree.id).toBe(lea.id);
        expect(registree.email).toBe(lea.email);
        expect(newcomerRepository.registrees).toContainEqual(noel);
      });
    });

    describe("when lea, logged in without a known member, uses julie's email as her login email", () => {
      it("should reject the registration", async () => {
        const loginWithJuliesEmail = {
          email: julie.email,
          accountId: leasAccountId,
        };
        await expect(
          registerNewcomer.withExistingAccount(
            loginWithJuliesEmail,
            staffRegisterFormForExistingAccount,
            STAFF,
          ),
        ).rejects.toThrow(AccountAlreadyExists);
        expect(newcomerRepository.registrees).toContainEqual(julie);
      });
    });

    describe("when julie, already registered, registers again", () => {
      it("should reject the registration", async () => {
        const juliesLogin = {
          email: julie.email,
          accountId: juliesAccountId,
          memberId: julie.id,
        };
        await expect(
          registerNewcomer.withExistingAccount(
            juliesLogin,
            staffRegisterFormForExistingAccount,
            STAFF,
          ),
        ).rejects.toThrow(RegistrationAlreadyCompleted);
        expect(newcomerRepository.registrees).toContainEqual(julie);
      });
    });
  });
});
