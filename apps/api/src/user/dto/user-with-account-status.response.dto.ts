import { ApiProperty } from "@nestjs/swagger";
import { UserWithAccountStatus } from "@overbookd/user";
import { UserIdentifierResponseDto } from "../../common/dto/user-identifier.response.dto";

export class UserWithAccountStatusResponseDto
  extends UserIdentifierResponseDto
  implements UserWithAccountStatus
{
  @ApiProperty({
    required: true,
    description: "user team codes",
    type: String,
    isArray: true,
  })
  teams: string[];

  @ApiProperty({
    required: true,
    description: "user email",
    type: String,
  })
  email: string;

  @ApiProperty({
    required: true,
    description: "user zitadel id",
    type: String,
    nullable: true,
  })
  zitadelId: string | null;

  @ApiProperty({
    required: true,
    description: "is user deleted",
    type: Boolean,
  })
  isDeleted: boolean;
}
