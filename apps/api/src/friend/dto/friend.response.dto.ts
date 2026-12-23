import { ApiProperty } from "@nestjs/swagger";
import { Friend } from "@overbookd/user";
import { UserWithProfilePictureResponseDto } from "../../common/dto/user-with-profile-picture.response.dto";

export class FriendResponseDto
  extends UserWithProfilePictureResponseDto
  implements Friend
{
  @ApiProperty({
    required: false,
    description: "The teams of the Friend",
    type: String,
    isArray: true,
  })
  teams: string[];
}
