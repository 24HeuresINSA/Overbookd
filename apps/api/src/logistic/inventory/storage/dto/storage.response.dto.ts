import { ApiProperty } from "@nestjs/swagger";
import { InventoryStorage } from "@overbookd/logistic";

export class StorageResponseDto implements InventoryStorage {
  @ApiProperty({
    required: true,
    description: "Storage location slug",
    type: String,
  })
  slug: string;

  @ApiProperty({
    required: true,
    description: "Storage location name",
    type: String,
  })
  name: string;
}
