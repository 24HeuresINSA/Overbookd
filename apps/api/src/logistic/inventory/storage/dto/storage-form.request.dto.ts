import { ApiProperty } from "@nestjs/swagger";
import { InventoryStorageForm } from "@overbookd/logistic";
import { IsNotEmpty, IsString } from "class-validator";

export class StorageFormRequestDto implements InventoryStorageForm {
  @ApiProperty({
    required: true,
    description: "Storage location name",
    type: String,
  })
  @IsString()
  @IsNotEmpty()
  name: string;
}
