import { type DomainEvent } from "@overbookd/domain-events";
import { ENROLL_HARD, type Permission } from "@overbookd/permission";
import { filter, merge, Observable } from "rxjs";
import { DomainEventService } from "../domain-event/domain-event.service";
import { RequestHydratedUser } from "../authentication-zitadel/request-hydrated-user";
import { EditionContext } from "../edition/edition.context";

type Identifiers = { teams: string[]; id: number };

type PermissionBasedNotification = {
  source: Observable<DomainEvent>;
  permission: Permission;
};

export class LiveNotificationService {
  constructor(private readonly eventStore: DomainEventService) {}

  all(user: RequestHydratedUser): Observable<DomainEvent> {
    const { permissions, teams, id } = user;

    return merge(
      ...this.myPermissionBasedNotifications(permissions),
      ...this.myAccessManagmentNotifications({ teams, id }),
      this.eventStore.festivalActivityCreated,
      this.eventStore.festivalActivityReadyToReview,
      this.eventStore.festivalActivityRejected,
      this.eventStore.festivalActivityApproved,
      this.eventStore.festivalTaskCreated,
      this.eventStore.festivalTaskReadyToReview,
      this.eventStore.festivalTaskRejected,
      this.eventStore.festivalTaskApproved,
      this.eventStore.festivalTaskIgnored,
      this.eventStore.festivalTaskReadyToAssign,
    ).pipe(filter(() => EditionContext.isCurrent));
  }

  private myAccessManagmentNotifications(
    identifiers: Identifiers,
  ): Observable<DomainEvent>[] {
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
  ): Observable<DomainEvent>[] {
    const permissionBasedNotifications: PermissionBasedNotification[] = [
      this.staffRegistered,
    ];

    return permissionBasedNotifications
      .filter(({ permission }) => permissions.includes(permission))
      .map(({ source }) => source);
  }

  private get staffRegistered(): PermissionBasedNotification {
    const staffRegistered = this.eventStore.staffsRegistered;
    return { source: staffRegistered, permission: ENROLL_HARD };
  }
}
