import { ApiProperty } from "@nestjs/swagger";
import {
  Adherent,
  FestivalActivityKeyEvent as KeyEvent,
} from "@overbookd/festival-event";
import { festivalActivityActions } from "@overbookd/festival-event-constants";
import { AdherentResponseDto } from "../../../common/dto/adherent.response.dto";

export class KeyEventResponseDto implements KeyEvent {
  @ApiProperty({ enum: festivalActivityActions })
  action: KeyEvent["action"];

  @ApiProperty({ type: AdherentResponseDto })
  by: Adherent;

  @ApiProperty()
  at: Date;

  @ApiProperty()
  description: string;
}
