import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma.module";
import { AssignmentCommonModule } from "./common/assignment-common.module";
import { AssignmentController } from "./common/assignment.controller";
import { TaskToVolunteerController } from "./task-to-volunteer/task-to-volunteer.controller";
import { TaskToVolunteerModule } from "./task-to-volunteer/task-to-volunteer.module";
import { VolunteerToTaskController } from "./volunteer-to-task/volunteer-to-task.controller";
import { VolunteerToTaskModule } from "./volunteer-to-task/volunteer-to-task.module";

@Module({
  controllers: [
    AssignmentController,
    VolunteerToTaskController,
    TaskToVolunteerController,
  ],
  imports: [
    AssignmentCommonModule,
    VolunteerToTaskModule,
    TaskToVolunteerModule,
    PrismaModule,
  ],
})
export class AssignmentModule {}
