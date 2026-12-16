import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  UseFilters,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiBody,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
  getSchemaPath,
} from "@nestjs/swagger";
import {
  RegistrationCompletedStep,
  RegistrationFormStep,
  RegistrationFormStepWithData,
  RegistrationLoginStep,
} from "@overbookd/http";
import { ApiSwaggerResponse } from "../../api-swagger-response.decorator";
import { AuthenticatedUser } from "../../authentication-zitadel/decorators/authenticated-user.decorator";
import { Public } from "../../authentication-zitadel/decorators/public.decorator";
import { RequestHydratedUser } from "../../authentication-zitadel/request-hydrated-user";
import { MembershipApplicationErrorFilter } from "../membership-application/common/membership-application-error.filter";
import {
  RegistrationCompletedStepResponseDto,
  RegistrationFormStepWithDataResponseDto,
  RegistrationFormStepWithoutDataResponseDto,
  RegistrationLoginStepResponseDto,
} from "./dto/registration-step.response.dto";
import { RegistrationRequestDto } from "./dto/registration.request.dto";
import { RegistrationErrorFilter } from "./registration-error.filter";
import { RegistrationService } from "./registration.service";

@Controller("registration")
@ApiTags("registration")
@ApiSwaggerResponse()
export class RegistrationController {
  constructor(private readonly registrationService: RegistrationService) {}

  @Get("unauthenticated/check/:email")
  @Public()
  @ApiParam({
    type: String,
    name: "email",
    description: "Email to check",
  })
  @ApiResponse({
    status: 200,
    description: "Next Registration step",
    schema: {
      anyOf: [
        { $ref: getSchemaPath(RegistrationLoginStepResponseDto) },
        { $ref: getSchemaPath(RegistrationFormStepWithDataResponseDto) },
      ],
    },
  })
  checkUnauthenticatedUser(
    @Param("email") email: string,
  ): Promise<RegistrationLoginStep | RegistrationFormStepWithData> {
    return this.registrationService.checkUnauthenticatedUser(email);
  }

  @Get("authenticated/check")
  @ApiBearerAuth()
  @ApiQuery({
    type: Boolean,
    name: "withFormData",
    required: false,
    description: "Whether to include the user data in the response or not",
  })
  @ApiResponse({
    status: 200,
    description: "Next Registration step",
    schema: {
      anyOf: [
        { $ref: getSchemaPath(RegistrationFormStepWithDataResponseDto) },
        { $ref: getSchemaPath(RegistrationFormStepWithoutDataResponseDto) },
        { $ref: getSchemaPath(RegistrationCompletedStepResponseDto) },
      ],
    },
  })
  checkAuthenticatedUser(
    @AuthenticatedUser() user: RequestHydratedUser,
    @Query("withFormData") withFormData?: boolean,
  ): Promise<RegistrationFormStep | RegistrationCompletedStep> {
    return this.registrationService.checkAuthenticatedUser(
      user,
      withFormData ?? false,
    );
  }

  @Post()
  @Public()
  @UseFilters(RegistrationErrorFilter, MembershipApplicationErrorFilter)
  @HttpCode(204)
  @ApiResponse({
    status: 204,
    description: "Newcomer registered",
  })
  @ApiBody({
    description: "Register a newcomer",
    type: RegistrationRequestDto,
  })
  registerNewcomer(
    @Body()
    { newcomer, token }: RegistrationRequestDto,
  ): Promise<void> {
    return this.registrationService.register(newcomer, token);
  }
}
