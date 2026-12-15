import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  UseFilters,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiBody,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { Permissions } from "../authentication-zitadel/decorators/permissions-auth.decorator";
import { UpdateUserRequestDto } from "./dto/update-user.request.dto";
import {
  MyUserInformation,
  User,
  UserPersonalData,
  UserWithAccountStatus,
} from "@overbookd/user";
import { UserService } from "./user.service";
import { UserPersonalDataResponseDto } from "./dto/user-personal-data.response.dto";
import { MyUserInformationResponseDto } from "./dto/my-user-information.response.dto";
import {
  AFFECT_TEAM,
  HAVE_PERSONAL_ACCOUNT,
  MANAGE_CONFIG,
  MANAGE_USERS,
  Permission,
  permissions,
  VIEW_PLANNING,
  VIEW_VOLUNTEER,
} from "@overbookd/permission";
import { TeamService } from "../team/team.service";
import { UpdateProfileRequestDto } from "./dto/update-profile.request.dto";
import { Consumer } from "./user.model";
import { ConsumerResponseDto } from "./dto/consumer.response.dto";
import { ForgetMemberErrorFilter } from "../registration/index/registration-error.filter";
import { UserIdentifierResponseDto } from "../common/dto/user-identifier.response.dto";
import { UserWithAccountStatusResponseDto } from "./dto/user-with-account-status.response.dto";
import { PlanningTaskResponseDto } from "./planning/dto/planning-task.response.dto";
import { PlanningService } from "./planning/planning.service";
import { AssignmentEventResponseDto } from "../assignment/common/dto/assignment-event.response.dto";
import { ApiSwaggerResponse } from "../api-swagger-response.decorator";
import { RequestHydratedUser } from "../authentication-zitadel/request-hydrated-user";
import { AuthenticatedUser } from "../authentication-zitadel/decorators/authenticated-user.decorator";

@Controller("users")
@ApiTags("users")
@ApiBearerAuth()
@ApiSwaggerResponse()
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly planningService: PlanningService,
    private readonly teamService: TeamService,
  ) {}

  @Post("sync")
  @HttpCode(204)
  @ApiResponse({
    status: 204,
    description: "Synchronisation avec Zitadel réussie",
  })
  userSync(@AuthenticatedUser() user: RequestHydratedUser): Promise<void> {
    return this.userService.userSync(user);
  }

  @Get("me")
  @ApiResponse({
    status: 200,
    description: "Get a current user",
    type: MyUserInformationResponseDto,
  })
  async getCurrentUser(
    @AuthenticatedUser() user: RequestHydratedUser,
  ): Promise<MyUserInformation | null> {
    return this.userService.getMyInformation(user);
  }

  @Get("volunteers")
  @Permissions(VIEW_VOLUNTEER)
  @ApiResponse({
    status: 200,
    description: "Get all volunteers",
    type: UserPersonalDataResponseDto,
    isArray: true,
  })
  getVolunteers(
    @AuthenticatedUser() user: RequestHydratedUser,
  ): Promise<UserPersonalData[]> {
    return this.userService.getVolunteers(user);
  }

  @Get("adherents")
  @Permissions(VIEW_VOLUNTEER)
  @ApiResponse({
    status: 200,
    description: "Get all adherents",
    type: UserIdentifierResponseDto,
    isArray: true,
  })
  getAdherents(): Promise<User[]> {
    return this.userService.getAdherents();
  }

  @Get("with-permission/:permission")
  @Permissions(VIEW_VOLUNTEER)
  @ApiResponse({
    status: 200,
    description: "Get all users with the given permission",
    type: UserIdentifierResponseDto,
    isArray: true,
  })
  @ApiParam({
    name: "permission",
    description: "Permission the users must have",
    enum: permissions,
  })
  getUsersWithPermission(
    @Param("permission", new ParseEnumPipe(permissions)) permission: Permission,
  ): Promise<User[]> {
    return this.userService.getUsersWithPermission(permission);
  }

  @Get("all")
  @Permissions(MANAGE_CONFIG)
  @ApiResponse({
    status: 200,
    description: "Get all users, including deleted ones",
    type: UserWithAccountStatusResponseDto,
    isArray: true,
  })
  getAllUsers(): Promise<UserWithAccountStatus[]> {
    return this.userService.getAllUsers();
  }

  @Patch("me")
  @ApiResponse({
    status: 200,
    description: "Updated current user",
    type: MyUserInformationResponseDto,
  })
  @ApiBody({
    description: "New current user information",
    type: UpdateProfileRequestDto,
  })
  async updateCurrentUser(
    @AuthenticatedUser() user: RequestHydratedUser,
    @Body() userData: UpdateProfileRequestDto,
  ): Promise<MyUserInformation | null> {
    return this.userService.updateMyInformation(user, userData);
  }

  @Post("me/approve-eula")
  @HttpCode(204)
  @ApiResponse({
    status: 204,
    description: "Approve End User Licence Agreement",
  })
  async approveEndUserLicenceAgreement(
    @AuthenticatedUser() user: RequestHydratedUser,
  ): Promise<void> {
    return this.userService.approveEndUserLicenceAgreement(user);
  }

  @Post("me/sign-volunteer-charter")
  @HttpCode(204)
  @ApiResponse({
    status: 204,
    description: "Sign Volunteer Charter",
  })
  async signVolunteerCharter(
    @AuthenticatedUser() user: RequestHydratedUser,
  ): Promise<void> {
    return this.userService.signVolunteerCharter(user);
  }

  @Get("personal-account-consumers")
  @Permissions(HAVE_PERSONAL_ACCOUNT)
  @ApiResponse({
    status: 200,
    description: "Get all consumers",
    type: ConsumerResponseDto,
    isArray: true,
  })
  async getUsernamesWithValidCP(): Promise<Consumer[]> {
    return this.userService.getAllPersonalAccountConsumers();
  }

  @Get(":id")
  @Permissions(VIEW_VOLUNTEER)
  @ApiResponse({
    status: 200,
    description: "Get a user by id",
    type: UserPersonalDataResponseDto,
  })
  getUserById(
    @Param("id", ParseIntPipe) id: number,
    @AuthenticatedUser() user: RequestHydratedUser,
  ): Promise<UserPersonalData> {
    return this.userService.getById(id, user);
  }

  @Get(":id/mobilizations")
  @Permissions(VIEW_PLANNING)
  @ApiResponse({
    status: 200,
    description: "Get mobilizations a volunteer is required on",
    isArray: true,
    type: PlanningTaskResponseDto,
  })
  async getMobilizationsUserTakePartOf(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<PlanningTaskResponseDto[]> {
    return this.planningService.getMobilizationsHeIsPartOf(id);
  }

  @Get(":id/assignments")
  @Permissions(VIEW_PLANNING)
  @ApiResponse({
    status: 200,
    description: "Get tasks a volunteer is assigned to",
    isArray: true,
    type: AssignmentEventResponseDto,
  })
  async getVolunteerAssignments(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<AssignmentEventResponseDto[]> {
    return this.userService.getVolunteerAssignments(id);
  }

  @Put(":id")
  @ApiBody({
    description: "New user information",
    type: UpdateUserRequestDto,
  })
  @ApiResponse({
    status: 200,
    description: "Updated user",
    type: UserPersonalDataResponseDto,
  })
  updateUserById(
    @Param("id", ParseIntPipe) targetUserId: number,
    @Body() userForm: UpdateUserRequestDto,
    @AuthenticatedUser() me: RequestHydratedUser,
  ): Promise<UserPersonalData> {
    return this.userService.updateUser(targetUserId, userForm, me);
  }

  @Delete(":id")
  @Permissions(MANAGE_USERS)
  @UseFilters(ForgetMemberErrorFilter)
  @HttpCode(204)
  @ApiResponse({
    status: 204,
    description: "Delete a user by id",
  })
  deleteUser(
    @Param("id", ParseIntPipe) userToDeleteId: number,
    @AuthenticatedUser() me: RequestHydratedUser,
  ): Promise<void> {
    return this.userService.deleteUser(userToDeleteId, me);
  }

  @Get(":id/should-anonymize")
  @Permissions(MANAGE_USERS)
  @UseFilters(ForgetMemberErrorFilter)
  @ApiResponse({
    status: 200,
    description: "Check if a user should be anonymized",
    type: Boolean,
  })
  shouldAnonymizeUser(
    @Param("id", ParseIntPipe) userId: number,
  ): Promise<boolean> {
    return this.userService.shouldAnonymizeUser(userId);
  }

  @Patch(":userId/teams")
  @Permissions(AFFECT_TEAM)
  @ApiResponse({
    status: 200,
    description: "User's teams",
    type: String,
    isArray: true,
  })
  @ApiBody({
    description: "Teams to link",
    type: String,
    isArray: true,
  })
  joinTeams(
    @Param("userId", ParseIntPipe) userId: number,
    @Body() teams: string[],
  ): Promise<string[]> {
    return this.teamService.user(userId).joins(teams);
  }

  @Delete(":userId/teams/:teamCode")
  @Permissions(AFFECT_TEAM)
  @HttpCode(204)
  @ApiResponse({
    status: 204,
    description: "Remove a team from a user",
  })
  leaveTeam(
    @Param("userId", ParseIntPipe) userId: number,
    @Param("teamCode") team: string,
  ): Promise<void> {
    return this.teamService.user(userId).leave(team);
  }
}
