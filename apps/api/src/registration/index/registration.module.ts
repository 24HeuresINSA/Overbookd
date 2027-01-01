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
import { PrismaMembershipApplicationForRegistrationRepository } from "./repository/membership-application-repository.prisma";
import { PrismaNewcomerRepository } from "./repository/newcomer-repository.prisma";
import { ZitadelOidcAccounts } from "./repository/oidc-accounts.zitadel";
import { PrismaUserForRegistrationRepository } from "./repository/user-repository.prisma";

@Module({
  controllers: [RegistrationController],
  providers: [
    ZitadelService,
    {
      provide: PrismaNewcomerRepository,
      useFactory: (prisma: PrismaService) =>
        new PrismaNewcomerRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: ZitadelOidcAccounts,
      useFactory: (zitadel: ZitadelService) => new ZitadelOidcAccounts(zitadel),
      inject: [ZitadelService],
    },
    {
      provide: RegisterNewcomer,
      useFactory: (
        newcomers: PrismaNewcomerRepository,
        oidcAccounts: ZitadelOidcAccounts,
      ) => new RegisterNewcomer(newcomers, oidcAccounts),
      inject: [PrismaNewcomerRepository, ZitadelOidcAccounts],
    },
    {
      provide: PrismaUserForRegistrationRepository,
      useFactory: (prisma: PrismaService) =>
        new PrismaUserForRegistrationRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: PrismaMembershipApplicationForRegistrationRepository,
      useFactory: (prisma: PrismaService) =>
        new PrismaMembershipApplicationForRegistrationRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: PrismaCandidates,
      useFactory: (prisma: PrismaService) => new PrismaCandidates(prisma),
      inject: [PrismaService],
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
        user: PrismaUserForRegistrationRepository,
        application: PrismaMembershipApplicationForRegistrationRepository,
      ) =>
        new RegistrationService(
          { register, applyFor },
          { event, zitadel },
          { user, application },
        ),
      inject: [
        RegisterNewcomer,
        ApplyFor,
        DomainEventService,
        ZitadelService,
        PrismaUserForRegistrationRepository,
        PrismaMembershipApplicationForRegistrationRepository,
      ],
    },
  ],
  imports: [PrismaModule, DomainEventModule],
})
export class RegistrationModule {}
