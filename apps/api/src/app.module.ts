import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerModule } from "@nestjs/throttler";
import { ONE_MINUTE_IN_MS } from "@overbookd/time";
import { AlertModule } from "./alert/alert.module";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { AssignmentModule } from "./assignment/assignment.module";
import { PermissionsGuard } from "./authentication-zitadel/guards/permissions-auth.guard";
import { ZitadelAuthGuard } from "./authentication-zitadel/guards/zitadel.auth.guard";
import { ZitadelAuthModule } from "./authentication-zitadel/zitadel-auth.module";
import { CatalogSignageModule } from "./catalog-signage/catalog-signage.module";
import { CharismaEventModule } from "./charisma-event/charisma-event.module";
import { CharismaPeriodModule } from "./charisma-period/charisma-period.module";
import { ConfigurationModule } from "./configuration/configuration.module";
import { ContributionModule } from "./contribution/contribution.module";
import { FestivalActivityModule } from "./festival-event/activity/festival-activity.module";
import { FestivalTaskModule } from "./festival-event/task/festival-task.module";
import { FriendModule } from "./friend/friend.module";
import { LiveNotificationModule } from "./live-notification/live-notification.module";
import { LocationModule } from "./location/location.module";
import { LogisticModule } from "./logistic/logistic.module";
import { MailModule } from "./mail/mail.module";
import { NeedHelpModule } from "./need-help/need-help.module";
import { OrgaNeedsModule } from "./orga-needs/orga-needs.module";
import { PermissionModule } from "./permission/permission.module";
import { PersonalAccountModule } from "./personal-account/personal-account.module";
import { PrismaModule } from "./prisma.module";
import { RegistrationModule } from "./registration/index/registration.module";
import { MembershipApplicationModule } from "./registration/membership-application/membership-application.module";
import { SharedMealModule } from "./shared-meal/shared-meal.module";
import { TeamModule } from "./team/team.module";
import { ThrottlerGuardCustom } from "./throttler-custom.guard";
import { TimelineModule } from "./timeline/timeline.module";
import { TransactionModule } from "./transaction/transaction.module";
import { PlanningModule } from "./user/planning/planning.module";
import { UserModule } from "./user/user.module";
import { VolunteerAvailabilityModule } from "./volunteer-availability/volunteer-availability.module";

@Module({
  imports: [
    ZitadelAuthModule.forRoot({
      authority: process.env.ZITADEL_BASE_URL!,
      authorization: {
        type: "jwt-profile",
        profile: {
          type: "application",
          keyId: process.env.ZITADEL_KEY_ID!,
          key: process.env.ZITADEL_KEY!,
          appId: process.env.ZITADEL_APP_ID!,
          clientId: process.env.ZITADEL_CLIENT_ID!,
        },
      },
    }),
    UserModule,
    TeamModule,
    TransactionModule,
    FestivalActivityModule,
    ConfigurationModule,
    LocationModule,
    PermissionModule,
    CharismaPeriodModule,
    CharismaEventModule,
    VolunteerAvailabilityModule,
    FriendModule,
    AssignmentModule,
    OrgaNeedsModule,
    TimelineModule,
    NeedHelpModule,
    RegistrationModule,
    MembershipApplicationModule,
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: ONE_MINUTE_IN_MS, limit: 500 }],
    }),
    PrismaModule,
    MailModule,
    ContributionModule,
    CatalogSignageModule,
    AlertModule,
    LiveNotificationModule,
    PersonalAccountModule,
    SharedMealModule,
    LogisticModule,
    FestivalTaskModule,
    PlanningModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuardCustom,
    },
    {
      provide: APP_GUARD,
      useClass: ZitadelAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionsGuard,
    },
  ],
})
export class AppModule {}
