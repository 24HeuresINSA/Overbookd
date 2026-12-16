import { ApiProperty } from "@nestjs/swagger";
import type { EditionDates } from "@overbookd/edition";
import { Type } from "class-transformer";
import { IsDate } from "class-validator";

export class EditionDatesRequestDto implements EditionDates {
  @ApiProperty({ type: Date, description: "Start of the festival" })
  @IsDate()
  @Type(() => Date)
  eventStart: Date;

  @ApiProperty({ type: Date, description: "Start of the orga week" })
  @IsDate()
  @Type(() => Date)
  orgaWeekStart: Date;
}
