import { ApiProperty } from "@nestjs/swagger";
import { CatalogGear, InventoryRecord } from "@overbookd/logistic";
import { CatalogGearResponseDto } from "../../common/dto/catalog-gear.response.dto";

export class InventoryRecordResponseDto implements InventoryRecord {
  @ApiProperty({
    required: true,
    description: "Gear quantity",
    type: Number,
  })
  quantity: number;

  @ApiProperty({
    required: true,
    description: "Gear",
    type: CatalogGearResponseDto,
  })
  gear: CatalogGear;

  @ApiProperty({
    required: true,
    description: "Gear storage location",
    type: String,
  })
  storage: string;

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
