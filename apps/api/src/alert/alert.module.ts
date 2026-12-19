import { Module } from "@nestjs/common";
import { SettleAlerting } from "@overbookd/contribution";
import { PersonalAccountAlerting } from "@overbookd/personal-account";
import { PrismaModule } from "../prisma.module";
import { PrismaService } from "../prisma.service";
import { AlertController } from "./alert.controller";
import { AlertService } from "./alert.service";
import { PrismaAdherents } from "./repository/adherents.prisma";
import { PrismaContributions } from "./repository/contributions.prisma";
import { PrismaPermissions } from "./repository/permissions.prisma";

@Module({
  controllers: [AlertController],
  imports: [PrismaModule],
  providers: [
    {
      provide: PrismaAdherents,
      useFactory: (prisma: PrismaService) => new PrismaAdherents(prisma),
      inject: [PrismaService],
    },
    {
      provide: PrismaPermissions,
      useFactory: (prisma: PrismaService) => new PrismaPermissions(prisma),
      inject: [PrismaService],
    },
    {
      provide: PrismaContributions,
      useFactory: (prisma: PrismaService) => new PrismaContributions(prisma),
      inject: [PrismaService],
    },
    {
      provide: PersonalAccountAlerting,
      useFactory: (adherents: PrismaAdherents) =>
        new PersonalAccountAlerting(adherents),
      inject: [PrismaAdherents],
    },
    {
      provide: SettleAlerting,
      useFactory: (
        permissions: PrismaPermissions,
        contributions: PrismaContributions,
      ) => new SettleAlerting(permissions, contributions),
      inject: [PrismaPermissions, PrismaContributions],
    },
    {
      provide: AlertService,
      useFactory: (
        personalAccount: PersonalAccountAlerting,
        contribution: SettleAlerting,
      ) =>
        new AlertService({
          personalAccount,
          contribution,
        }),
      inject: [PersonalAccountAlerting, SettleAlerting],
    },
  ],
  exports: [PersonalAccountAlerting],
})
export class AlertModule {}
