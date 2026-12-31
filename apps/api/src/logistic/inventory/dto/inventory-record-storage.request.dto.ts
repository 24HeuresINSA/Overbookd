import { ApiProperty } from "@nestjs/swagger";
import { InventoryRecordIdentifier } from "@overbookd/logistic";
import { IsNotEmpty, IsString } from "class-validator";

export class InventoryRecordStorageRequestDto implements Pick<
  InventoryRecordIdentifier,
  "storage"
> {
  @ApiProperty({
    required: true,
    description: "Current storage location slug of the record",
    type: String,
  })
  @IsString()
  @IsNotEmpty()
  storage: string;
}
