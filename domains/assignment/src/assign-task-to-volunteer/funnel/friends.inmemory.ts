import { Period } from "@overbookd/time";
import { AssignableVolunteer } from "../assignable-volunteer";
import { Friends } from "./planning";

export class InMemoryFriends implements Friends {
  constructor(
    private friends: Map<AssignableVolunteer["id"], AssignableVolunteer[]>,
  ) {}

  availableDuringWith(
    _period: Period,
    volunteer: AssignableVolunteer["id"],
  ): Promise<AssignableVolunteer[]> {
    return Promise.resolve(this.friends.get(volunteer) ?? []);
  }
}
