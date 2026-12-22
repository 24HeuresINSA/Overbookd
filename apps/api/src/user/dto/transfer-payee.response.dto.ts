import { ApiProperty } from "@nestjs/swagger";
import { TransferPayee } from "@overbookd/http";
import { UserIdentifierResponseDto } from "../../common/dto/user-identifier.response.dto";

export class TransferPayeeResponseDto
  extends UserIdentifierResponseDto
  implements TransferPayee
{
  @ApiProperty({
    required: false,
    description: "The profile picture url of the payee",
    type: String,
    nullable: true,
  })
  profilePicture?: string | null;
}
