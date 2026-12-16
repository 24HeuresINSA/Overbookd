import { ApiProperty } from "@nestjs/swagger";
import type { EditionWithLogo } from "@overbookd/http";

export class EditionResponseDto implements EditionWithLogo {
  @ApiProperty({ example: 53 })
  id: number;

  @ApiProperty({ example: false })
  isReadOnly: boolean;

  @ApiProperty({ example: "46 bis", nullable: true, type: String })
  name: string | null;

  @ApiProperty({ example: false })
  isHidden: boolean;

  @ApiProperty({ type: Date, nullable: true })
  eventStart: Date | null;

  @ApiProperty({ type: Date, nullable: true })
  orgaWeekStart: Date | null;

  @ApiProperty({ example: true })
  hasLogo: boolean;
}
