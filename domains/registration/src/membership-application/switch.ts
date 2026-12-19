import { Edition } from "@overbookd/time";
import { Membership } from "../newcomer";
import { Candidate, Candidates } from "./candidates";
import { AlreadyCandidateForMembership } from "./candidature.error";

export class SwitchMembershipApplication {
  constructor(private readonly candidates: Candidates) {}

  async applyOne(
    id: Candidate["id"],
    membership: Membership,
    newMembership: Membership,
  ): Promise<void> {
    const edition = Edition.current;

    const isCandidate = await this.candidates.isCandidate(
      id,
      edition,
      newMembership,
    );
    if (isCandidate) throw new AlreadyCandidateForMembership(newMembership);

    await this.candidates.switchApplicationMembership(
      id,
      edition,
      membership,
      newMembership,
    );
    return this.candidates.cancelRejection(id, edition, newMembership);
  }
}
