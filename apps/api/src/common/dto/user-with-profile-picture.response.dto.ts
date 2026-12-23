import { ApiProperty } from "@nestjs/swagger";
import { UserWithProfilePicture } from "@overbookd/user";
import { UserIdentifierResponseDto } from "./user-identifier.response.dto";

export class UserWithProfilePictureResponseDto
  extends UserIdentifierResponseDto
  implements UserWithProfilePicture
{
  @ApiProperty({
    required: false,
    description: "user profile picture url",
    type: String,
    nullable: true,
  })
  profilePicture?: string | null;
}
