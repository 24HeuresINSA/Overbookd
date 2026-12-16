import { ApiProperty } from "@nestjs/swagger";
import { IsBoolean, IsOptional, IsString, MaxLength } from "class-validator";
import {
  EDITION_NAME_MAX_LENGTH,
  type EditionSettings,
} from "@overbookd/edition";

export class EditionSettingsRequestDto implements EditionSettings {
  @ApiProperty({ example: false, required: false })
  @IsOptional()
  @IsBoolean()
  isReadOnly?: boolean;

  @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  isHidden?: boolean;

  @ApiProperty({
    example: "46 bis",
    required: false,
    nullable: true,
    type: String,
  })
  @IsOptional()
  @IsString()
  @MaxLength(EDITION_NAME_MAX_LENGTH)
  name?: string | null;
}
