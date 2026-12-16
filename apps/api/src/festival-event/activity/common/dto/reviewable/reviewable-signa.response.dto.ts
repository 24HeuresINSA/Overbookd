import { ApiProperty, getSchemaPath } from "@nestjs/swagger";
import {
  FestivalActivityReviewable,
  Location,
  Signage,
} from "@overbookd/festival-event";
import { LocationResponseDto } from "../../../../common/dto/location.response.dto";
import {
  LinkedSignageResponseDto,
  UnlinkedSignageResponseDto,
} from "../signage.response.dto";

type Signa = FestivalActivityReviewable["signa"];
export class SignaResponseDto implements Signa {
  @ApiProperty({ required: true, type: LocationResponseDto })
  location: Location;

  @ApiProperty({
    required: true,
    isArray: true,
    oneOf: [
      { $ref: getSchemaPath(UnlinkedSignageResponseDto) },
      { $ref: getSchemaPath(LinkedSignageResponseDto) },
    ],
  })
  signages: Signage[];
}
