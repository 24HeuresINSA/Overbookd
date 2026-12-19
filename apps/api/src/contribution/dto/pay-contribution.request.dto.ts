import { ApiProperty } from "@nestjs/swagger";
import {
  contributionTypes,
  type ContributionType,
  type PayContributionForm,
} from "@overbookd/contribution";
import { IsDefined, IsEnum, IsNumber } from "class-validator";

export class PayContributionRequestDto implements PayContributionForm {
  @ApiProperty({
    description: "The adherent id",
    type: Number,
  })
  @IsDefined()
  @IsNumber()
  adherentId: number;

  @ApiProperty({
    description: "The contribution type",
    enum: contributionTypes,
    example: "MEMBER",
  })
  @IsDefined()
  @IsEnum(contributionTypes, {
    message: () => "Le type de cotisation est invalide",
  })
  type: ContributionType;
}
