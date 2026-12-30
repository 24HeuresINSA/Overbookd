import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseFilters,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { READ_INVENTORY, WRITE_INVENTORY } from "@overbookd/permission";
import { ApiSwaggerResponse } from "../../api-swagger-response.decorator";
import { Permissions } from "../../authentication-zitadel/decorators/permissions-auth.decorator";
import { LogisticErrorFilter } from "../logistic.filter";
import { InventoryGroupedRecordSearchRequestDto } from "./dto/inventory-grouped-record-search.request.dto";
import { InventoryGroupedRecordResponseDto } from "./dto/inventory-grouped-record.response.dto";
import { InventoryRecordFormRequestDto } from "./dto/inventory-record-form.request.dto";
import { InventoryRecordStorageRequestDto } from "./dto/inventory-record-storage.request.dto";
import { InventoryRecordResponseDto } from "./dto/inventory-record.response.dto";
import { InventoryService } from "./inventory.service";

@Controller("logistic/inventory")
@ApiTags("logistic/inventory")
@ApiBearerAuth()
@ApiSwaggerResponse()
@UseFilters(LogisticErrorFilter)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  @Permissions(READ_INVENTORY)
  @ApiResponse({
    status: 200,
    description: "Get inventory grouped records that match search",
    isArray: true,
    type: InventoryGroupedRecordResponseDto,
  })
  @ApiQuery({
    name: "search",
    required: false,
    type: String,
    description:
      "Get inventory grouped records with gear that match the name or the reference code",
  })
  @ApiQuery({
    name: "category",
    required: false,
    type: String,
    description:
      "Get inventory grouped records with gear that match the category with category name",
  })
  @ApiQuery({
    name: "owner",
    required: false,
    type: String,
    description:
      "Get inventory grouped records with gear that are owned by team that match name",
  })
  @ApiQuery({
    name: "storage",
    required: false,
    type: String,
    description:
      "Get inventory grouped records that are stored in this storage location",
  })
  search(
    @Query() searchOptions: InventoryGroupedRecordSearchRequestDto,
  ): Promise<InventoryGroupedRecordResponseDto[]> {
    return this.inventoryService.search(searchOptions);
  }

  @Post(":gearId")
  @Permissions(WRITE_INVENTORY)
  @ApiResponse({
    status: 201,
    description: "Add a record to the inventory",
    type: InventoryRecordResponseDto,
  })
  @ApiParam({
    name: "gearId",
    type: Number,
    description: "Gear id",
    required: true,
  })
  add(
    @Param("gearId", ParseIntPipe) gearId: number,
    @Body() form: InventoryRecordFormRequestDto,
  ): Promise<InventoryRecordResponseDto> {
    return this.inventoryService.add(gearId, form);
  }

  @Get("storages")
  @Permissions(READ_INVENTORY)
  @ApiResponse({
    status: 200,
    description: "Get inventory records storages",
    isArray: true,
    type: String,
  })
  getStorages(): Promise<string[]> {
    return this.inventoryService.getStoragesHavingGear();
  }

  @Get(":gearId")
  @Permissions(READ_INVENTORY)
  @ApiResponse({
    status: 200,
    description: "Get inventory records for a specific gear",
    isArray: true,
    type: InventoryRecordResponseDto,
  })
  @ApiParam({
    name: "gearId",
    type: Number,
    description: "Gear id",
    required: true,
  })
  details(
    @Param("gearId", ParseIntPipe) gearId: number,
  ): Promise<InventoryRecordResponseDto[]> {
    return this.inventoryService.getDetails(gearId);
  }

  @Put(":gearId")
  @Permissions(WRITE_INVENTORY)
  @ApiResponse({
    status: 200,
    description: "Update the inventory record of a gear in a storage location",
    type: InventoryRecordResponseDto,
  })
  @ApiParam({
    name: "gearId",
    type: Number,
    description: "Gear id",
    required: true,
  })
  update(
    @Param("gearId", ParseIntPipe) gearId: number,
    @Query() { storage }: InventoryRecordStorageRequestDto,
    @Body() form: InventoryRecordFormRequestDto,
  ): Promise<InventoryRecordResponseDto> {
    return this.inventoryService.update({ gearId, storage }, form);
  }

  @Delete(":gearId")
  @Permissions(WRITE_INVENTORY)
  @HttpCode(204)
  @ApiResponse({
    status: 204,
    description: "Remove the inventory record of a gear in a storage location",
  })
  @ApiParam({
    name: "gearId",
    type: Number,
    description: "Gear id",
    required: true,
  })
  remove(
    @Param("gearId", ParseIntPipe) gearId: number,
    @Query() { storage }: InventoryRecordStorageRequestDto,
  ): Promise<void> {
    return this.inventoryService.remove({ gearId, storage });
  }
}
