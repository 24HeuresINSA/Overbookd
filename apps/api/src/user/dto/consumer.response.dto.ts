import { ApiProperty } from "@nestjs/swagger";
import { Consumer } from "@overbookd/http";
import { UserIdentifierResponseDto } from "../../common/dto/user-identifier.response.dto";

export class ConsumerResponseDto
  extends UserIdentifierResponseDto
  implements Consumer
{
  @ApiProperty({
    required: true,
    description: "Consumer email",
    type: String,
  })
  email: string;

  @ApiProperty({
    required: true,
    description: "Consumer team codes",
    type: String,
    isArray: true,
  })
  teams: string[];

  @ApiProperty({
    required: true,
    description: "Consumer balance",
    type: Number,
  })
  balance: number;
}
