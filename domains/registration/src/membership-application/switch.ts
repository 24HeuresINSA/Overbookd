import { Candidate, Candidates, CurrentEdition } from "./candidates.js";
import { AlreadyCandidateForMembership } from "./candidature.error.js";
import { Membership } from "../newcomer.js";

export class SwitchMembershipApplication {
  constructor(
    private readonly candidates: Candidates,
    private readonly currentEdition: CurrentEdition,
  ) {}

  async applyOne(
    id: Candidate["id"],
    membership: Membership,
    newMembership: Membership,
  ): Promise<void> {
    const edition = this.currentEdition();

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
