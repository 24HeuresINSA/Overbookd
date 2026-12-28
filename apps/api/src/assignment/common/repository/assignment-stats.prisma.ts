import { Charisma } from "@overbookd/charisma";
import { Category } from "@overbookd/festival-event-constants";
import {
  AssignmentStat,
  AssignmentStats,
  VolunteerWithAssignmentStats,
} from "@overbookd/http";
import { BE_AFFECTED } from "@overbookd/permission";
import { Period } from "@overbookd/time";
import {
  CHARISMA_PERIOD,
  selectAvailabilities,
  selectCharisma,
} from "../../../common/query/charisma.query";
import { IS_NOT_DELETED } from "../../../common/query/not-deleted.query";
import {
  hasPermission,
  USER_IDENTIFIER,
} from "../../../common/query/user.query";
import { PrismaService } from "../../../prisma.service";
import { AssignmentStatsRepository } from "../assignment.service";
import {
  DatabaseAssignmentWithTaskCategory,
  DatabaseVolunteerAssignmentStatWithAssignees,
  selectAssignmentStats,
} from "./assignment-stats.query";
import {
  getFriendCount,
  selectFriendForCount,
  selectRequestorForCount,
  selectUserFriendsForCount,
} from "./friend.query";
import { isAssignedToOnExistingTask } from "./planning.query";

export class PrismaAssignmentStats implements AssignmentStatsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getForAll(): Promise<VolunteerWithAssignmentStats[]> {
    const [volunteers, charismaPeriods, assignmentStats] = await Promise.all([
      this.prisma.orm.User.select(...USER_IDENTIFIER)
        .where(IS_NOT_DELETED)
        .where(hasPermission(BE_AFFECTED))
        .where(({ availabilities }) => availabilities.some())
        .include("charismaEventParticipations", selectCharisma)
        .include("availabilities", selectAvailabilities)
        .include("friends", selectRequestorForCount)
        .include("friendRequestors", selectFriendForCount)
        .orderBy(({ id }) => id.asc())
        .all(),
      this.prisma.orm.CharismaPeriod.select(...CHARISMA_PERIOD).all(),
      this.prisma.orm.Assignment.with(selectAssignmentStats)
        .where(({ festivalTask }) => festivalTask.some(IS_NOT_DELETED))
        .all(),
    ]);

    const assignmentByUser = new Map<number, typeof assignmentStats>();
    for (const assignment of assignmentStats) {
      for (const assignee of assignment.assignees) {
        if (!assignmentByUser.has(assignee.userId)) {
          assignmentByUser.set(assignee.userId, []);
        }
        assignmentByUser.get(assignee.userId)!.push(assignment);
      }
    }

    return volunteers.map((volunteer) => {
      const assignments = assignmentByUser.get(volunteer.id) ?? [];

      const stats = formatAssignmentStats(assignments);
      const withFriendsAssignmentDuration =
        computeAssignmentWithFriendsDuration(volunteer.id, assignments);

      const friendCount = getFriendCount(volunteer);

      const charisma = Charisma.init()
        .addEvents(volunteer.charismaEventParticipations)
        .addAvailabilities(volunteer.availabilities, charismaPeriods)
        .calculate();

      return {
        ...volunteer,
        charisma,
        stats,
        withFriendsAssignmentDuration,
        friendCount,
      };
    });
  }

  async getForOne(volunteerId: number): Promise<AssignmentStats> {
    const [assignments, friends] = await Promise.all([
      this.prisma.orm.Assignment.with(selectAssignmentStats)
        .where(isAssignedToOnExistingTask(volunteerId))
        .all(),
      this.prisma.orm.User.with(selectUserFriendsForCount)
        .where({ id: volunteerId })
        .first(),
    ]);

    const stats = formatAssignmentStats(assignments);
    const withFriendsAssignmentDuration = computeAssignmentWithFriendsDuration(
      volunteerId,
      assignments,
    );
    const friendCount = getFriendCount(friends!);

    return { stats, withFriendsAssignmentDuration, friendCount };
  }
}

function formatAssignmentStats(
  assignments: DatabaseAssignmentWithTaskCategory[],
): AssignmentStat[] {
  const map = new Map<Category, number>();
  for (const assignment of assignments) {
    const category = assignment.festivalTask.category!;
    const duration = Period.init(assignment).duration.inMilliseconds;
    map.set(category, (map.get(category) ?? 0) + duration);
  }
  return [...map.entries()].map(([category, duration]) => ({
    category,
    duration,
  }));
}

function computeAssignmentWithFriendsDuration(
  volunteerId: number,
  assignments: DatabaseVolunteerAssignmentStatWithAssignees[],
): number {
  return assignments.reduce((duration, assignment) => {
    const hasFriendsAssigned = assignment.assignees.some((assignee) => {
      const { friends, friendRequestors } = assignee.personalData;
      return (
        friends.some(({ requestorId }) => requestorId === volunteerId) ||
        friendRequestors.some(({ friendId }) => friendId === volunteerId)
      );
    });

    if (!hasFriendsAssigned) return duration;
    return duration + Period.init(assignment).duration.inMilliseconds;
  }, 0);
}
