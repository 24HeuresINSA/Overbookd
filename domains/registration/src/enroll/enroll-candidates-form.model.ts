import { Candidate } from "./enroll-candidates";
import { JoinableTeam } from "./joinable-team";

export type EnrollCandidatesForm = {
  candidates: Candidate[];
  team: JoinableTeam;
};
