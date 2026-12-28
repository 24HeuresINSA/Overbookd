import { AssignmentPreferenceType } from "@overbookd/preference";
import { Period } from "@overbookd/time";

export type Volunteer = {
  id: number;
  firstName: string;
  lastName: string;
  nickname?: string | null;
  charisma: number;
  comment?: string | null;
  note?: string | null;
  teams: string[];
  birthDate: Date;
  assignmentPreference: AssignmentPreferenceType;
};

export class FormatVolunteer {
  private constructor() {}

  static computeAssignmentDuration(assignments: Period[]): number {
    return assignments.reduce(
      (acc, assignment) => acc + assignment.duration.inMilliseconds,
      0,
    );
  }
}
