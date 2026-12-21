import { ApiProperty } from "@nestjs/swagger";
import { FestivalTaskChild, TimeWindow } from "@overbookd/festival-event";
import { TimeWindowResponseDto } from "../../../common/dto/time-window.response.dto";

export class FestivalTaskResponseDto implements FestivalTaskChild {
  @ApiProperty({ required: true })
  id: FestivalTaskChild["id"];

  @ApiProperty({ required: true })
  name: FestivalTaskChild["name"];

  @ApiProperty({ required: true })
  status: FestivalTaskChild["status"];

  @ApiProperty({ required: true, isArray: true, type: TimeWindowResponseDto })
  mobilizations: TimeWindow[];

  @ApiProperty({ required: true, isArray: true, type: TimeWindowResponseDto })
  assignments: TimeWindow[];
}
