import { beforeEach, describe, expect, it } from "vitest";
import { HARD, VIEUX } from "@overbookd/team-code";
import { Member, PayContribution } from "./pay-contribution.js";
import { EXPIRATION_DATE } from "./contribute.js";
import { InMemoryPayContributions } from "./pay-contributions.inmemory.js";
import {
  HAS_ALREADY_PAYED_ERROR_MESSAGE,
  NOT_ALLOWED_TO_PAY_CONTRIBUTION_ERROR_MESSAGE,
} from "./pay-contribution.error.js";
import { Edition, ONE_YEAR_IN_MS } from "@overbookd/time";
import { PAY_CONTRIBUTION } from "@overbookd/permission";
import { Contribution, DONATOR, MEMBER } from "../contribution.js";

const lea: Member = {
  id: 1,
  firstName: "Léa",
  lastName: "Mauyno",
  nickname: "Shogosse",
  permissions: [PAY_CONTRIBUTION],
  teams: [],
  email: "lea.mauyno@example.com",
};
const noel: Member = {
  id: 2,
  firstName: "Noël",
  lastName: "Ertsemud",
  permissions: [PAY_CONTRIBUTION],
  teams: [HARD, VIEUX],
  email: "noel.ertsemud@example.com",
};
const tatouin: Member = {
  id: 3,
  firstName: "Tatouin",
  lastName: "Jesoph",
  permissions: [],
  teams: [VIEUX],
  email: "tatouin.jesoph@example.com",
};
const adherents: Member[] = [lea, noel, tatouin];

const contributions: Contribution[] = [
  {
    adherentId: lea.id,
    type: MEMBER,
    edition: 48,
    paymentDate: new Date(2022, 8, 1),
    expirationDate: new Date(2023, 7, 31),
  },
  {
    adherentId: noel.id,
    type: DONATOR,
    edition: 48,
    paymentDate: new Date(2022, 10, 20),
    expirationDate: new Date(2023, 7, 31),
  },
  {
    adherentId: noel.id,
    type: MEMBER,
    edition: Edition.current,
    paymentDate: new Date(2023, 9, 12),
    expirationDate: new Date(2024, 7, 31),
  },
];

describe("Pay contribution", () => {
  let payContribution: PayContribution;
  let contributionRepository: InMemoryPayContributions;

  describe("when adherent is paying his contribution", () => {
    beforeEach(() => {
      contributionRepository = new InMemoryPayContributions(
        contributions,
        adherents,
      );
      payContribution = new PayContribution(
        contributionRepository,
        () => Edition.current,
      );
    });

    describe("when adherent has not already payed his contribution", () => {
      describe("when non adherent try to pay a contribution", () => {
        it("should indicate that non adherent is not allowed to pay contribution", async () => {
          const contributionForm = {
            adherentId: tatouin.id,
            type: MEMBER,
          } as const;
          await expect(
            async () => await payContribution.for(contributionForm),
          ).rejects.toThrow(NOT_ALLOWED_TO_PAY_CONTRIBUTION_ERROR_MESSAGE);
        });
      });

      describe.each`
        adherentId | type
        ${lea.id}  | ${MEMBER}
        ${lea.id}  | ${DONATOR}
      `(
        "when adherent #$adherentId try to pay as $type",
        ({ adherentId, type }) => {
          const contributionForm = { adherentId, type };

          it(`should pay as ${type}`, async () => {
            const payedContribution =
              await payContribution.for(contributionForm);

            expect(payedContribution.type).toBe(type);
          });

          it("should have expiration date after payment date", async () => {
            const payedContribution =
              await payContribution.for(contributionForm);

            expect(payedContribution.expirationDate.getTime()).toBeGreaterThan(
              payedContribution.paymentDate.getTime(),
            );
          });

          it("should have expiration date before next edition", async () => {
            const payedContribution =
              await payContribution.for(contributionForm);

            const duration =
              payedContribution.expirationDate.getTime() -
              payedContribution.paymentDate.getTime();

            expect(duration).toBeLessThanOrEqual(ONE_YEAR_IN_MS);
          });

          it("should have expiration date on the last day of August", async () => {
            const payedContribution =
              await payContribution.for(contributionForm);
            const { month, day } = EXPIRATION_DATE;

            expect(payedContribution.expirationDate.getMonth()).toBe(month);
            expect(payedContribution.expirationDate.getDate()).toBe(day);
          });

          it("should save it as a new contribution", async () => {
            const payedContribution =
              await payContribution.for(contributionForm);

            expect(contributionRepository.has(payedContribution)).toBe(true);
          });
        },
      );
    });

    describe("when adherent has already payed his contribution", () => {
      const contribution = { adherentId: noel.id, type: DONATOR } as const;

      it("should indicate that adherent has already payed", async () => {
        await expect(
          async () => await payContribution.for(contribution),
        ).rejects.toThrow(HAS_ALREADY_PAYED_ERROR_MESSAGE);
      });
    });
  });

  describe("when manager is looking for adherents with contribution out-to-date", () => {
    beforeEach(() => {
      contributionRepository = new InMemoryPayContributions(
        contributions,
        adherents,
      );
      payContribution = new PayContribution(
        contributionRepository,
        () => Edition.current,
      );
    });

    it("should return adherents with contribution out-to-date", async () => {
      const adherents =
        await payContribution.findAdherentsWithContributionOutToDate();
      const { permissions, ...leaPersonalData } = lea;

      expect(adherents).toMatchObject([leaPersonalData]);
    });
  });
});
