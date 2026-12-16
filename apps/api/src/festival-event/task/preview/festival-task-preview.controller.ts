import { Controller, Get, UseFilters } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiResponse,
  ApiTags,
  getSchemaPath,
} from "@nestjs/swagger";
import { PreviewFestivalTask } from "@overbookd/festival-event";
import { READ_FT } from "@overbookd/permission";
import { ApiSwaggerResponse } from "../../../api-swagger-response.decorator";
import { AuthenticatedUser } from "../../../authentication-zitadel/decorators/authenticated-user.decorator";
import { Permissions } from "../../../authentication-zitadel/decorators/permissions-auth.decorator";
import { RequestHydratedUser } from "../../../authentication-zitadel/request-hydrated-user";
import { FestivalEventErrorFilter } from "../../common/festival-event-error.filter";
import { FestivalTaskErrorFilter } from "../common/festival-task-error.filter";
import { PreviewFestivalTaskDraftResponseDto } from "./dto/preview-festival-task-draft.response.dto";
import { PreviewFestivalTaskInReviewResponseDto } from "./dto/preview-festival-task-in-review.response.dto";
import { PreviewFestivalTaskRefusedResponseDto } from "./dto/preview-festival-task-refused.response.dto";
import { PreviewFestivalTaskValidatedResponseDto } from "./dto/preview-festival-task-validated.response.dto";
import { FestivalTaskPreviewService } from "./festival-task-preview.service";

@Controller("festival-tasks")
@ApiTags("festival-tasks")
@UseFilters(FestivalTaskErrorFilter, FestivalEventErrorFilter)
@ApiBearerAuth()
@ApiSwaggerResponse()
@ApiExtraModels(
  PreviewFestivalTaskDraftResponseDto,
  PreviewFestivalTaskInReviewResponseDto,
  PreviewFestivalTaskRefusedResponseDto,
  PreviewFestivalTaskValidatedResponseDto,
)
export class FestivalTaskPreviewController {
  constructor(private readonly previewService: FestivalTaskPreviewService) {}

  @Get()
  @Permissions(READ_FT)
  @ApiResponse({
    status: 200,
    description: "All festival tasks",
    schema: {
      oneOf: [
        { $ref: getSchemaPath(PreviewFestivalTaskDraftResponseDto) },
        { $ref: getSchemaPath(PreviewFestivalTaskInReviewResponseDto) },
        { $ref: getSchemaPath(PreviewFestivalTaskRefusedResponseDto) },
        { $ref: getSchemaPath(PreviewFestivalTaskValidatedResponseDto) },
      ],
    },
    isArray: true,
  })
  findAll(): Promise<PreviewFestivalTask[]> {
    return this.previewService.findForAll();
  }

  @Get("mine")
  @Permissions(READ_FT)
  @ApiResponse({
    status: 200,
    description: "My festival tasks",
    schema: {
      oneOf: [
        { $ref: getSchemaPath(PreviewFestivalTaskDraftResponseDto) },
        { $ref: getSchemaPath(PreviewFestivalTaskInReviewResponseDto) },
        { $ref: getSchemaPath(PreviewFestivalTaskRefusedResponseDto) },
        { $ref: getSchemaPath(PreviewFestivalTaskValidatedResponseDto) },
      ],
    },
    isArray: true,
  })
  findMine(
    @AuthenticatedUser() user: RequestHydratedUser,
  ): Promise<PreviewFestivalTask[]> {
    return this.previewService.findMine(user.id);
  }
}
