import { Module } from "@nestjs/common";
import { PrismaModule } from "../../../prisma.module";
import { PrismaCreateFestivalTasks } from "./repository/create-festival-tasks.prisma";
import { PrismaService } from "../../../prisma.service";
import { PrismaPrepareFestivalTasks } from "./repository/prepare-festival-tasks.prisma";
import { PrismaAdherents } from "./repository/adherents.prisma";
import { PrismaFestivalActivities } from "./repository/festival-activities.prisma";
import {
  AskForReviewTask,
  CreateFestivalTask,
  EnableAssignment,
  FestivalTaskTranslator,
  PrepareFestivalTask,
  RemoveFestivalTask,
  ReviewTask,
  ViewFestivalTask,
} from "@overbookd/festival-event";
import { PrismaFestivalTasksForRemoval } from "./repository/remove-festival-tasks.prisma";
import { PrismaViewFestivalTasks } from "./repository/view-festival-task.prisma";
import { PrismaInquiries } from "./repository/inquiries.prisma";
import { PrismaVolunteerConflicts } from "./repository/volunteer-conflicts.prisma";
import { PrismaAskForReview } from "./repository/ask-for-review.prisma";
import { PrismaReviewers } from "./repository/reviewers.prisma";
import { PrismaLocations } from "../../common/repository/locations.prisma";
import { PrismaFestivalTasksForReview } from "./repository/review-festival-tasks.prisma";
import { PrismaEnableAssignmentFestivalTasks } from "./repository/enable-assignment-festival-tasks.prisma";
import { PrismaEnableAssignmentVolunteers } from "./repository/enable-assignment-volunteers.prisma";
import { nextIdAfter } from "../../../edition/edition-numbering";

@Module({
  providers: [
    {
      provide: PrismaCreateFestivalTasks,
      useFactory: (prisma: PrismaService) =>
        new PrismaCreateFestivalTasks(prisma),
      inject: [PrismaService],
    },
    {
      provide: PrismaPrepareFestivalTasks,
      useFactory: (prisma: PrismaService) =>
        new PrismaPrepareFestivalTasks(prisma),
      inject: [PrismaService],
    },
    {
      provide: PrismaViewFestivalTasks,
      useFactory: (prisma: PrismaService) =>
        new PrismaViewFestivalTasks(prisma),
      inject: [PrismaService],
    },
    {
      provide: PrismaAskForReview,
      useFactory: (prisma: PrismaService) => new PrismaAskForReview(prisma),
      inject: [PrismaService],
    },
    {
      provide: PrismaAdherents,
      useFactory: (prisma: PrismaService) => new PrismaAdherents(prisma),
      inject: [PrismaService],
    },
    {
      provide: PrismaLocations,
      useFactory: (prisma: PrismaService) => new PrismaLocations(prisma),
      inject: [PrismaService],
    },
    {
      provide: PrismaInquiries,
      useFactory: (prisma: PrismaService) => new PrismaInquiries(prisma),
      inject: [PrismaService],
    },
    {
      provide: PrismaFestivalActivities,
      useFactory: (prisma: PrismaService) =>
        new PrismaFestivalActivities(prisma),
      inject: [PrismaService],
    },
    {
      provide: PrismaVolunteerConflicts,
      useFactory: (prisma: PrismaService) =>
        new PrismaVolunteerConflicts(prisma),
      inject: [PrismaService],
    },
    {
      provide: PrismaReviewers,
      useFactory: (prisma: PrismaService) => new PrismaReviewers(prisma),
      inject: [PrismaService],
    },
    {
      provide: FestivalTaskTranslator,
      useFactory: (volunteerConflicts: PrismaVolunteerConflicts) =>
        new FestivalTaskTranslator(volunteerConflicts),
      inject: [PrismaVolunteerConflicts],
    },
    {
      provide: CreateFestivalTask,
      useFactory: (
        festivalTasks: PrismaCreateFestivalTasks,
        translator: FestivalTaskTranslator,
        prisma: PrismaService,
      ) => {
        // Numbering restarts with each edition, see festival-activity-common.module.ts
        const creation: Pick<CreateFestivalTask, "apply"> = {
          apply: async (form) => {
            const startId = await nextIdAfter(
              prisma.festivalTask.aggregate({ _max: { id: true } }),
            );
            return new CreateFestivalTask(
              festivalTasks,
              translator,
              startId,
            ).apply(form);
          },
        };
        return creation;
      },
      inject: [
        PrismaCreateFestivalTasks,
        FestivalTaskTranslator,
        PrismaService,
      ],
    },
    {
      provide: PrepareFestivalTask,
      useFactory: (
        festivalTasks: PrismaPrepareFestivalTasks,
        translator: FestivalTaskTranslator,
      ) => new PrepareFestivalTask(festivalTasks, translator),
      inject: [PrismaPrepareFestivalTasks, FestivalTaskTranslator],
    },
    {
      provide: ViewFestivalTask,
      useFactory: (
        festivalTasks: PrismaViewFestivalTasks,
        translator: FestivalTaskTranslator,
      ) => new ViewFestivalTask(festivalTasks, translator),
      inject: [PrismaViewFestivalTasks, FestivalTaskTranslator],
    },
    {
      provide: AskForReviewTask,
      useFactory: (
        tasks: PrismaAskForReview,
        reviewers: PrismaReviewers,
        translator: FestivalTaskTranslator,
      ) => new AskForReviewTask({ tasks, reviewers }, translator),
      inject: [PrismaAskForReview, PrismaReviewers, FestivalTaskTranslator],
    },
    {
      provide: PrismaFestivalTasksForRemoval,
      useFactory: (prisma: PrismaService) =>
        new PrismaFestivalTasksForRemoval(prisma),
      inject: [PrismaService],
    },
    {
      provide: RemoveFestivalTask,
      useFactory: (remove: PrismaFestivalTasksForRemoval) =>
        new RemoveFestivalTask(remove),
      inject: [PrismaFestivalTasksForRemoval],
    },
    {
      provide: PrismaFestivalTasksForReview,
      useFactory: (prisma: PrismaService) =>
        new PrismaFestivalTasksForReview(prisma),
      inject: [PrismaService],
    },
    {
      provide: ReviewTask,
      useFactory: (
        festivalTasks: PrismaFestivalTasksForReview,
        translator: FestivalTaskTranslator,
      ) => new ReviewTask(festivalTasks, translator),
      inject: [PrismaFestivalTasksForReview, FestivalTaskTranslator],
    },
    {
      provide: PrismaEnableAssignmentFestivalTasks,
      useFactory: (prisma: PrismaService) =>
        new PrismaEnableAssignmentFestivalTasks(prisma),
      inject: [PrismaService],
    },
    {
      provide: PrismaEnableAssignmentVolunteers,
      useFactory: (prisma: PrismaService) =>
        new PrismaEnableAssignmentVolunteers(prisma),
      inject: [PrismaService],
    },
    {
      provide: EnableAssignment,
      useFactory: (
        festivalTasks: PrismaEnableAssignmentFestivalTasks,
        translator: FestivalTaskTranslator,
        volunteers: PrismaEnableAssignmentVolunteers,
      ) => new EnableAssignment(festivalTasks, translator, volunteers),
      inject: [
        PrismaEnableAssignmentFestivalTasks,
        FestivalTaskTranslator,
        PrismaEnableAssignmentVolunteers,
      ],
    },
  ],
  imports: [PrismaModule],
  exports: [
    PrismaAdherents,
    PrismaLocations,
    PrismaInquiries,
    PrismaFestivalActivities,
    CreateFestivalTask,
    PrepareFestivalTask,
    ViewFestivalTask,
    AskForReviewTask,
    RemoveFestivalTask,
    ReviewTask,
    EnableAssignment,
  ],
})
export class FestivalTaskCommonModule {}
