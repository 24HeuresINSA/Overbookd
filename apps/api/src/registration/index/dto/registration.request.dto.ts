import { ApiProperty } from "@nestjs/swagger";
import {
  AuthenticatedNewcomerForm,
  AuthenticatedRegistrationForm,
  UnauthenticatedNewcomerForm,
  UnauthenticatedRegistrationForm,
} from "@overbookd/http";
import { RegistrationTeams } from "@overbookd/registration";
import { Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsDate,
  IsDefined,
  IsEmail,
  IsOptional,
  IsString,
  ValidateNested,
} from "class-validator";

class AuthenticatedNewcomerDto implements AuthenticatedNewcomerForm {
  @IsDefined()
  @IsString()
  firstName: string;

  @IsDefined()
  @IsString()
  lastName: string;

  @ApiProperty({ example: "0701020304" })
  @IsDefined()
  @IsString()
  mobilePhone: string;

  @IsOptional()
  @IsString()
  nickname?: string;

  @ApiProperty({ type: Date })
  @IsDate()
  @Type(() => Date)
  birthDate: Date;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  comment?: string;

  @ApiProperty({ isArray: true, type: String, example: '["karna", "teckos"]' })
  @IsArray()
  @Type(() => String)
  teams: RegistrationTeams;

  @ApiProperty({ example: true })
  @IsDefined()
  @IsBoolean()
  hasApprovedEULA: boolean;

  @ApiProperty({ example: true })
  @IsOptional()
  @IsBoolean()
  hasSignedVolunteerCharter?: boolean;
}

class UnauthenticatedNewcomerDto
  extends AuthenticatedNewcomerDto
  implements UnauthenticatedNewcomerForm
{
  @ApiProperty({ example: "test@example.com" })
  @IsEmail()
  email: string;

  @IsDefined()
  @IsString()
  password: string;
}

export class AuthenticatedRegistrationRequestDto implements AuthenticatedRegistrationForm {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  token?: string;

  @ApiProperty({ type: AuthenticatedNewcomerDto })
  @IsDefined()
  @Type(() => AuthenticatedNewcomerDto)
  @ValidateNested()
  newcomer: AuthenticatedNewcomerDto;
}

export class UnauthenticatedRegistrationRequestDto implements UnauthenticatedRegistrationForm {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  token?: string;

  @ApiProperty({ type: UnauthenticatedNewcomerDto })
  @IsDefined()
  @Type(() => UnauthenticatedNewcomerDto)
  @ValidateNested()
  newcomer: UnauthenticatedNewcomerDto;
}
