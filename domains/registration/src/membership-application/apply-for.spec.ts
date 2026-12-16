import { describe, expect, it } from "vitest";
import { Edition } from "@overbookd/time";
import { STAFF, VOLUNTEER } from "../newcomer.js";
import { InMemoryCandidates } from "./candidates.inmemory.js";
import { ApplyFor } from "./apply-for.js";
import { AlreadyCandidate } from "./candidature.error.js";
import {
  rejectedOlopStaffCandidate,
  lea,
  leaStaffCandidate,
  noel,
  noelCandidate,
  olop,
  oelCandidate,
  culCandidate,
  cul,
  rejectedDnamraCandidate,
  oel,
  dnamra,
} from "./candidate.test-utils.js";
import type { Candidate } from "./candidates.js";

const currentEdition = () => Edition.current;

describe("Apply for staff membership", () => {
  describe("when someone is applying for staff membership", () => {
    describe("and the candidate did NOT apply yet", () => {
      it("should be listed as staff candidate", async () => {
        const candidate = { id: 6 };
        const expectedCandidate: Candidate = {
          ...candidate,
          membership: STAFF,
          edition: Edition.current,
          isRejected: false,
          candidatedAt: expect.any(Date),
        };
        const candidates = new InMemoryCandidates([]);
        const applyFor = new ApplyFor(candidates, currentEdition);
        await applyFor.staff(candidate.id);
        expect(candidates.staffs).toContainEqual(expectedCandidate);
      });
    });

    describe("and the candidate has already applied for the current edition", () => {
      it("should indicate that the candidate has already applied fot this edition", async () => {
        const candidates = new InMemoryCandidates([leaStaffCandidate]);
        const applyFor = new ApplyFor(candidates, currentEdition);
        await expect(async () => applyFor.staff(lea.id)).rejects.toThrow(
          new AlreadyCandidate(STAFF),
        );
      });
    });

    describe("and the candidate has already applied for a previous edition", () => {
      it("should be listed as staff candidate", async () => {
        const expectedCandidate: Candidate = {
          ...noelCandidate,
          edition: Edition.current,
          candidatedAt: expect.any(Date),
        };
        const candidates = new InMemoryCandidates([noelCandidate]);
        const applyFor = new ApplyFor(candidates, currentEdition);
        await applyFor.staff(noel.id);
        expect(candidates.staffs).toContainEqual(expectedCandidate);
      });
    });

    describe("and the application for the current edition is rejected", () => {
      it("should indicate that the candidate has already applied fot this edition", async () => {
        const candidates = new InMemoryCandidates([rejectedOlopStaffCandidate]);
        const applyFor = new ApplyFor(candidates, currentEdition);
        await expect(async () => applyFor.staff(olop.id)).rejects.toThrow(
          new AlreadyCandidate(STAFF),
        );
      });
    });

    describe("and the candidated has already applied for a volunteer membership for the current edition", () => {
      it("should be listed as a staff candidate", async () => {
        const expectedCandidate: Candidate = {
          ...oelCandidate,
          membership: STAFF,
          edition: Edition.current,
          candidatedAt: expect.any(Date),
        };
        const candidates = new InMemoryCandidates([oelCandidate]);
        const applyFor = new ApplyFor(candidates, currentEdition);
        await applyFor.staff(oel.id);
        expect(candidates.staffs).toContainEqual(expectedCandidate);
      });
    });

    describe("and the candidated is already rejected for volunteer membership for for the current edition", () => {
      it("should be listed as a staff candidate", async () => {
        const expectedCandidate: Candidate = {
          ...rejectedDnamraCandidate,
          membership: STAFF,
          edition: Edition.current,
          isRejected: false,
          candidatedAt: expect.any(Date),
        };
        const candidates = new InMemoryCandidates([rejectedDnamraCandidate]);
        const applyFor = new ApplyFor(candidates, currentEdition);
        await applyFor.staff(dnamra.id);
        expect(candidates.staffs).toContainEqual(expectedCandidate);
      });
    });
  });
});

describe("Apply for volunteer membership", () => {
  describe("when someone is applying for volunteer membership", () => {
    describe("and the candidate did NOT apply yet", () => {
      it("should be listed as volunteer candidate", async () => {
        const candidate = { id: 6 };
        const expectedCandidate: Candidate = {
          ...candidate,
          membership: VOLUNTEER,
          edition: Edition.current,
          isRejected: false,
          candidatedAt: expect.any(Date),
        };
        const candidates = new InMemoryCandidates([]);
        const applyFor = new ApplyFor(candidates, currentEdition);
        await applyFor.volunteer(candidate.id);
        expect(candidates.volunteers).toContainEqual(expectedCandidate);
      });
    });

    describe("and the candidate has already applied for the current edition", () => {
      it("should indicate that the candidate has already applied fot this edition", async () => {
        const candidates = new InMemoryCandidates([oelCandidate]);
        const applyFor = new ApplyFor(candidates, currentEdition);
        await expect(async () =>
          applyFor.volunteer(oelCandidate.id),
        ).rejects.toThrow(new AlreadyCandidate(VOLUNTEER));
      });
    });

    describe("and the candidate has already applied for a previous edition", () => {
      it("should be listed as volunteer candidate", async () => {
        const expectedCandidate: Candidate = {
          ...culCandidate,
          edition: Edition.current,
          candidatedAt: expect.any(Date),
        };
        const candidates = new InMemoryCandidates([oelCandidate]);
        const applyFor = new ApplyFor(candidates, currentEdition);
        await applyFor.volunteer(cul.id);
        expect(candidates.volunteers).toContainEqual(expectedCandidate);
      });
    });

    describe("and the application for the current edition is rejected", () => {
      it("should indicate that the candidate has already applied fot this edition", async () => {
        const candidates = new InMemoryCandidates([rejectedDnamraCandidate]);
        const applyFor = new ApplyFor(candidates, currentEdition);
        await expect(async () =>
          applyFor.volunteer(rejectedDnamraCandidate.id),
        ).rejects.toThrow(new AlreadyCandidate(VOLUNTEER));
      });
    });

    describe("and the candidated has already applied for a staff membership for the current edition", () => {
      it("should be listed as a volunteer candidate", async () => {
        const expectedCandidate: Candidate = {
          ...noelCandidate,
          membership: VOLUNTEER,
          edition: Edition.current,
          candidatedAt: expect.any(Date),
        };
        const candidates = new InMemoryCandidates([noelCandidate]);
        const applyFor = new ApplyFor(candidates, currentEdition);
        await applyFor.volunteer(noel.id);
        expect(candidates.volunteers).toContainEqual(expectedCandidate);
      });
    });

    describe("and the candidated is already rejected for staff membership for the current edition", () => {
      it("should be listed as a volunteer candidate", async () => {
        const expectedCandidate: Candidate = {
          ...rejectedOlopStaffCandidate,
          membership: VOLUNTEER,
          edition: Edition.current,
          candidatedAt: expect.any(Date),
          isRejected: false,
        };
        const candidates = new InMemoryCandidates([rejectedOlopStaffCandidate]);
        const applyFor = new ApplyFor(candidates, currentEdition);
        await applyFor.volunteer(olop.id);
        expect(candidates.volunteers).toContainEqual(expectedCandidate);
      });
    });
  });
});
