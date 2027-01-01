import { Module } from "@nestjs/common";
import { ApplyFor, RegisterNewcomer } from "@overbookd/registration";
import { DomainEventModule } from "../../domain-event/domain-event.module";
import { DomainEventService } from "../../domain-event/domain-event.service";
import { PrismaModule } from "../../prisma.module";
import { PrismaService } from "../../prisma.service";
import { ZitadelService } from "../../user/zitadel.service";
import { PrismaCandidates } from "../membership-application/common/repository/candidates.prisma";
import { RegistrationController } from "./registration.controller";
import { RegistrationService } from "./registration.service";
import { ZitadelAccounts } from "./repository/accounts.zitadel";
import { PrismaNewcomerRepository } from "./repository/newcomer-repository.prisma";
import { PrismaUserForRegistrationRepository } from "./repository/user-repository.prisma";

@Module({
  controllers: [RegistrationController],
  providers: [
    {
      provide: PrismaNewcomerRepository,
      useFactory: (prisma: PrismaService) =>
        new PrismaNewcomerRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: PrismaUserForRegistrationRepository,
      useFactory: (prisma: PrismaService) =>
        new PrismaUserForRegistrationRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: PrismaCandidates,
      useFactory: (prisma: PrismaService) => new PrismaCandidates(prisma),
      inject: [PrismaService],
    },
    ZitadelService,
    {
      provide: ZitadelAccounts,
      useFactory: (zitadel: ZitadelService) => new ZitadelAccounts(zitadel),
      inject: [ZitadelService],
    },
    {
      provide: RegisterNewcomer,
      useFactory: (
        newcomers: PrismaNewcomerRepository,
        accounts: ZitadelAccounts,
      ) => new RegisterNewcomer(newcomers, accounts),
      inject: [PrismaNewcomerRepository, ZitadelAccounts],
    },
    {
      provide: ApplyFor,
      useFactory: (candidates: PrismaCandidates) => new ApplyFor(candidates),
      inject: [PrismaCandidates],
    },
    {
      provide: RegistrationService,
      useFactory: (
        register: RegisterNewcomer,
        applyFor: ApplyFor,
        event: DomainEventService,
        zitadel: ZitadelService,
        newcomers: PrismaNewcomerRepository,
        user: PrismaUserForRegistrationRepository,
      ) =>
        new RegistrationService(
          { register, applyFor },
          { event, zitadel },
          { newcomers, user },
        ),
      inject: [
        RegisterNewcomer,
        ApplyFor,
        DomainEventService,
        ZitadelService,
        PrismaNewcomerRepository,
        PrismaUserForRegistrationRepository,
      ],
    },
  ],
  imports: [PrismaModule, DomainEventModule],
})
export class RegistrationModule {}
