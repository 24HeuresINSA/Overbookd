import { ApiProperty } from "@nestjs/swagger";
import {
  CatalogGear,
  InventoryGroupedRecord,
  InventoryStorage,
  LiteInventoryRecord,
} from "@overbookd/logistic";
import { CatalogGearResponseDto } from "../../common/dto/catalog-gear.response.dto";
import { StorageResponseDto } from "../storage/dto/storage.response.dto";

class LiteInventoryRecordDto implements LiteInventoryRecord {
  @ApiProperty({
    required: true,
    description: "Gear quantity",
    type: Number,
  })
  quantity: number;

  @ApiProperty({
    required: true,
    description: "Gear storage location",
    type: StorageResponseDto,
  })
  storage: InventoryStorage;

  @ApiProperty({
    required: false,
    description: "Gear comment",
    type: String,
  })
  comment?: string;

  @ApiProperty({
    required: true,
    description: "Record last update date",
    type: Date,
  })
  updatedAt: Date;
}

export class InventoryGroupedRecordResponseDto implements InventoryGroupedRecord {
  @ApiProperty({
    required: true,
    description: "Gear quantity in the storages matching the search",
    type: Number,
  })
  quantity: number;

  @ApiProperty({
    required: true,
    description: "Gear quantity in all storages",
    type: Number,
  })
  totalQuantity: number;

  @ApiProperty({
    required: true,
    description: "Gear",
    type: CatalogGearResponseDto,
  })
  gear: CatalogGear;

  @ApiProperty({
    required: true,
    description: "All records for the gear",
    isArray: true,
    type: LiteInventoryRecordDto,
  })
  records: LiteInventoryRecord[];
}
