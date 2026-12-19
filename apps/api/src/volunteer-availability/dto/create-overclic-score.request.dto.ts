import { ApiProperty } from "@nestjs/swagger";
import { CreateOverClicScoreForm } from "@overbookd/http";
import { IsNotEmpty, IsNumber } from "class-validator";

export class CreateOverClicScoreRequestDto implements CreateOverClicScoreForm {
  @ApiProperty({
    required: true,
    description: "The score achieved on OverClic",
    type: Number,
  })
  @IsNumber()
  @IsNotEmpty()
  score: number;
}
