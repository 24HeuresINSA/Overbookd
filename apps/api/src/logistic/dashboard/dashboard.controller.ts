import {
  Controller,
  Get,
  HttpException,
  Logger,
  Param,
  ParseDatePipe,
  Query,
  Request as RequestDecorator,
  Res,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiParam,
  ApiProduces,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { CSV, GearPreview, GearWithDetails } from "@overbookd/http";
import { VIEW_GEAR_DASHBOARD } from "@overbookd/permission";
import { Request, Response } from "express";
import { ApiSwaggerResponse } from "../../api-swagger-response.decorator";
import { Permissions } from "../../authentication-zitadel/decorators/permissions-auth.decorator";
import { GearSearchRequestDto } from "../common/dto/gear-search.request.dto";
import { DashboardService } from "./dashboard.service";
import { GearWithDetailsResponseDto } from "./dto/gear-details.response.dto";
import { GearPreviewResponseDto } from "./dto/gear-preview.response.dto";

@Controller("logistic/dashboard")
@ApiTags("logistic/dashboard")
@ApiBearerAuth()
@ApiSwaggerResponse()
export class DashboardController {
  private logger = new Logger(DashboardController.name);

  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  @Permissions(VIEW_GEAR_DASHBOARD)
  @ApiResponse({
    status: 200,
    description: "Get all gear previews",
    isArray: true,
    type: GearPreviewResponseDto,
  })
  @ApiQuery({
    name: "search",
    required: false,
    type: String,
    description: "Get gears that match the name or the reference code",
  })
  @ApiQuery({
    name: "category",
    required: false,
    type: String,
    description: "Get gears that match the category with category name",
  })
  @ApiQuery({
    name: "owner",
    required: false,
    type: String,
    description: "Get gears that are owned by team that match name",
  })
  @ApiQuery({
    name: "start",
    required: true,
    type: Date,
    description: "Start of the period used for period stock discrepancy",
  })
  @ApiQuery({
    name: "end",
    required: true,
    type: Date,
    description: "End of the period used for period stock discrepancy",
  })
  getSummaries(
    @Query() searchOptions: GearSearchRequestDto,
    @Query("start", new ParseDatePipe()) start: Date,
    @Query("end", new ParseDatePipe()) end: Date,
  ): Promise<GearPreview[]> {
    return this.dashboardService.getSummaries(searchOptions, start, end);
  }

  @Get("export")
  @Permissions(VIEW_GEAR_DASHBOARD)
  @ApiResponse({
    status: 200,
    description: "Gear previews in CSV",
  })
  @ApiProduces(CSV)
  async getRequirementsInCsv(
    @RequestDecorator() request: Request,
    @Res() response: Response,
  ) {
    try {
      response.setHeader("content-type", request.headers.accept!);
      const csv = await this.dashboardService.getRequirementsInCsv();
      response.send(csv);
      return;
    } catch (e) {
      this.logger.error(e);
      if (e instanceof HttpException) {
        response.status(e.getStatus()).send(e.message);
        return;
      }
      response.status(500).send(e);
    }
  }

  @Get(":slug")
  @Permissions(VIEW_GEAR_DASHBOARD)
  @ApiResponse({
    status: 200,
    description: "Get gear",
    type: GearWithDetailsResponseDto,
    isArray: true,
  })
  @ApiParam({
    name: "slug",
    type: String,
    description: "Gear slug",
  })
  @ApiQuery({
    name: "start",
    required: true,
    type: Date,
  })
  @ApiQuery({
    name: "end",
    required: true,
    type: Date,
  })
  getDetails(
    @Param("slug") slug: string,
    @Query("start", new ParseDatePipe()) start: Date,
    @Query("end", new ParseDatePipe()) end: Date,
  ): Promise<GearWithDetails> {
    return this.dashboardService.getDetails(slug, start, end);
  }
}
