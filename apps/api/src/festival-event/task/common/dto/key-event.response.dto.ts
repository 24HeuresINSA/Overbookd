import { ApiProperty } from "@nestjs/swagger";
import { FestivalTaskKeyEvent as KeyEvent } from "@overbookd/festival-event";
import { festivalTaskActions } from "@overbookd/festival-event-constants";
import { AdherentResponseDto } from "../../../common/dto/adherent.response.dto";

export class KeyEventResponseDto implements KeyEvent {
  @ApiProperty({ enum: festivalTaskActions })
  action: KeyEvent["action"];

  @ApiProperty({ type: AdherentResponseDto })
  by: KeyEvent["by"];

  @ApiProperty()
  at: KeyEvent["at"];

  @ApiProperty()
  description: KeyEvent["description"];
}
