import {
  toFestivalActivityNotification,
  toFestivalTaskNotification,
  type LiveNotification,
} from "@overbookd/domain-events";
import {
  ENROLL_HARD,
  READ_FA,
  READ_FT,
  type Permission,
} from "@overbookd/permission";
import { filter, map, merge, Observable } from "rxjs";
import { RequestHydratedUser } from "../authentication-zitadel/request-hydrated-user";
import { DomainEventService } from "../domain-event/domain-event.service";

type Identifiers = { teams: string[]; id: number };

type PermissionBasedNotification = {
  source: Observable<LiveNotification>;
  permission: Permission;
};

export class LiveNotificationService {
  constructor(private readonly eventStore: DomainEventService) {}

  all(user: RequestHydratedUser): Observable<LiveNotification> {
    const { permissions, teams, id } = user;

    return merge(
      ...this.myPermissionBasedNotifications(permissions),
      ...this.myAccessManagmentNotifications({ teams, id }),
    );
  }

  private myAccessManagmentNotifications(
    identifiers: Identifiers,
  ): Observable<LiveNotification>[] {
    const { teams, id } = identifiers;
    return [
      this.eventStore.permissionGranted.pipe(
        filter(({ data: { to } }) => teams.includes(to)),
      ),
      this.eventStore.permissionRevoked.pipe(
        filter(({ data: { from } }) => teams.includes(from)),
      ),
      this.eventStore.teamsJoined.pipe(
        filter(({ data: { member } }) => member.id === id),
      ),
      this.eventStore.teamLeft.pipe(
        filter(({ data: { member } }) => member.id === id),
      ),
      this.eventStore.candidateEnrolled.pipe(
        filter(({ data: { candidate } }) => candidate.id === id),
      ),
    ];
  }

  private myPermissionBasedNotifications(
    permissions: Permission[],
  ): Observable<LiveNotification>[] {
    const permissionBasedNotifications: PermissionBasedNotification[] = [
      this.staffRegistered,
      ...this.festivalActivityNotifications,
      ...this.festivalTaskNotifications,
    ];

    return permissionBasedNotifications
      .filter(({ permission }) => permissions.includes(permission))
      .map(({ source }) => source);
  }

  private get staffRegistered(): PermissionBasedNotification {
    return {
      source: this.eventStore.staffsRegistered,
      permission: ENROLL_HARD,
    };
  }

  private get festivalActivityNotifications(): PermissionBasedNotification[] {
    return [
      {
        source: this.eventStore.festivalActivityCreated.pipe(
          map(toFestivalActivityNotification),
        ),
        permission: READ_FA,
      },
      {
        source: this.eventStore.festivalActivityReadyToReview.pipe(
          map(toFestivalActivityNotification),
        ),
        permission: READ_FA,
      },
      {
        source: this.eventStore.festivalActivityRejected.pipe(
          map(toFestivalActivityNotification),
        ),
        permission: READ_FA,
      },
      {
        source: this.eventStore.festivalActivityApproved.pipe(
          map(toFestivalActivityNotification),
        ),
        permission: READ_FA,
      },
    ];
  }

  private get festivalTaskNotifications(): PermissionBasedNotification[] {
    return [
      {
        source: this.eventStore.festivalTaskCreated.pipe(
          map(toFestivalTaskNotification),
        ),
        permission: READ_FT,
      },
      {
        source: this.eventStore.festivalTaskReadyToReview.pipe(
          map(toFestivalTaskNotification),
        ),
        permission: READ_FT,
      },
      {
        source: this.eventStore.festivalTaskRejected.pipe(
          map(toFestivalTaskNotification),
        ),
        permission: READ_FT,
      },
      {
        source: this.eventStore.festivalTaskApproved.pipe(
          map(toFestivalTaskNotification),
        ),
        permission: READ_FT,
      },
      {
        source: this.eventStore.festivalTaskIgnored.pipe(
          map(toFestivalTaskNotification),
        ),
        permission: READ_FT,
      },
      {
        source: this.eventStore.festivalTaskReadyToAssign.pipe(
          map(toFestivalTaskNotification),
        ),
        permission: READ_FT,
      },
    ];
  }
}
