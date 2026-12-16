import { Module } from "@nestjs/common";
import {
  ApplyFor,
  EnrollCandidates,
  RejectMembershipApplication,
  SwitchMembershipApplication,
} from "@overbookd/registration";
import { StaffMembershipApplicationController } from "./staff-membership-application.controller";
import { PrismaModule } from "../../../prisma.module";
import { PrismaService } from "../../../prisma.service";
import { PrismaCandidates } from "../common/repository/candidates.prisma";
import { StaffMembershipApplicationService } from "./staff-membership-application.service";
import { PrismaEnrollCandidates } from "../common/repository/enroll-candidates.prisma";
import { DomainEventModule } from "../../../domain-event/domain-event.module";
import { DomainEventService } from "../../../domain-event/domain-event.service";
import { PrismaMemberships } from "../common/repository/memberships.prisma";
import { ConfigurationModule } from "../../../configuration/configuration.module";
import { ConfigurationService } from "../../../configuration/configuration.service";
import { EditionContext } from "../../../edition/edition.context";

@Module({
  controllers: [StaffMembershipApplicationController],
  providers: [
    {
      provide: PrismaCandidates,
      useFactory: (prisma: PrismaService) => new PrismaCandidates(prisma),
      inject: [PrismaService],
    },
    {
      provide: PrismaEnrollCandidates,
      useFactory: (prisma: PrismaService) => new PrismaEnrollCandidates(prisma),
      inject: [PrismaService],
    },
    {
      provide: ApplyFor,
      useFactory: (candidates: PrismaCandidates) =>
        new ApplyFor(candidates, () => EditionContext.id),
      inject: [PrismaCandidates],
    },
    {
      provide: RejectMembershipApplication,
      useFactory: (candidates: PrismaCandidates) =>
        new RejectMembershipApplication(candidates, () => EditionContext.id),
      inject: [PrismaCandidates],
    },
    {
      provide: SwitchMembershipApplication,
      useFactory: (candidates: PrismaCandidates) =>
        new SwitchMembershipApplication(candidates, () => EditionContext.id),
      inject: [PrismaCandidates],
    },
    {
      provide: PrismaMemberships,
      useFactory: (prisma: PrismaService) => new PrismaMemberships(prisma),
      inject: [PrismaService],
    },
    {
      provide: EnrollCandidates,
      useFactory: (
        memberships: PrismaMemberships,
        events: DomainEventService,
      ) => new EnrollCandidates(memberships, events),
      inject: [PrismaMemberships, DomainEventService],
    },
    ConfigurationService,
    {
      provide: StaffMembershipApplicationService,
      useFactory: (
        applyFor: ApplyFor,
        reject: RejectMembershipApplication,
        switchApplication: SwitchMembershipApplication,
        enrollCandidates: PrismaEnrollCandidates,
        enroll: EnrollCandidates,
        configuration: ConfigurationService,
      ) =>
        new StaffMembershipApplicationService(
          { applyFor, reject, switchApplication, enroll },
          { enroll: enrollCandidates },
          { configuration },
        ),
      inject: [
        ApplyFor,
        RejectMembershipApplication,
        SwitchMembershipApplication,
        PrismaEnrollCandidates,
        EnrollCandidates,
        ConfigurationService,
      ],
    },
  ],
  imports: [PrismaModule, DomainEventModule, ConfigurationModule],
})
export class StaffMembershipApplicationModule {}
