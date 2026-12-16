import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  ParseFilePipe,
  Patch,
  Post,
  StreamableFile,
  UploadedFile,
  UseFilters,
  UseInterceptors,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiBody,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { MANAGE_CONFIG, MANAGE_EDITIONS } from "@overbookd/permission";
import { Permissions } from "../authentication-zitadel/decorators/permissions-auth.decorator";
import { Public } from "../authentication-zitadel/decorators/public.decorator";
import { AuthenticatedUser } from "../authentication-zitadel/decorators/authenticated-user.decorator";
import { RequestHydratedUser } from "../authentication-zitadel/request-hydrated-user";
import { ApiSwaggerResponse } from "../api-swagger-response.decorator";
import { EditionService } from "./edition.service";
import { EditionErrorFilter } from "./edition-error.filter";
import { EditionResponseDto } from "./dto/edition.response.dto";
import { EditionDatesRequestDto } from "./dto/edition-dates.request.dto";
import { EditionSettingsRequestDto } from "./dto/edition-settings.request.dto";
import { ImageInterceptor } from "../utils/image.interceptor";
import { FileUploadRequestDto } from "../user/dto/file-upload.request.dto";

@Controller("editions")
@ApiTags("editions")
@ApiBearerAuth()
@UseFilters(EditionErrorFilter)
@ApiSwaggerResponse()
export class EditionController {
  constructor(private readonly editions: EditionService) {}

  @Get()
  @ApiResponse({
    status: 200,
    description: "Editions the user can browse, latest first",
    type: EditionResponseDto,
    isArray: true,
  })
  visible(
    @AuthenticatedUser() user: RequestHydratedUser,
  ): Promise<EditionResponseDto[]> {
    return this.editions.visibleBy(user);
  }

  @Get("current")
  @Public()
  @ApiResponse({
    status: 200,
    description: "Current edition",
    type: EditionResponseDto,
  })
  current(): Promise<EditionResponseDto> {
    return this.editions.current();
  }

  @Post()
  @Permissions(MANAGE_EDITIONS)
  @ApiBody({ type: EditionDatesRequestDto })
  @ApiResponse({
    status: 201,
    description: "Started edition, the previous one is now read only",
    type: EditionResponseDto,
  })
  startNext(
    @Body() dates: EditionDatesRequestDto,
  ): Promise<EditionResponseDto> {
    return this.editions.startNext(dates);
  }

  @Patch("current")
  @Permissions(MANAGE_CONFIG)
  @ApiBody({ type: EditionDatesRequestDto })
  @ApiResponse({
    status: 200,
    description: "Rescheduled current edition",
    type: EditionResponseDto,
  })
  reschedule(
    @Body() dates: EditionDatesRequestDto,
  ): Promise<EditionResponseDto> {
    return this.editions.reschedule(dates);
  }

  @Patch(":id")
  @Permissions(MANAGE_EDITIONS)
  @ApiParam({ name: "id", type: Number })
  @ApiBody({ type: EditionSettingsRequestDto })
  @ApiResponse({
    status: 200,
    description: "Past edition with its new read only and hidden states",
    type: EditionResponseDto,
  })
  configure(
    @Param("id", ParseIntPipe) id: number,
    @Body() settings: EditionSettingsRequestDto,
  ): Promise<EditionResponseDto> {
    return this.editions.configure(id, settings);
  }

  @Post(":id/logo")
  @Permissions(MANAGE_EDITIONS)
  @UseInterceptors(ImageInterceptor("file"))
  @ApiParam({ name: "id", type: Number })
  @ApiBody({ description: "Edition logo file", type: FileUploadRequestDto })
  @ApiResponse({
    status: 201,
    description: "Edition with its new logo",
    type: EditionResponseDto,
  })
  setLogo(
    @Param("id", ParseIntPipe) id: number,
    @UploadedFile(new ParseFilePipe({ fileIsRequired: true }))
    file: Express.Multer.File,
  ): Promise<EditionResponseDto> {
    return this.editions.setLogo(id, file.filename);
  }

  @Get(":id/logo")
  @ApiParam({ name: "id", type: Number })
  @ApiResponse({ status: 200, description: "Edition logo" })
  streamLogo(
    @Param("id", ParseIntPipe) id: number,
    @AuthenticatedUser() user: RequestHydratedUser,
  ): Promise<StreamableFile> {
    return this.editions.streamLogo(id, user);
  }
}
