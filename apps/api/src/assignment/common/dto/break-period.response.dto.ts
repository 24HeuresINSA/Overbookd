import { ApiProperty } from "@nestjs/swagger";
import { BreakPeriod } from "@overbookd/assignment";
import { PeriodResponseDto } from "../../../common/dto/period.response.dto";

export class BreakPeriodResponseDto
  extends PeriodResponseDto
  implements BreakPeriod
{
  @ApiProperty({ type: String })
  name: string;
}
