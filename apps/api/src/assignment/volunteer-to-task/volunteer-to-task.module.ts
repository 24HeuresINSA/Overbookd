import { Module } from "@nestjs/common";
import { AssignVolunteerToTask } from "@overbookd/assignment";
import { PrismaModule } from "../../prisma.module";
import { PrismaService } from "../../prisma.service";
import { PrismaAssignmentFriends } from "./repository/assignment-friends.prisma";
import { PrismaAvailableAssignments } from "./repository/available-assignments.prisma";
import { PrismaVolunteers } from "./repository/volunteers.prisma";
import { VolunteerToTaskService } from "./volunteer-to-task.service";

@Module({
  providers: [
    {
      provide: PrismaVolunteers,
      useFactory: (prisma: PrismaService) => new PrismaVolunteers(prisma),
      inject: [PrismaService],
    },
    {
      provide: PrismaAvailableAssignments,
      useFactory: (prisma: PrismaService) =>
        new PrismaAvailableAssignments(prisma),
      inject: [PrismaService],
    },
    {
      provide: PrismaAssignmentFriends,
      useFactory: (prisma: PrismaService) =>
        new PrismaAssignmentFriends(prisma),
      inject: [PrismaService],
    },
    {
      provide: AssignVolunteerToTask,
      useFactory: (volunteers: PrismaVolunteers) =>
        new AssignVolunteerToTask(volunteers),
      inject: [PrismaVolunteers],
    },
    {
      provide: VolunteerToTaskService,
      useFactory: (
        assign: AssignVolunteerToTask,
        assignments: PrismaAvailableAssignments,
        friends: PrismaAssignmentFriends,
      ) => new VolunteerToTaskService(assign, assignments, friends),
      inject: [
        AssignVolunteerToTask,
        PrismaAvailableAssignments,
        PrismaAssignmentFriends,
      ],
    },
  ],
  exports: [VolunteerToTaskService],
  imports: [PrismaModule],
})
export class VolunteerToTaskModule {}
