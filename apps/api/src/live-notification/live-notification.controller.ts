import { Controller, Sse } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { type LiveNotification } from "@overbookd/domain-events";
import { Observable } from "rxjs";
import { ApiSwaggerResponse } from "../api-swagger-response.decorator";
import { AuthenticatedUser } from "../authentication-zitadel/decorators/authenticated-user.decorator";
import { SseAuth } from "../authentication-zitadel/decorators/sse-auth.decorator";
import { RequestHydratedUser } from "../authentication-zitadel/request-hydrated-user";
import { LiveNotificationService } from "./live-notification.service";

@Controller("live-notifications")
@ApiTags("live-notifications")
@ApiSwaggerResponse()
export class LiveNotificationController {
  constructor(private readonly live: LiveNotificationService) {}

  @Sse("stream")
  @SseAuth()
  mine(
    @AuthenticatedUser() user: RequestHydratedUser,
  ): Observable<LiveNotification> {
    return this.live.all(user);
  }
}
