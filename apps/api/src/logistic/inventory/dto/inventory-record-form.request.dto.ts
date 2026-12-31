import { ApiProperty } from "@nestjs/swagger";
import { InventoryRecordForm } from "@overbookd/logistic";
import {
  IsDefined,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
} from "class-validator";

export class InventoryRecordFormRequestDto implements InventoryRecordForm {
  @ApiProperty({
    required: true,
    description: "Gear quantity",
    type: Number,
  })
  @IsDefined()
  @IsInt()
  quantity: number;

  @ApiProperty({
    required: true,
    description: "Gear storage location slug",
    type: String,
  })
  @IsString()
  @IsNotEmpty()
  storage: string;

  @ApiProperty({
    required: false,
    description: "Gear comment",
    type: String,
  })
  @IsOptional()
  @IsString()
  comment?: string;
}
