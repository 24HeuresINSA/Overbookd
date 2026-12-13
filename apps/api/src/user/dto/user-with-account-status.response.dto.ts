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

  @ApiProperty({
    required: true,
    description: "user last login date, day only",
    type: Date,
    nullable: true,
  })
  lastLoginAt: Date | null;

  @ApiProperty({
    required: true,
    description: "user has a membership application for the current edition",
    type: Boolean,
  })
  hasMembershipApplication: boolean;
}
