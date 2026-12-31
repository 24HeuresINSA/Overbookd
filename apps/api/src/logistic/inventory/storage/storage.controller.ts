import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  UseFilters,
} from "@nestjs/common";
import { ApiBearerAuth, ApiParam, ApiResponse, ApiTags } from "@nestjs/swagger";
import {
  READ_LOGISTIC_INVENTORY,
  WRITE_LOGISTIC_INVENTORY,
} from "@overbookd/permission";
import { ApiSwaggerResponse } from "../../../api-swagger-response.decorator";
import { Permissions } from "../../../authentication-zitadel/decorators/permissions-auth.decorator";
import { LogisticErrorFilter } from "../../logistic.filter";
import { StorageFormRequestDto } from "./dto/storage-form.request.dto";
import { StorageResponseDto } from "./dto/storage.response.dto";
import { InventoryStorageService } from "./storage.service";

@Controller("logistic/storages")
@ApiTags("logistic/storages")
@ApiBearerAuth()
@ApiSwaggerResponse()
@UseFilters(LogisticErrorFilter)
export class InventoryStorageController {
  constructor(private readonly storageService: InventoryStorageService) {}

  @Get()
  @Permissions(READ_LOGISTIC_INVENTORY)
  @ApiResponse({
    status: 200,
    description: "Get all inventory storage locations",
    isArray: true,
    type: StorageResponseDto,
  })
  getAll(): Promise<StorageResponseDto[]> {
    return this.storageService.getAll();
  }

  @Post()
  @Permissions(WRITE_LOGISTIC_INVENTORY)
  @ApiResponse({
    status: 201,
    description: "Add an inventory storage location",
    type: StorageResponseDto,
  })
  add(@Body() form: StorageFormRequestDto): Promise<StorageResponseDto> {
    return this.storageService.add(form);
  }

  @Put(":slug")
  @Permissions(WRITE_LOGISTIC_INVENTORY)
  @ApiResponse({
    status: 200,
    description: "Update an inventory storage location",
    type: StorageResponseDto,
  })
  @ApiParam({
    name: "slug",
    type: String,
    description: "Storage location slug",
    required: true,
  })
  update(
    @Param("slug") slug: string,
    @Body() form: StorageFormRequestDto,
  ): Promise<StorageResponseDto> {
    return this.storageService.update(slug, form);
  }

  @Delete(":slug")
  @Permissions(WRITE_LOGISTIC_INVENTORY)
  @HttpCode(204)
  @ApiResponse({
    status: 204,
    description: "Remove an empty inventory storage location",
  })
  @ApiParam({
    name: "slug",
    type: String,
    description: "Storage location slug",
    required: true,
  })
  remove(@Param("slug") slug: string): Promise<void> {
    return this.storageService.remove(slug);
  }
}
